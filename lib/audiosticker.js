/**
 * Audio Sticker — proto patch + ffmpeg ASYNC (jangan pakai spawnSync:
 * blocking event loop = WA ping gagal = Connection Closed 408).
 *
 * Visual webp: max ~30 dtk (ukuran sticker ~1MB)
 * Audio opus: max ~60 dtk
 */
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pb from 'protobufjs/minimal.js';
import {
  prepareWAMessageMedia,
  generateMessageIDV2,
  proto,
} from '@whiskeysockets/baileys';

export const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';

export const DEFAULT_VIDEO_SEC = 60;
export const DEFAULT_AUDIO_SEC = 60;
export const MAX_WEBP_BYTES = 950_000;

let patched = false;
function ensureProtoPatch() {
  if (patched) return;
  patched = true;
  const origEncode = proto.Message.encode;
  proto.Message.encode = (msg, w) => {
    const { audioStickerMessage: a, stickerMessage: _marker, ...rest } = msg;
    if (!a) return origEncode(msg, w);
    const out = origEncode(rest, w);
    const W = pb.Writer;
    const audio = proto.Message.AudioMessage.encode(a.audio).finish();
    const sticker = Buffer.concat([
      proto.Message.StickerMessage.encode(a.sticker).finish(),
      W.create().uint32(192).int32(0).uint32(210).bytes(audio).finish(),
    ]);
    const inner = W.create().uint32(210).bytes(sticker).finish();
    return out.uint32(1074).bytes(W.create().uint32(10).bytes(inner).finish());
  };
}

/** ffmpeg async — event loop tetap hidup (penting biar socket WA tidak drop). */
function ffAsync(input, args, ext, timeoutMs = 120_000) {
  return new Promise(async (resolve, reject) => {
    let dir;
    try {
      dir = await mkdtemp(join(tmpdir(), 'audiosticker-'));
      const inPath = join(dir, 'in');
      const outPath = join(dir, 'out.' + ext);
      await writeFile(inPath, input);

      const proc = spawn(FFMPEG, ['-y', '-i', inPath, ...args, outPath], {
        stdio: ['ignore', 'ignore', 'pipe'],
      });

      let stderr = '';
      proc.stderr.on('data', (c) => {
        stderr += c.toString();
        if (stderr.length > 50_000) stderr = stderr.slice(-30_000);
      });

      const timer = setTimeout(() => {
        try { proc.kill('SIGKILL'); } catch {}
        reject(new Error('ffmpeg timeout'));
      }, timeoutMs);

      proc.on('error', (e) => {
        clearTimeout(timer);
        reject(e);
      });

      proc.on('close', async (code) => {
        clearTimeout(timer);
        try {
          if (code !== 0) {
            reject(new Error('ffmpeg gagal: ' + stderr.slice(-250)));
            return;
          }
          const file = await readFile(outPath);
          resolve({ file, log: stderr });
        } catch (e) {
          reject(e);
        } finally {
          if (dir) rm(dir, { recursive: true, force: true }).catch(() => {});
        }
      });
    } catch (e) {
      if (dir) rm(dir, { recursive: true, force: true }).catch(() => {});
      reject(e);
    }
  });
}

export async function toOpus(input, max = DEFAULT_AUDIO_SEC) {
  const { file, log } = await ffAsync(
    input,
    ['-vn', '-t', String(max), '-c:a', 'libopus', '-b:a', '48k', '-ac', '1', '-ar', '48000'],
    'ogg',
    90_000
  );
  const t = [...log.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].pop();
  const seconds = t
    ? Math.min(max, Math.max(1, Math.ceil(+t[1] * 3600 + +t[2] * 60 + +t[3])))
    : Math.min(max, 1);
  return { ogg: file, seconds };
}

/**
 * Video → webp. Sedikit percobaan, mulai dari compress agresif biar CEPAT.
 * (Dulu terlalu banyak attempt sequential → proses lama → socket drop)
 */
export async function videoToWebp(input, maxSeconds = DEFAULT_VIDEO_SEC) {
  // (sec, fps, quality) — sedikit saja, dari yang paling hemat
  const sec = Math.min(maxSeconds, 60);
  // coba full durasi dulu dengan compress agresif, baru potong kalau tetap >1MB
  const attempts = [
    [sec, 6, 18],
    [sec, 5, 12],
    [sec, 4, 10],
    [sec, 3, 8],
    [Math.min(sec, 45), 5, 12],
    [Math.min(sec, 30), 6, 15],
    [Math.min(sec, 20), 6, 18],
    [Math.min(sec, 15), 5, 15],
    [Math.min(sec, 10), 5, 12],
    [8, 5, 12],
    [5, 4, 10],
  ];

  let lastErr = null;
  for (const [s, fps, q] of attempts) {
    try {
      const vf = `fps=${fps},scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000`;
      const { file } = await ffAsync(
        input,
        [
          '-an',
          '-t', String(s),
          '-vf', vf,
          '-c:v', 'libwebp',
          '-lossless', '0',
          '-quality', String(q),
          '-loop', '0',
          '-preset', 'default',
        ],
        'webp',
        90_000
      );
      if (file.length <= MAX_WEBP_BYTES) {
        return { webp: file, seconds: s, bytes: file.length };
      }
      lastErr = new Error(`webp ${file.length}B terlalu besar (t=${s}s)`);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('Video terlalu berat untuk sticker');
}

export async function sendAudioSticker(sock, jid, webp, audio, maxSec = DEFAULT_AUDIO_SEC) {
  ensureProtoPatch();

  // pastikan socket masih hidup
  if (!sock?.user || sock.ws?.readyState === 3 /* CLOSED */) {
    throw new Error('Koneksi WA sudah putus. Coba lagi setelah bot reconnect.');
  }

  const opts = {
    upload: sock.waUploadToServer,
    mediaUploadTimeoutMs: 180_000,
  };

  const { ogg, seconds } = await toOpus(audio, maxSec);

  const { audioMessage } = await prepareWAMessageMedia(
    { audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: true, seconds },
    opts
  );
  audioMessage.waveform = Uint8Array.from(
    { length: 64 },
    () => 20 + Math.floor(Math.random() * 60)
  );

  const { stickerMessage } = await prepareWAMessageMedia(
    { sticker: webp, isAnimated: true },
    opts
  );
  if (stickerMessage) stickerMessage.isAnimated = true;

  // cek lagi sebelum relay
  if (sock.ws?.readyState === 3) {
    throw new Error('Koneksi putus saat upload. Coba lagi.');
  }

  await sock.relayMessage(
    jid,
    {
      audioStickerMessage: { sticker: stickerMessage, audio: audioMessage },
      stickerMessage,
      messageContextInfo: { messageSecret: randomBytes(32) },
    },
    { messageId: generateMessageIDV2(sock.user?.id) }
  );

  return { audioSeconds: seconds };
}

export async function videoToAudioSticker(sock, jid, videoBuffer, options = {}) {
  const maxVideoSec = options.maxVideoSec ?? DEFAULT_VIDEO_SEC;
  const maxAudioSec = options.maxAudioSec ?? DEFAULT_AUDIO_SEC;
  const { webp } = await videoToWebp(videoBuffer, maxVideoSec);
  return sendAudioSticker(sock, jid, webp, videoBuffer, maxAudioSec);
}
