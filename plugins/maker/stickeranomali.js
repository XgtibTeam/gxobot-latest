import Jimp from 'jimp';
import { downloadMedia, imageToSticker, getQuoted } from '../../lib/sticker.js';

/**
 * Sticker anomali — apply efek random aneh (invert, pixelate, glitch-ish, posterize).
 * Kirim/reply gambar + .stickeranomali [teks opsional di caption sticker]
 * Atau .stickeranomali teks → bikin sticker teks aneh.
 */
export default {
  command: ['stickeranomali', 'sanomali', 'anomali'],
  category: 'maker',
  help: ['stickeranomali — reply gambar untuk efek aneh', 'stickeranomali <teks>'],
  premium: false,
  limit: true,
  cooldown: 6,
  async run({ sock, m, jid, q }) {
    const quoted = getQuoted(m);
    const hasImg =
      m.message?.imageMessage ||
      quoted?.imageMessage ||
      quoted?.stickerMessage;

    await sock.sendMessage(jid, { text: '🌀 Bikin sticker anomali...' }, { quoted: m });

    try {
      let buffer;
      if (hasImg) {
        const targetMsg = quoted ? { key: m.key, message: quoted } : m;
        buffer = await downloadMedia(sock, targetMsg);
        if (!buffer) throw new Error('Gagal download media');
      } else if (q) {
        // teks → gambar random background + teks
        const img = new Jimp(512, 512, 0x1a1a2eff);
        const font = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
        const words = String(q).slice(0, 80).split(/\s+/);
        let lines = [];
        let line = '';
        for (const w of words) {
          const t = line ? `${line} ${w}` : w;
          if (t.length > 14 && line) {
            lines.push(line);
            line = w;
          } else line = t;
        }
        if (line) lines.push(line);
        let y = 200;
        for (const ln of lines.slice(0, 6)) {
          img.print(font, 0, y, { text: ln, alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER }, 512);
          y += 40;
        }
        buffer = await img.getBufferAsync(Jimp.MIME_PNG);
      } else {
        await sock.sendMessage(
          jid,
          { text: 'Kirim/reply gambar + *.stickeranomali*\natau *.stickeranomali anjink*' },
          { quoted: m }
        );
        return;
      }

      let img = await Jimp.read(buffer);
      img.cover(512, 512);

      // pilih 2–3 efek random
      const effects = [
        () => img.invert(),
        () => img.posterize(4 + Math.floor(Math.random() * 5)),
        () => img.pixelate(4 + Math.floor(Math.random() * 12)),
        () => img.contrast(0.4 + Math.random() * 0.5),
        () => img.brightness((Math.random() - 0.4) * 0.6),
        () => img.greyscale().contrast(0.8),
        () => {
          // channel shift kasar (glitch-ish)
          const clone = img.clone();
          clone.scan(0, 0, clone.bitmap.width, clone.bitmap.height, function (x, y, idx) {
            const r = this.bitmap.data[idx];
            this.bitmap.data[idx] = this.bitmap.data[idx + 2];
            this.bitmap.data[idx + 2] = r;
          });
          img = clone;
        },
        () => img.sepia().contrast(0.5),
      ];

      const picks = effects.sort(() => Math.random() - 0.5).slice(0, 2 + Math.floor(Math.random() * 2));
      for (const fn of picks) fn();

      // noise ringan
      img.scan(0, 0, img.bitmap.width, img.bitmap.height, function (x, y, idx) {
        if (Math.random() < 0.03) {
          const n = Math.floor(Math.random() * 80) - 40;
          this.bitmap.data[idx] = Math.min(255, Math.max(0, this.bitmap.data[idx] + n));
          this.bitmap.data[idx + 1] = Math.min(255, Math.max(0, this.bitmap.data[idx + 1] + n));
          this.bitmap.data[idx + 2] = Math.min(255, Math.max(0, this.bitmap.data[idx + 2] + n));
        }
      });

      const png = await img.getBufferAsync(Jimp.MIME_PNG);
      const webp = await imageToSticker(png);
      await sock.sendMessage(jid, { sticker: webp }, { quoted: m });
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal anomali: ${e.message}` }, { quoted: m });
    }
  },
};
