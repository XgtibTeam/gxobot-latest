/**
 * Sound Sticker WhatsApp (stiker + audio dalam SATU pesan).
 *
 * Format (hasil reverse-engineering komunitas, Baileys belum mendukung resmi):
 *   Message.134 { 1: Message { 26: StickerMessage { ...field stiker biasa...,
 *                                                   24: 0,
 *                                                   26: AudioMessage } } }
 * - stiker  = WebP (animasi/statis), diupload sebagai media "sticker"
 * - audio   = OGG/Opus, diupload terpisah sebagai media "audio"
 * Karena proto Baileys tidak punya field 134 / StickerMessage.26, kita patch
 * proto.Message.encode HANYA untuk pesan yang terdaftar (pesan lain tidak berubah).
 */
import crypto from 'crypto';
import fs from 'fs-extra';
import {
  proto,
  encryptedStream,
  getMediaKeys,
  prepareWAMessageMedia,
  generateWAMessageFromContent,
} from '@whiskeysockets/baileys';

const registry = new Map(); // base64(sticker fileSha256) -> AudioMessage (object biasa)
let patched = false;

function varint(n) {
  const out = [];
  let v = n >>> 0;
  while (v > 0x7f) {
    out.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(v);
  return Buffer.from(out);
}
const tag = (field, wire) => varint((field << 3) | wire);
const lenField = (field, buf) => Buffer.concat([tag(field, 2), varint(buf.length), buf]);

/** Isi FutureProofMessage (field 1 -> Message{26: StickerMessage + audio}). */
export function buildFutureProof(stickerMessage, audioMessage) {
  const stickerBytes = proto.Message.StickerMessage.encode(stickerMessage).finish();
  const audioBytes = proto.Message.AudioMessage.encode(audioMessage).finish();
  const inner = Buffer.concat([stickerBytes, tag(24, 0), varint(0), lenField(26, audioBytes)]);
  return lenField(1, lenField(26, inner));
}

/** Field 134 lengkap (tag + panjang + isi) — dipakai untuk verifikasi/tes. */
export const encodeSoundStickerField = (sticker, audio) => lenField(134, buildFutureProof(sticker, audio));

export function patchProto() {
  if (patched) return;
  patched = true;
  const orig = proto.Message.encode;
  proto.Message.encode = function patchedEncode(msg, writer) {
    const sha = msg?.stickerMessage?.fileSha256;
    const audio = sha && registry.get(Buffer.from(sha).toString('base64'));
    if (!audio) return orig.call(this, msg, writer);
    const { stickerMessage, ...rest } = msg;
    const w = orig.call(this, rest, writer);
    return w.uint32((134 << 3) | 2).bytes(buildFutureProof(stickerMessage, audio));
  };
}

/** HMAC per blok 64 KiB (10 byte), terhubung dengan 16 byte sebelumnya (IV untuk blok pertama). */
export function makeSidecar(cipher, macKey, iv) {
  const BLOCK = 64 * 1024;
  const parts = [];
  for (let start = 0; start < cipher.length; start += BLOCK) {
    const end = Math.min(start + BLOCK, cipher.length);
    const prev = start === 0 ? iv : cipher.subarray(start - 16, start);
    const mac = crypto.createHmac('sha256', macKey).update(prev).update(cipher.subarray(start, end)).digest();
    parts.push(mac.subarray(0, 10));
  }
  return Buffer.concat(parts);
}

async function uploadAudio(sock, ogg, seconds) {
  const { mediaKey, encFilePath, fileEncSha256, fileSha256, fileLength } = await encryptedStream(ogg, 'audio', {});
  try {
    const { macKey, iv } = await getMediaKeys(mediaKey, 'audio');
    const enc = await fs.readFile(encFilePath);
    const streamingSidecar = makeSidecar(enc.subarray(0, enc.length - 10), macKey, iv);
    const up = await sock.waUploadToServer(encFilePath, {
      fileEncSha256B64: fileEncSha256.toString('base64'),
      mediaType: 'audio',
    });
    return {
      url: up.mediaUrl,
      directPath: up.directPath,
      mimetype: 'audio/ogg; codecs=opus',
      fileSha256,
      fileEncSha256,
      fileLength,
      mediaKey,
      mediaKeyTimestamp: Math.floor(Date.now() / 1000),
      seconds: Math.max(1, Math.round(seconds)),
      ptt: true,
      streamingSidecar,
    };
  } finally {
    await fs.remove(encFilePath).catch(() => {});
  }
}

/**
 * Kirim sound sticker.
 * @param webp  Buffer WebP (512x512, animasi atau statis)
 * @param ogg   Buffer OGG/Opus
 */
export async function sendSoundSticker(sock, jid, webp, ogg, { quoted, seconds = 5, animated = true } = {}) {
  patchProto();

  const media = await prepareWAMessageMedia(
    { sticker: webp, mimetype: 'image/webp', isAnimated: animated },
    { upload: sock.waUploadToServer }
  );
  const sticker = media.stickerMessage;
  sticker.isAnimated = animated;
  if (!sticker.width) sticker.width = 512;
  if (!sticker.height) sticker.height = 512;

  const audio = await uploadAudio(sock, ogg, seconds);
  const key = Buffer.from(sticker.fileSha256).toString('base64');
  registry.set(key, audio);
  setTimeout(() => registry.delete(key), 10 * 60 * 1000).unref?.();

  const full = generateWAMessageFromContent(
    jid,
    { stickerMessage: sticker },
    { userJid: sock.user?.id, quoted }
  );
  await sock.relayMessage(jid, full.message, { messageId: full.key.id });
  return full;
}
