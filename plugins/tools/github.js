import { searchRepos, repoInfo } from '../../lib/scrapers/github.js';
export default {
  command: ['github', 'gh', 'repo'],
  category: 'tools', help: ['github <query>', 'github info owner/repo'],
  premium: false, limit: true, cooldown: 5,
  async run({ sock, m, jid, args, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.github baileys*' }, { quoted: m }); return; }
    try {
      if ((args[0]||'').toLowerCase() === 'info' && args[1]) {
        const info = await repoInfo(args[1]);
        await sock.sendMessage(jid, { text: `📦 *${info.name}*\n${info.desc||'-'}\n⭐${info.stars} 🍴${info.forks}\n${info.url}` }, { quoted: m }); return;
      }
      const list = await searchRepos(q, 5);
      let text = `🔎 *${q}*\n\n`;
      for (const r of list) text += `• *${r.name}* ⭐${r.stars}\n  ${r.url}\n\n`;
      await sock.sendMessage(jid, { text }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
