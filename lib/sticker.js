/**
 * Helper sticker + download media Baileys
 */
import fs from 'fs-extra';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import Jimp from 'jimp';
import config from '../config.js';

const execAsync = promisify(exec);
const TMP = config.tempDir || './temp';
await fs.ensureDir(TMP);

function tmpFile(ext) {
  return path.join(TMP, `sticker_${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`);
}

export async function imageToSticker(buffer, options = {}) {
  const img = await Jimp.read(buffer);
  img.contain(512, 512);
  const pngBuf = await img.getBufferAsync(Jimp.MIME_PNG);
  const inPath = tmpFile('png');
  const outPath = tmpFile('webp');
  await fs.writeFile(inPath, pngBuf);
  try {
    await execAsync(
      `ffmpeg -y -i "${inPath}" -vcodec libwebp -filter:v "scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" -lossless 0 -compression_level 6 -q:v 50 -preset default -loop 0 -an -vsync 0 "${outPath}"`
    );
    return await fs.readFile(outPath);
  } catch {
    return pngBuf;
  } finally {
    await fs.remove(inPath).catch(() => {});
    await fs.remove(outPath).catch(() => {});
  }
}

export async function videoToSticker(buffer) {
  const inPath = tmpFile('mp4');
  const outPath = tmpFile('webp');
  await fs.writeFile(inPath, buffer);
  try {
    await execAsync(
      `ffmpeg -y -i "${inPath}" -vcodec libwebp -filter:v "fps=15,scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" -lossless 0 -compression_level 6 -q:v 40 -loop 0 -preset default -an -vsync 0 -t 6 "${outPath}"`
    );
    return await fs.readFile(outPath);
  } finally {
    await fs.remove(inPath).catch(() => {});
    await fs.remove(outPath).catch(() => {});
  }
}

export async function downloadMedia(sock, msg) {
  try {
    const { downloadContentFromMessage } = await import('@whiskeysockets/baileys');
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const target =
      msg.message?.imageMessage ||
      msg.message?.videoMessage ||
      msg.message?.stickerMessage ||
      msg.message?.audioMessage ||
      msg.message?.documentMessage ||
      quoted?.imageMessage ||
      quoted?.videoMessage ||
      quoted?.stickerMessage ||
      quoted?.audioMessage ||
      quoted?.documentMessage;
    if (!target) return null;
    let kind = 'image';
    const mt = target.mimetype || '';
    if (mt.startsWith('video') || msg.message?.videoMessage || quoted?.videoMessage) kind = 'video';
    else if (mt.startsWith('audio')) kind = 'audio';
    else if (mt.includes('webp') || msg.message?.stickerMessage || quoted?.stickerMessage) kind = 'sticker';
    const stream = await downloadContentFromMessage(target, kind);
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    return Buffer.concat(chunks);
  } catch (e) {
    console.error('[downloadMedia]', e.message);
    return null;
  }
}

export function getQuoted(m) {
  return m.message?.extendedTextMessage?.contextInfo?.quotedMessage || null;
}
