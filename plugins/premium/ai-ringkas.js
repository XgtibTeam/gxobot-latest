import { chat } from '../../lib/ai.js';
export default {
  command: ['ringkas', 'summarize'],
  category: 'premium', help: ['ringkas <teks>'],
  premium: true, limit: true, cooldown: 8,
  async run({ sock, m, jid, q }) {
    if (!q || q.length < 50) { await sock.sendMessage(jid, { text: 'Teks min ~50 karakter.' }, { quoted: m }); return; }
    try {
      const content = await chat([
        { role: 'system', content: 'Ringkas teks Bahasa Indonesia, poin jelas, max 1/3 panjang.' },
        { role: 'user', content: q.slice(0, 6000) },
      ]);
      await sock.sendMessage(jid, { text: `📝 *Ringkasan*\n\n${typeof content === 'string' ? content : JSON.stringify(content)}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
