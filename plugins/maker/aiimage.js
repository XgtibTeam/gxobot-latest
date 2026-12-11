import { generateImage } from '../../lib/ai.js';
import { fetchBuffer } from '../../lib/media.js';
export default {
  command: ['aiimage', 'gambar', 'imgai'],
  category: 'maker', help: ['aiimage <prompt> (PREMIUM)'],
  premium: true, limit: true, cooldown: 15,
  async run({ sock, m, jid, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.aiimage kucing oren di pantai*' }, { quoted: m }); return; }
    await sock.sendMessage(jid, { text: '🎨 Menggambar...' }, { quoted: m });
    try {
      const { url } = await generateImage(q);
      const buffer = await fetchBuffer(url);
      await sock.sendMessage(jid, { image: buffer, caption: `✅ ${q.slice(0, 80)}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: `Gagal: ${e.message}\nCek lib/ai.js (SESUAIKAN)` }, { quoted: m }); }
  },
};
