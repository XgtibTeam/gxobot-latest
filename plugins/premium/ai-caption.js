import { chat } from '../../lib/ai.js';
export default {
  command: ['caption', 'aicaption'],
  category: 'premium', help: ['caption <topik>'],
  premium: true, limit: true, cooldown: 6,
  async run({ sock, m, jid, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.caption promo sepatu diskon 30%*' }, { quoted: m }); return; }
    try {
      const content = await chat([
        { role: 'system', content: 'Buat 3 caption IG/WA Bahasa Indonesia + emoji + hashtag.' },
        { role: 'user', content: q },
      ]);
      await sock.sendMessage(jid, { text: `✨ *Caption*\n\n${typeof content === 'string' ? content : JSON.stringify(content)}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
