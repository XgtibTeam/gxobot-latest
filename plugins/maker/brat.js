import Jimp from 'jimp';
import { imageToSticker } from '../../lib/sticker.js';
import { fetchBuffer } from '../../lib/media.js';

/**
 * Brat-style text sticker (putih + teks hitam tebal).
 * Fallback API publik, lalu Jimp lokal.
 * .brat <teks>
 */
export default {
  command: ['brat'],
  category: 'maker',
  help: ['brat <teks> — sticker gaya brat'],
  premium: false,
  limit: true,
  cooldown: 5,
  async run({ sock, m, jid, q }) {
    if (!q) {
      await sock.sendMessage(jid, { text: 'Contoh: *.brat pepek*' }, { quoted: m });
      return;
    }
    const text = String(q).slice(0, 120).trim();
    await sock.sendMessage(jid, { text: '⏳ Bikin brat sticker...' }, { quoted: m });

    try {
      // coba API publik dulu
      const apis = [
        `https://brat.caliphdev.com/api/brat?text=${encodeURIComponent(text)}`,
        `https://api.siputzx.my.id/api/m/brat?text=${encodeURIComponent(text)}`,
      ];
      let buffer = null;
      for (const url of apis) {
        try {
          buffer = await fetchBuffer(url);
          if (buffer && buffer.length > 500) break;
          buffer = null;
        } catch {
          buffer = null;
        }
      }

      if (!buffer) {
        // fallback Jimp: putih + teks hitam
        const img = new Jimp(512, 512, 0xffffffff);
        const font = await Jimp.loadFont(Jimp.FONT_SANS_64_BLACK);
        const words = text.split(/\s+/);
        const lines = [];
        let line = '';
        for (const w of words) {
          const t = line ? `${line} ${w}` : w;
          if (t.length > 10 && line) {
            lines.push(line);
            line = w;
          } else line = t;
        }
        if (line) lines.push(line);
        const startY = Math.max(40, 256 - (lines.length * 50) / 2);
        let y = startY;
        for (const ln of lines.slice(0, 6)) {
          img.print(font, 20, y, { text: ln, alignmentX: Jimp.HORIZONTAL_ALIGN_LEFT }, 472);
          y += 70;
        }
        buffer = await img.getBufferAsync(Jimp.MIME_PNG);
      }

      const webp = await imageToSticker(buffer);
      await sock.sendMessage(jid, { sticker: webp }, { quoted: m });
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal brat: ${e.message}` }, { quoted: m });
    }
  },
};
