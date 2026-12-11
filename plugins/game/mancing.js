import { addMoney, addExp, useItem, hasItem, formatMoney } from '../../lib/rpg.js';
import { rand } from '../../lib/util.js';
const IKAN = [
  { name: 'Ikan Mas', price: 200, exp: 5, rate: 40 },
  { name: 'Lele', price: 350, exp: 8, rate: 25 },
  { name: 'Nila', price: 500, exp: 12, rate: 15 },
  { name: 'Gurame', price: 900, exp: 20, rate: 10 },
  { name: 'Hiu (langka)', price: 5000, exp: 50, rate: 3 },
  { name: 'Sepatu Bot', price: 0, exp: 1, rate: 7 },
];
export default {
  command: ['mancing', 'fishing', 'fish'],
  category: 'game', help: ['mancing — butuh umpan'],
  premium: false, limit: true, cooldown: 8,
  async run({ sock, m, jid, sender }) {
    if (!(await hasItem(sender, 'bait', 1))) { await sock.sendMessage(jid, { text: 'Butuh umpan. *.shop buy bait*' }, { quoted: m }); return; }
    await useItem(sender, 'bait', 1);
    const total = IKAN.reduce((s, i) => s + i.rate, 0);
    let r = rand(1, total), can;
    for (const i of IKAN) { r -= i.rate; if (r <= 0) { can = i; break; } }
    await addMoney(sender, can.price); await addExp(sender, can.exp);
    await sock.sendMessage(jid, { text: `🎣 Dapat *${can.name}*!\n+${formatMoney(can.price)} +${can.exp} EXP` }, { quoted: m });
  },
};
