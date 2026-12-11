import { chat } from '../../lib/ai.js';
export default {
  command: ['skripsi', 'makalah'],
  category: 'maker', help: ['skripsi <topik> (PREMIUM)'],
  premium: true, limit: true, cooldown: 20,
  async run({ sock, m, jid, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.skripsi pengaruh sosmed ke mahasiswa*' }, { quoted: m }); return; }
    await sock.sendMessage(jid, { text: '📚 Menyusun outline...' }, { quoted: m });
    try {
      const content = await chat([
        { role: 'system', content: 'Asisten akademik. Buat kerangka skripsi lengkap Bahasa Indonesia formal. Jangan mengarang statistik palsu.' },
        { role: 'user', content: `Topik: ${q}` },
      ], { maxTokens: 3000 });
      const text = typeof content === 'string' ? content : JSON.stringify(content);
      for (const chunk of (text.match(/[\s\S]{1,3500}/g) || [text])) {
        await sock.sendMessage(jid, { text: chunk }, { quoted: m });
      }
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
