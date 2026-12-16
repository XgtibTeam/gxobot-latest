/**
 * Helper sticker + media WhatsApp (ffmpeg, EXIF pack/author, download media)
 */
import fs from 'fs-extra';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';
import webpmux from 'node-webpmux';
import {
  normalizeMessageContent,
  downloadContentFromMessage,
} from '@whiskeysockets/baileys';
import config from '../config.js';

const execFileAsync = promisify(execFile);
const TMP = config.tempDir || './temp';
await fs.ensureDir(TMP);

// ---------------------------------------------------------------- ffmpeg
let ffmpegBin = null;
export async function getFfmpeg() {
  if (ffmpegBin) return ffmpegBin;
  try {
    await execFileAsync('ffmpeg', ['-version']);
    return (ffmpegBin = 'ffmpeg');
  } catch { /* coba ffmpeg-static */ }
  try {
    const mod = await import('ffmpeg-static');
    if (mod.default) return (ffmpegBin = mod.default);
  } catch { /* tidak ada */ }
  throw new Error('ffmpeg tidak ditemukan. Install ffmpeg di server (apt/pkg install ffmpeg).');
}

export async function ffmpeg(args) {
  const bin = await getFfmpeg();
  try {
    return await execFileAsync(bin, ['-y', '-hide_banner', '-loglevel', 'error', ...args], {
      maxBuffer: 64 * 1024 * 1024,
      timeout: 120000,
    });
  } catch (e) {
    const msg = (e.stderr || e.message || '').toString().trim().split('\n').slice(-3).join(' ');
    throw new Error(`ffmpeg gagal: ${msg}`);
  }
}

export function tmpFile(ext) {
  return path.join(TMP, `st_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`);
}

/** Jalankan fn(inPath, outPath) dengan file sementara, otomatis dibersihkan. */
export async function withTmp(buffer, inExt, outExt, fn) {
  const inPath = tmpFile(inExt);
  const outPath = tmpFile(outExt);
  await fs.writeFile(inPath, buffer);
  try {
    await fn(inPath, outPath);
    return await fs.readFile(outPath);
  } finally {
    await fs.remove(inPath).catch(() => {});
    await fs.remove(outPath).catch(() => {});
  }
}

// ---------------------------------------------------------------- EXIF (nama pack / author)
function buildExif(pack, author) {
  const json = {
    'sticker-pack-id': crypto.randomBytes(16).toString('hex'),
    'sticker-pack-name': pack,
    'sticker-pack-publisher': author,
    emojis: [],
  };
  const head = Buffer.from([
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
    0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
  ]);
  const body = Buffer.from(JSON.stringify(json), 'utf-8');
  const exif = Buffer.concat([head, body]);
  exif.writeUIntLE(body.length, 14, 4);
  return exif;
}

export async function addExif(webp, opts = {}) {
  const pack = opts.pack ?? config.stickerWatermark?.pack ?? '';
  const author = opts.author ?? config.stickerWatermark?.author ?? '';
  try {
    const img = new webpmux.Image();
    await img.load(webp);
    img.exif = buildExif(pack, author);
    return await img.save(null);
  } catch (e) {
    console.warn('[sticker] gagal tulis EXIF:', e.message);
    return webp;
  }
}

export function isAnimatedWebp(buf) {
  return buf.includes(Buffer.from('ANIM'));
}

// ---------------------------------------------------------------- konversi
const PAD = 'pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000';

export async function imageToSticker(buffer, opts = {}) {
  const fit = opts.crop
    ? 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512'
    : `scale=512:512:force_original_aspect_ratio=decrease,format=rgba,${PAD}`;
  const webp = await withTmp(buffer, 'img', 'webp', (i, o) =>
    ffmpeg(['-i', i, '-vf', fit, '-frames:v', '1', '-c:v', 'libwebp', '-lossless', '0', '-q:v', '70', '-compression_level', '6', o])
  );
  return opts.exif === false ? webp : addExif(webp, opts);
}

/**
 * Video/GIF -> stiker animasi WebP. Turunkan fps/kualitas sampai ukuran <= maxBytes.
 */
export async function videoToSticker(buffer, opts = {}) {
  const maxSeconds = opts.maxSeconds ?? 6;
  const maxBytes = opts.maxBytes ?? 900 * 1024;
  const ladder = [
    { fps: 15, q: 50, size: 512 },
    { fps: 12, q: 40, size: 512 },
    { fps: 10, q: 30, size: 512 },
    { fps: 10, q: 25, size: 384 },
    { fps: 8, q: 20, size: 320 },
  ];
  let last;
  for (const step of ladder) {
    const s = step.size;
    const vf = opts.crop
      ? `fps=${step.fps},scale=${s}:${s}:force_original_aspect_ratio=increase,crop=${s}:${s}`
      : `fps=${step.fps},scale=${s}:${s}:force_original_aspect_ratio=decrease,format=rgba,pad=${s}:${s}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`;
    last = await withTmp(buffer, 'mp4', 'webp', (i, o) =>
      ffmpeg(['-i', i, '-t', String(maxSeconds), '-vf', vf, '-c:v', 'libwebp', '-lossless', '0', '-q:v', String(step.q), '-compression_level', '6', '-loop', '0', '-preset', 'default', '-an', o])
    );
    if (last.length <= maxBytes) break;
  }
  if (last.length > maxBytes) throw new Error('Video terlalu berat untuk jadi stiker (coba yang lebih pendek).');
  return opts.exif === false ? last : addExif(last, opts);
}

/** Audio/video apa pun -> OGG/Opus mono 48kHz (format voice note WhatsApp). */
export async function toOpus(buffer, maxSeconds = 10) {
  let out;
  try {
    out = await withTmp(buffer, 'bin', 'ogg', (i, o) =>
      ffmpeg(['-i', i, '-vn', '-t', String(maxSeconds), '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '32k', '-f', 'ogg', o])
    );
  } catch (e) {
    if (/does not contain any stream|Output file is empty|matches no streams/i.test(e.message)) {
      const err = new Error('NO_AUDIO');
      err.code = 'NO_AUDIO';
      throw err;
    }
    throw e;
  }
  if (!out || out.length < 200) {
    const err = new Error('NO_AUDIO');
    err.code = 'NO_AUDIO';
    throw err;
  }
  return out;
}

/** Durasi (detik, desimal) dari buffer media. */
export async function mediaDuration(buffer, ext = 'bin') {
  const p = tmpFile(ext);
  await fs.writeFile(p, buffer);
  try {
    const bin = await getFfmpeg();
    let text = '';
    try {
      await execFileAsync(bin, ['-hide_banner', '-i', p]);
    } catch (e) {
      text = (e.stderr || '').toString();
    }
    const mt = text.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
    if (!mt) return 0;
    return Number(mt[1]) * 3600 + Number(mt[2]) * 60 + Number(mt[3]);
  } finally {
    await fs.remove(p).catch(() => {});
  }
}

// ---------------------------------------------------------------- ambil media dari pesan
const MEDIA_TYPES = {
  imageMessage: 'image',
  videoMessage: 'video',
  stickerMessage: 'sticker',
  audioMessage: 'audio',
  documentMessage: 'document',
};

function contextOf(content) {
  for (const key of Object.keys(content || {})) {
    const ci = content[key]?.contextInfo;
    if (ci) return ci;
  }
  return null;
}

/** Isi pesan yang di-reply (sudah dibuka dari pembungkus), atau null. */
export function getQuoted(m) {
  const content = normalizeMessageContent(m.message) || {};
  const q = contextOf(content)?.quotedMessage;
  return q ? normalizeMessageContent(q) || q : null;
}

function pickNode(content) {
  for (const key of Object.keys(MEDIA_TYPES)) {
    if (content?.[key]) return { node: content[key], type: key, kind: MEDIA_TYPES[key] };
  }
  return null;
}

/** Cari media di pesan itu sendiri / pesan yang di-reply. */
export function findMedia(m, { allow, only } = {}) {
  const own = pickNode(normalizeMessageContent(m.message) || {});
  const quoted = pickNode(getQuoted(m) || {});
  const order = [[own, 'self'], [quoted, 'quoted']].filter(([, src]) => !only || only === src);
  for (const [hit, source] of order) {
    if (hit && (!allow || allow.includes(hit.kind))) return { ...hit, source };
  }
  return null;
}

export async function downloadNode(node, kind) {
  const dlKind = kind === 'sticker' ? 'sticker' : kind === 'document' ? 'document' : kind;
  const stream = await downloadContentFromMessage(node, dlKind);
  const chunks = [];
  for await (const c of stream) chunks.push(c);
  return Buffer.concat(chunks);
}

/** Ambil + download media (pesan sendiri dulu, lalu reply). */
export async function getMedia(m, opts) {
  return loadMedia(findMedia(m, opts));
}

export async function loadMedia(hit) {
  if (!hit) return null;
  const buffer = await downloadNode(hit.node, hit.kind);
  const animated = hit.kind === 'sticker' ? isAnimatedWebp(buffer) : hit.kind === 'video';
  return { ...hit, buffer, animated };
}

/** Kompatibel dengan kode lama: download dari { key, message } */
export async function downloadMedia(sock, msg) {
  try {
    const content = normalizeMessageContent(msg.message) || {};
    const hit = pickNode(content) || pickNode(normalizeMessageContent(contextOf(content)?.quotedMessage) || {});
    if (!hit) return null;
    return await downloadNode(hit.node, hit.kind);
  } catch (e) {
    console.error('[downloadMedia]', e.message);
    return null;
  }
}

/** Buffer media -> stiker (+EXIF) apa pun jenis medianya. */
export async function makeSticker(media, opts = {}) {
  if (media.kind === 'image') return imageToSticker(media.buffer, opts);
  if (media.kind === 'video') return videoToSticker(media.buffer, opts);
  if (media.kind === 'sticker') return opts.exif === false ? media.buffer : addExif(media.buffer, opts);
  throw new Error('Jenis media tidak didukung untuk stiker.');
}

// ---------------------------------------------------------------- WebP animasi -> MP4 (ffmpeg tidak bisa decode WebP animasi)
let libReady = false;
export async function animatedWebpToMp4(buffer) {
  if (!libReady) {
    await webpmux.Image.initLib();
    libReady = true;
  }
  const img = new webpmux.Image();
  await img.load(buffer);
  const W = img.width;
  const H = img.height;
  const frames = img.frames || [];
  if (!img.hasAnim || !frames.length) {
    // stiker statis -> video 1 detik
    return withTmp(buffer, 'webp', 'mp4', (i, o) =>
      ffmpeg(['-loop', '1', '-i', i, '-t', '1', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', o])
    );
  }
  const canvas = Buffer.alloc(W * H * 4, 255); // latar putih (mp4 tidak punya transparansi)
  const rawPath = tmpFile('raw');
  const outPath = tmpFile('mp4');
  const fd = await fs.open(rawPath, 'w');
  let totalDelay = 0;
  try {
    for (let i = 0; i < frames.length; i++) {
      const fr = frames[i];
      const data = await img.getFrameData(i); // RGBA ukuran frame
      const fw = fr.width || W;
      const fh = fr.height || H;
      const fx = fr.x || 0;
      const fy = fr.y || 0;
      for (let y = 0; y < fh && fy + y < H; y++) {
        for (let x = 0; x < fw && fx + x < W; x++) {
          const s = (y * fw + x) * 4;
          const d = ((fy + y) * W + (fx + x)) * 4;
          const a = data[s + 3] / 255;
          canvas[d] = data[s] * a + canvas[d] * (1 - a);
          canvas[d + 1] = data[s + 1] * a + canvas[d + 1] * (1 - a);
          canvas[d + 2] = data[s + 2] * a + canvas[d + 2] * (1 - a);
          canvas[d + 3] = 255;
        }
      }
      totalDelay += fr.delay || 40;
      await fs.write(fd, canvas);
    }
  } finally {
    await fs.close(fd);
  }
  const fps = Math.min(30, Math.max(5, Math.round(1000 / (totalDelay / frames.length))));
  try {
    await ffmpeg([
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(fps), '-i', rawPath,
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-movflags', 'faststart', outPath,
    ]);
    return await fs.readFile(outPath);
  } finally {
    await fs.remove(rawPath).catch(() => {});
    await fs.remove(outPath).catch(() => {});
  }
}

/** Gambar apa pun (termasuk WebP statis) -> PNG. Jimp tidak bisa baca WebP, jadi pakai ffmpeg. */
export async function toPng(buffer) {
  return withTmp(buffer, 'img', 'png', (i, o) => ffmpeg(['-i', i, '-frames:v', '1', o]));
}

/** "pack|author" -> { pack, author } (kosong = pakai default config) */
export function parseWm(q) {
  if (!q) return {};
  const [pack, author] = q.split('|').map((x) => x.trim());
  return { ...(pack ? { pack } : {}), ...(author !== undefined ? { author } : {}) };
}
