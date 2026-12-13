import config from '../../config.js';
import { isPremium, premiumLeft } from '../../lib/premium.js';
import { getUser } from '../../lib/database.js';

const CAT_ORDER = ['main', 'game', 'rpg', 'maker', 'jualan', 'jadibot', 'tools', 'premium', 'owner', 'admin', 'lainnya'];
const CAT_LABEL = {
  main: 'Main',
  game: 'Game',
  rpg: 'RPG',
  maker: 'Maker / Sticker',
  jualan: 'Jualan',
  jadibot: 'JadiBot',
  tools: 'Tools',
  premium: 'Premium',
  owner: 'Owner',
  admin: 'Admin / Sewa',
  lainnya: 'Lainnya',
};

function groupByCategory(plugins) {
  const cats = {};
  for (const p of plugins) {
    const cat = (p.category || 'lainnya').toLowerCase();
    if (!cats[cat]) cats[cat] = [];
    const cmds = Array.isArray(p.command) ? p.command : [p.command];
    const flags = [p.premium && 'Ⓟ', p.owner && 'Ⓞ', p.limit === false && 'Ⓛ']
      .filter(Boolean)
      .join('');
    cats[cat].push({ main: cmds[0], aliases: cmds.slice(1), flags, help: p.help?.[0] || '' });
  }
  return cats;
}

function renderCategory(cat, items, prefix) {
  let text = `*▣ ${CAT_LABEL[cat] || cat.toUpperCase()}*\n`;
  for (const item of items.sort((a, b) => a.main.localeCompare(b.main))) {
    text += `  ${prefix}${item.main} ${item.flags}\n`;
  }
  return text + '\n';
}

export default {
  command: [
    'menu',
    'help',
    'bantuan',
    'all',
    'menugame',
    'menurpg',
    'menumaker',
    'menutools',
    'menujualan',
    'menujadibot',
    'menupremium',
    'menuowner',
    'menuadmin',
    'menumain',
  ],
  category: 'main',
  help: [
    'menu — daftar kategori',
    'menugame / menutools / ... — fitur per kategori',
    'all — semua fitur',
  ],
  premium: false,
  limit: false,
  owner: false,
  group: false,
  async run({ sock, m, jid, sender, prefix, plugins, user, command, args, q }) {
    const u = user || (await getUser(sender));
    const prem = isPremium(u);
    const cats = groupByCategory(plugins);
    const p = prefix || '.';

    const header =
      `╭─「 *${config.botName}* 」\n` +
      `│ Halo *${u.name || 'User'}*!\n` +
      `│ Limit: ${prem ? '∞ Premium' : u.limit}\n` +
      `│ Status: ${prem ? 'Premium (' + premiumLeft(u) + ')' : 'Free'}\n` +
      `╰──────────────\n\n`;

    const footer = `\n_Ⓟ Premium  Ⓞ Owner  Ⓛ Tanpa limit_\n_Prefix: ${(config.prefix || ['.']).join(' ')}_`;

    // .all → semua fitur
    if (command === 'all') {
      let text = header + '*📦 SEMUA FITUR*\n\n';
      const sorted = Object.keys(cats).sort(
        (a, b) =>
          (CAT_ORDER.indexOf(a) === -1 ? 99 : CAT_ORDER.indexOf(a)) -
          (CAT_ORDER.indexOf(b) === -1 ? 99 : CAT_ORDER.indexOf(b))
      );
      for (const cat of sorted) text += renderCategory(cat, cats[cat], p);
      text += footer;
      await sock.sendMessage(jid, { text }, { quoted: m });
      return;
    }

    // .menugame / .menu game / .menu maker → kategori spesifik
    let targetCat = null;
    if (command.startsWith('menu') && command !== 'menu') {
      targetCat = command.replace(/^menu/, '').toLowerCase();
    } else if (command === 'menu' && (args[0] || q)) {
      targetCat = (args[0] || q).toLowerCase().replace(/^menu/, '');
    }

    if (targetCat) {
      // alias
      const alias = { sticker: 'maker', stickers: 'maker', sewa: 'admin', mod: 'admin' };
      targetCat = alias[targetCat] || targetCat;
      const items = cats[targetCat];
      if (!items?.length) {
        await sock.sendMessage(
          jid,
          {
            text:
              `Kategori *${targetCat}* tidak ada.\n\n` +
              `Yang tersedia:\n` +
              Object.keys(cats)
                .map((c) => `• ${p}menu${c}`)
                .join('\n'),
          },
          { quoted: m }
        );
        return;
      }
      let text = header + renderCategory(targetCat, items, p) + footer;
      await sock.sendMessage(jid, { text }, { quoted: m });
      return;
    }

    // .menu default → cuma daftar kategori
    let text = header + '*📚 KATEGORI MENU*\n\n';
    const sorted = Object.keys(cats).sort(
      (a, b) =>
        (CAT_ORDER.indexOf(a) === -1 ? 99 : CAT_ORDER.indexOf(a)) -
        (CAT_ORDER.indexOf(b) === -1 ? 99 : CAT_ORDER.indexOf(b))
    );
    for (const cat of sorted) {
      const count = cats[cat].length;
      text += `  ${p}menu${cat} — ${CAT_LABEL[cat] || cat} (${count})\n`;
    }
    text += `\n${p}all — tampilkan semua fitur\n`;
    text += footer;
    await sock.sendMessage(jid, { text }, { quoted: m });
  },
};
