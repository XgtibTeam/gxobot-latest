import Jimp from 'jimp';
import { downloadMedia, imageToSticker, getQuoted } from '../../lib/sticker.js';

/**
 * Sticker meme — teks atas | teks bawah di atas gambar.
 * .smeme atas|bawah  (reply/kirim gambar)
 * .smeme teks  (hanya bawah)
 */
export default {
  command: ['smeme', 'stickermeme'],
  category: 'maker',
  help: ['smeme atas|bawah — reply gambar', 'smeme teks'],
  premium: false,
  limit: true,
  cooldown: 5,
  async run({ sock, m, jid, q }) {
    const quoted = getQuoted(m);
    const has =
      m.message?.imageMessage ||
      m.message?.stickerMessage ||
      quoted?.imageMessage ||
      quoted?.stickerMessage;
    if (!has) {
      await sock.sendMessage(
        jid,
        { text: 'Kirim/reply gambar + *.smeme atas|bawah*\nContoh: *.smeme when|pepek*' },
        { quoted: m }
      );
      return;
    }
    if (!q) {
      await sock.sendMessage(jid, { text: 'Isi teks: *.smeme atas|bawah*' }, { quoted: m });
      return;
    }

    let top = '', bottom = '';
    if (q.includes('|')) {
      const parts = q.split('|');
      top = (parts[0] || '').trim().slice(0, 40);
      bottom = (parts.slice(1).join('|') || '').trim().slice(0, 40);
    } else {
      bottom = q.trim().slice(0, 40);
    }

    await sock.sendMessage(jid, { text: '⏳ Bikin smeme...' }, { quoted: m });
    try {
      const targetMsg = quoted ? { key: m.key, message: quoted } : m;
      const buffer = await downloadMedia(sock, targetMsg);
      if (!buffer) throw new Error('Gagal download');

      const img = await Jimp.read(buffer);
      img.cover(512, 512);
      const font = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
      const fontShadow = await Jimp.loadFont(Jimp.FONT_SANS_32_BLACK);

      const printCentered = async (txt, y) => {
        if (!txt) return;
        // shadow
        img.print(fontShadow, 2, y + 2, { text: txt.toUpperCase(), alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER }, 512);
        img.print(font, 0, y, { text: txt.toUpperCase(), alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER }, 512);
      };

      await printCentered(top, 16);
      await printCentered(bottom, 460);

      const png = await img.getBufferAsync(Jimp.MIME_PNG);
      const webp = await imageToSticker(png);
      await sock.sendMessage(jid, { sticker: webp }, { quoted: m });
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal smeme: ${e.message}` }, { quoted: m });
    }
  },
};
