import { mediafireDl } from '../../lib/scrapers/mediafire.js';
export default {
  command: ['mediafire', 'mf'],
  category: 'tools', help: ['mediafire <url>'],
  premium: false, limit: true, cooldown: 10,
  async run({ sock, m, jid, q }) {
    if (!q || !q.includes('mediafire.com')) { await sock.sendMessage(jid, { text: '*.mediafire <url>*' }, { quoted: m }); return; }
    try {
      const info = await mediafireDl(q.trim());
      await sock.sendMessage(jid, { text: `📁 *${info.name}*\n${info.size}\n\n${info.url}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
