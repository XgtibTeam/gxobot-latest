import axios from 'axios';
export default {
  command: ['short', 'shortlink', 'tiny'],
  category: 'tools', help: ['short <url>'],
  premium: false, limit: true, cooldown: 4,
  async run({ sock, m, jid, q }) {
    if (!q || !/^https?:\/\//i.test(q)) { await sock.sendMessage(jid, { text: '*.short https://...*' }, { quoted: m }); return; }
    try {
      const { data } = await axios.get('https://is.gd/create.php', { params: { format: 'simple', url: q.trim() }, timeout: 10000 });
      await sock.sendMessage(jid, { text: `🔗 ${data}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
