import { getUser } from '../../lib/database.js';
import { addMoney, formatMoney } from '../../lib/rpg.js';
import { rand } from '../../lib/util.js';
const CARDS = [
  { name: 'Common', emoji: '📦', multi: [0.5, 1.2], weight: 50 },
  { name: 'Rare', emoji: '🎁', multi: [1.5, 3], weight: 30 },
  { name: 'Epic', emoji: '💎', multi: [3, 6], weight: 15 },
  { name: 'Legendary', emoji: '👑', multi: [8, 15], weight: 5 },
];
export default {
  command: ['box', 'kartubox', 'openbox'],
  category: 'game', help: ['box [taruhan]'],
  premium: false, limit: true, cooldown: 5,
  async run({ sock, m, jid, sender, args, user }) {
    const u = user || (await getUser(sender));
    let bet = parseInt(args[0], 10) || 150;
    if (bet < 50) bet = 50;
    if ((u.money || 0) < bet) { await sock.sendMessage(jid, { text: 'Uang kurang' }, { quoted: m }); return; }
    await addMoney(sender, -bet);
    const totalW = CARDS.reduce((s, c) => s + c.weight, 0);
    let r = rand(1, totalW), card;
    for (const c of CARDS) { r -= c.weight; if (r <= 0) { card = c; break; } }
    const multi = card.multi[0] + Math.random() * (card.multi[1] - card.multi[0]);
    const win = Math.floor(bet * multi);
    await addMoney(sender, win);
    await sock.sendMessage(jid, { text: `${card.emoji} *${card.name}*\nTaruhan ${formatMoney(bet)} → *${formatMoney(win)}* (x${multi.toFixed(1)})` }, { quoted: m });
  },
};
