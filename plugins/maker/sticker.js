import { getMedia, makeSticker, parseWm } from '../../lib/sticker.js';
export default {
  command: ['sticker', 's', 'stiker'],
  category: 'maker', help: ['sticker [pack|author] — dari gambar/video/stiker (kirim atau reply)'],
  premium: false, limit: true, cooldown: 5,
  async run({ sock, m, jid, q, args }) {
    const crop = args.some((a) => a.toLowerCase() === 'crop');
    const text = q.replace(/\bcrop\b/i, '').trim();
    const media = await getMedia(m, { allow: ['image', 'video', 'sticker'] });
    if (!media) { await sock.sendMessage(jid, { text: 'Kirim/reply gambar/video/stiker + *.sticker*\nOpsional: *.s pack|author* atau *.s crop*' }, { quoted: m }); return; }
    await sock.sendMessage(jid, { text: '⏳ Bikin sticker...' }, { quoted: m });
    try {
      const webp = await makeSticker(media, { ...parseWm(text), crop });
      await sock.sendMessage(jid, { sticker: webp }, { quoted: m });
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal: ${e.message}` }, { quoted: m });
    }
  },
};
