import { downloadMedia, imageToSticker, videoToSticker, getQuoted } from '../../lib/sticker.js';
export default {
  command: ['sticker', 's', 'stiker'],
  category: 'maker', help: ['sticker — dari gambar/video'],
  premium: false, limit: true, cooldown: 5,
  async run({ sock, m, jid }) {
    const quoted = getQuoted(m);
    const has = m.message?.imageMessage || m.message?.videoMessage || quoted?.imageMessage || quoted?.videoMessage;
    if (!has) { await sock.sendMessage(jid, { text: 'Kirim/reply gambar/video + *.sticker*' }, { quoted: m }); return; }
    await sock.sendMessage(jid, { text: '⏳ Bikin sticker...' }, { quoted: m });
    const targetMsg = quoted ? { key: m.key, message: quoted } : m;
    const buffer = await downloadMedia(sock, targetMsg);
    if (!buffer) { await sock.sendMessage(jid, { text: 'Gagal download.' }, { quoted: m }); return; }
    const isVideo = !!(targetMsg.message?.videoMessage || quoted?.videoMessage);
    try {
      const webp = isVideo ? await videoToSticker(buffer) : await imageToSticker(buffer);
      await sock.sendMessage(jid, { sticker: webp }, { quoted: m });
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal: ${e.message}` }, { quoted: m });
    }
  },
};
