import { getUser } from '../../lib/database.js';
import { addMoney, formatMoney } from '../../lib/rpg.js';
import { pick } from '../../lib/util.js';
const ICONS = ['🍒', '🍋', '🍇', '🍉', '⭐', '💎', '7️⃣'];
export default {
  command: ['slot', 'slots'],
  category: 'game',
  help: ['slot [taruhan]'],
  premium: false, limit: true, cooldown: 4,
  async run({ sock, m, jid, sender, args, user }) {
    const u = user || (await getUser(sender));
    let bet = parseInt(args[0], 10) || 100;
    if (bet < 50) bet = 50;
    if ((u.money || 0) < bet) { await sock.sendMessage(jid, { text: `Uang kurang (${formatMoney(u.money)})` }, { quoted: m }); return; }
    await addMoney(sender, -bet);
    const r = [pick(ICONS), pick(ICONS), pick(ICONS)];
    let multi = 0;
    if (r[0] === r[1] && r[1] === r[2]) multi = r[0] === '💎' ? 10 : r[0] === '7️⃣' ? 8 : r[0] === '⭐' ? 5 : 3;
    else if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) multi = 1.5;
    const win = Math.floor(bet * multi);
    if (win > 0) await addMoney(sender, win);
    await sock.sendMessage(jid, { text: `🎰 *SLOT*\n\n| ${r[0]} | ${r[1]} | ${r[2]} |\n\n${multi >= 3 ? '🎉 JACKPOT! ' : multi > 0 ? 'Menang ' : 'Kalah -'}${formatMoney(multi > 0 ? win : bet)}` }, { quoted: m });
  },
};
