import { pluginList } from '../../lib/loader.js';
import { isPremium, premiumLeft } from '../../lib/premium.js';
import { getUser } from '../../lib/database.js';
export default {
  command: ['premiummenu', 'menupremium', 'pmenu'],
  category: 'premium', help: ['premiummenu'],
  premium: false, limit: false,
  async run({ sock, m, jid, sender, prefix, user }) {
    const u = user || (await getUser(sender));
    const prem = isPremium(u);
    const cats = {};
    for (const p of pluginList.filter(p => p.premium)) {
      const cat = (p.category || 'lainnya').toLowerCase();
      if (!cats[cat]) cats[cat] = [];
      const cmds = Array.isArray(p.command) ? p.command : [p.command];
      cats[cat].push(cmds[0]);
    }
    let text = `╭─「 *Menu Premium* 」\n│ ${prem ? '✅ ' + premiumLeft(u) : '❌ Belum premium'}\n╰──────────────\n\n`;
    for (const cat of Object.keys(cats).sort()) {
      text += `*▣ ${cat.toUpperCase()}*\n`;
      for (const c of cats[cat].sort()) text += `  ${prefix}${c}\n`;
      text += '\n';
    }
    text += `💡 *.premium* untuk harga`;
    await sock.sendMessage(jid, { text }, { quoted: m });
  },
};
