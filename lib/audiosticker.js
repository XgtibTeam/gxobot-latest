/**
 * Audio Sticker (sticker WhatsApp ber-suara) via proto patch.
 * Referensi: audiosticker.js — embed AudioMessage di dalam StickerMessage (field 26).
 *
 * Catatan: bergantung pada layout proto WA. Kalau WA ubah schema, field numbers
 * mungkin perlu di-adjust lagi.
 */
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pb from 'protobufjs/minimal.js';
import {
  prepareWAMessageMedia,
  generateMessageIDV2,
  proto,
} from '@whiskeysockets/baileys';
import config from '../config.js';

export const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';

// --- proto patch (sekali) ---
let patched = false;
function ensureProtoPatch() {
  if (patched) return;
  patched = true;
  const origEncode = proto.Message.encode;
  proto.Message.encode = (msg, w) => {
    // stickerMessage marker hanya supaya Baileys tag sebagai sticker; jangan di-encode ganda
    const { audioStickerMessage: a, stickerMessage: _marker, ...rest } = msg;
    if (!a) return origEncode(msg, w);
    const out = origEncode(rest, w);
    const W = pb.Writer;
    const audio = proto.Message.AudioMessage.encode(a.audio).finish();
    const sticker = Buffer.concat([
      proto.Message.StickerMessage.encode(a.sticker).finish(),
      W.create().uint32(192).int32(0).uint32(210).bytes(audio).finish(), // field 24=0, field 26=AudioMessage
    ]);
    const inner = W.create().uint32(210).bytes(sticker).finish(); // Message.stickerMessage = 26
    // Message field 134 -> FutureProof.message = 1
    return out.uint32(1074).bytes(W.create().uint32(10).bytes(inner).finish());
  };
}

function ff(input, args, ext) {
  const dir = mkdtempSync(join(tmpdir(), 'audiosticker-'));
  try {
    writeFileSync(join(dir, 'in'), input);
    const out = join(dir, 'out.' + ext);
    const r = spawnSync(
      FFMPEG,
      ['-y', '-i', join(dir, 'in'), ...args, out],
      { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }
    );
    if (r.status !== 0) {
      const err = (r.stderr || r.error || '').toString().slice(-300);
      throw new Error('ffmpeg gagal (video harus punya audio?): ' + err);
    }
    return { file: readFileSync(out), log: r.stderr || '' };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Audio/video → OGG/Opus mono, max `max` detik. */
export function toOpus(input, max = 10) {
  const { file, log } = ff(
    input,
    ['-vn', '-t', String(max), '-c:a', 'libopus', '-b:a', '48k', '-ac', '1', '-ar', '48000'],
    'ogg'
  );
  const t = [...log.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].pop();
  const seconds = t
    ? Math.min(max, Math.max(1, Math.ceil(+t[1] * 3600 + +t[2] * 60 + +t[3])))
    : 1;
  return { ogg: file, seconds };
}

/** Video → animated 512x512 WebP (max 5 dtk), turunin quality sampai < ~900KB. */
export function videoToWebp(input) {
  for (const [fps, q] of [
    [10, 50],
    [8, 36],
    [6, 24],
  ]) {
    const vf = `fps=${fps},scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000`;
    const { file } = ff(
      input,
      [
        '-an',
        '-t',
        '5',
        '-vf',
        vf,
        '-c:v',
        'libwebp',
        '-lossless',
        '0',
        '-quality',
        String(q),
        '-loop',
        '0',
      ],
      'webp'
    );
    if (file.length < 900_000) return file;
  }
  throw new Error('Video terlalu berat untuk sticker (<1MB)');
}

/**
 * Kirim audio sticker ke jid.
 * @param {import('@whiskeysockets/baileys').WASocket} sock
 * @param {string} jid
 * @param {Buffer} webp - animated webp
 * @param {Buffer} audio - sumber audio (bisa sama dengan video buffer)
 * @param {number} maxSec
 */
export async function sendAudioSticker(sock, jid, webp, audio, maxSec = 10) {
  ensureProtoPatch();
  const opts = { upload: sock.waUploadToServer, mediaUploadTimeoutMs: 60_000 };

  const { ogg, seconds } = toOpus(audio, maxSec);
  const { audioMessage } = await prepareWAMessageMedia(
    {
      audio: ogg,
      mimetype: 'audio/ogg; codecs=opus',
      ptt: true,
      seconds,
    },
    opts
  );
  // waveform dummy biar UI bagus
  audioMessage.waveform = Uint8Array.from(
    { length: 64 },
    () => 20 + Math.floor(Math.random() * 60)
  );

  const isAnimated =
    webp.slice(0, 20).includes(Buffer.from('ANIM')) ||
    webp.includes(Buffer.from('ANIM'));
  const { stickerMessage } = await prepareWAMessageMedia(
    { sticker: webp, isAnimated: !!isAnimated },
    opts
  );
  if (stickerMessage) {
    stickerMessage.isAnimated = true;
  }

  await sock.relayMessage(
    jid,
    {
      audioStickerMessage: { sticker: stickerMessage, audio: audioMessage },
      stickerMessage, // marker type=sticker
      messageContextInfo: { messageSecret: randomBytes(32) },
    },
    { messageId: generateMessageIDV2(sock.user?.id) }
  );
}

/**
 * Convenience: buffer video → audio sticker langsung.
 */
export async function videoToAudioSticker(sock, jid, videoBuffer, options = {}) {
  const maxVideoSec = options.maxVideoSec ?? 5;
  const maxAudioSec = options.maxAudioSec ?? 10;
  const webp = videoToWebp(videoBuffer);
  await sendAudioSticker(sock, jid, webp, videoBuffer, maxAudioSec);
  return { ok: true };
}
