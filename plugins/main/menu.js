import config from '../../config.js';
import { isPremium, premiumLeft } from '../../lib/premium.js';
import { getUser } from '../../lib/database.js';

export default {
  command: ['menu', 'help', 'bantuan'],
  category: 'main',
  help: ['menu — tampilkan semua perintah'],
  premium: false, limit: false, owner: false, group: false,
  async run({ sock, m, jid, sender, prefix, plugins, user }) {
    const u = user || (await getUser(sender));
    const prem = isPremium(u);
    const cats = {};
    for (const p of plugins) {
      const cat = (p.category || 'lainnya').toLowerCase();
      if (!cats[cat]) cats[cat] = [];
      const cmds = Array.isArray(p.command) ? p.command : [p.command];
      const flags = [p.premium && 'Ⓟ', p.owner && 'Ⓞ', p.limit === false && 'Ⓛ'].filter(Boolean).join('');
      cats[cat].push({ main: cmds[0], flags });
    }
    const order = ['main', 'game', 'rpg', 'maker', 'jualan', 'jadibot', 'tools', 'premium', 'owner', 'lainnya'];
    const sorted = Object.keys(cats).sort((a, b) => (order.indexOf(a) === -1 ? 99 : order.indexOf(a)) - (order.indexOf(b) === -1 ? 99 : order.indexOf(b)));
    let text = `╭─「 *${config.botName}* 」\n│ Halo *${u.name || 'User'}*!\n│ Limit: ${prem ? '∞ Premium' : u.limit}\n│ Status: ${prem ? 'Premium (' + premiumLeft(u) + ')' : 'Free'}\n╰──────────────\n\n`;
    for (const cat of sorted) {
      text += `*▣ ${cat.toUpperCase()}*\n`;
      for (const item of cats[cat].sort((a, b) => a.main.localeCompare(b.main))) {
        text += `  ${prefix}${item.main} ${item.flags}\n`;
      }
      text += '\n';
    }
    text += `_Ⓟ Premium  Ⓞ Owner  Ⓛ Tanpa limit_\n_Prefix: ${config.prefix.join(' ')}_`;
    await sock.sendMessage(jid, { text }, { quoted: m });
  },
};
