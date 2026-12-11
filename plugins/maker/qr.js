import { fetchBuffer } from '../../lib/media.js';
export default {
  command: ['qr', 'qrcode'],
  category: 'maker', help: ['qr <teks/url>'],
  premium: false, limit: true, cooldown: 3,
  async run({ sock, m, jid, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.qr https://...*' }, { quoted: m }); return; }
    try {
      const buffer = await fetchBuffer(`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(q.slice(0, 500))}`);
      await sock.sendMessage(jid, { image: buffer, caption: '✅ QR' }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
