import Jimp from 'jimp';
import { downloadMedia, getQuoted } from '../../lib/sticker.js';

/**
 * Upscale / perjelas gambar (Jimp).
 * reply/kirim gambar + .hd
 */
export default {
  command: ['hd', 'remini', 'enhance'],
  category: 'maker',
  help: ['hd — reply gambar untuk perjelas'],
  premium: true,
  limit: true,
  cooldown: 8,
  async run({ sock, m, jid }) {
    const quoted = getQuoted(m);
    const has =
      m.message?.imageMessage ||
      quoted?.imageMessage ||
      quoted?.stickerMessage;
    if (!has) {
      await sock.sendMessage(jid, { text: 'Kirim/reply gambar + *.hd*' }, { quoted: m });
      return;
    }

    await sock.sendMessage(jid, { text: '✨ Memperjelas...' }, { quoted: m });
    try {
      const targetMsg = quoted ? { key: m.key, message: quoted } : m;
      const buffer = await downloadMedia(sock, targetMsg);
      if (!buffer) throw new Error('Gagal download');

      let img = await Jimp.read(buffer);
      const w = img.bitmap.width;
      const h = img.bitmap.height;
      // upscale 2x (max 2048)
      const scale = Math.min(2, 2048 / Math.max(w, h));
      img.scale(scale, Jimp.RESIZE_BICUBIC);
      img.contrast(0.15).brightness(0.05).quality(95);

      const out = await img.getBufferAsync(Jimp.MIME_JPEG);
      await sock.sendMessage(
        jid,
        { image: out, caption: `✅ HD ${Math.round(w * scale)}x${Math.round(h * scale)}` },
        { quoted: m }
      );
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal HD: ${e.message}` }, { quoted: m });
    }
  },
};
