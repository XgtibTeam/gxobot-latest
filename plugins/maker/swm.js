import { downloadMedia, imageToSticker, videoToSticker, getQuoted } from '../../lib/sticker.js';
import config from '../../config.js';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs-extra';
import path from 'path';

const execAsync = promisify(exec);
const TMP = config.tempDir || './temp';

/**
 * Sticker With Metadata (custom pack name / author).
 * .swm pack|author  (reply sticker/gambar/video)
 * .swm packname
 */
export default {
  command: ['swm', 'wm', 'take'],
  category: 'maker',
  help: ['swm pack|author — reply sticker/gambar', 'swm packname'],
  premium: false,
  limit: true,
  cooldown: 5,
  async run({ sock, m, jid, q }) {
    const quoted = getQuoted(m);
    const has =
      m.message?.imageMessage ||
      m.message?.videoMessage ||
      m.message?.stickerMessage ||
      quoted?.imageMessage ||
      quoted?.videoMessage ||
      quoted?.stickerMessage;

    if (!has) {
      await sock.sendMessage(
        jid,
        { text: 'Reply sticker/gambar/video + *.swm pack|author*\nContoh: *.swm Vorie|Bot*' },
        { quoted: m }
      );
      return;
    }

    let pack = config.botName || 'Vorie';
    let author = config.ownerName || 'Vorie';
    if (q) {
      if (q.includes('|')) {
        const [p, a] = q.split('|');
        pack = (p || pack).trim().slice(0, 32) || pack;
        author = (a || author).trim().slice(0, 32) || author;
      } else {
        pack = q.trim().slice(0, 32);
      }
    }

    await sock.sendMessage(jid, { text: '⏳ Pasang watermark...' }, { quoted: m });
    try {
      const targetMsg = quoted ? { key: m.key, message: quoted } : m;
      const buffer = await downloadMedia(sock, targetMsg);
      if (!buffer) throw new Error('Gagal download');

      const isVideo = !!(
        targetMsg.message?.videoMessage ||
        quoted?.videoMessage
      );
      const isSticker = !!(
        targetMsg.message?.stickerMessage ||
        quoted?.stickerMessage
      );

      let webp;
      if (isVideo) webp = await videoToSticker(buffer);
      else if (isSticker) webp = buffer; // already webp hopefully
      else webp = await imageToSticker(buffer);

      // inject EXIF packname/author via webpmux if available, else kirim biasa
      await fs.ensureDir(TMP);
      const inPath = path.join(TMP, `swm_${Date.now()}.webp`);
      const outPath = path.join(TMP, `swm_out_${Date.now()}.webp`);
      const exifPath = path.join(TMP, `swm_${Date.now()}.exif`);
      await fs.writeFile(inPath, webp);

      try {
        // minimal EXIF for WhatsApp sticker pack
        const json = {
          'sticker-pack-id': 'vorie.bot.sticker',
          'sticker-pack-name': pack,
          'sticker-pack-publisher': author,
          emojis: ['✨'],
        };
        const jsonBuf = Buffer.from(JSON.stringify(json), 'utf8');
        const exif = Buffer.concat([
          Buffer.from([
            0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
            0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
          ]),
          Buffer.from([jsonBuf.length, 0x00, 0x00, 0x00]),
          jsonBuf,
        ]);
        await fs.writeFile(exifPath, exif);
        await execAsync(`webpmux -set exif "${exifPath}" "${inPath}" -o "${outPath}"`);
        webp = await fs.readFile(outPath);
      } catch {
        // webpmux tidak ada — kirim tanpa metadata, tetap sticker
      } finally {
        await fs.remove(inPath).catch(() => {});
        await fs.remove(outPath).catch(() => {});
        await fs.remove(exifPath).catch(() => {});
      }

      await sock.sendMessage(jid, { sticker: webp }, { quoted: m });
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal SWM: ${e.message}` }, { quoted: m });
    }
  },
};
