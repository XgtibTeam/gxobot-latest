import { getUser } from '../../lib/database.js';
import { addMoney, addExp, addItem, hasItem, useItem, formatMoney } from '../../lib/rpg.js';
import { rand, pick } from '../../lib/util.js';
const MONSTERS = [
  { name: 'Slime', hp: 30, atk: 5, exp: 15, gold: [50, 150] },
  { name: 'Goblin', hp: 50, atk: 10, exp: 25, gold: [100, 300] },
  { name: 'Orc', hp: 120, atk: 22, exp: 60, gold: [300, 700] },
  { name: 'Naga Muda', hp: 250, atk: 35, exp: 120, gold: [800, 2000] },
];
export default {
  command: ['dungeon', 'dg', 'nambang', 'mine'],
  category: 'game', help: ['dungeon', 'dungeon mine'],
  premium: false, limit: true, cooldown: 8,
  async run({ sock, m, jid, sender, args, user }) {
    const u = user || (await getUser(sender));
    if (['mine', 'nambang'].includes((args[0] || '').toLowerCase())) {
      if (!(await hasItem(sender, 'pickaxe'))) { await sock.sendMessage(jid, { text: 'Butuh pickaxe. *.shop buy pickaxe*' }, { quoted: m }); return; }
      const ores = [{ name: 'Batu', gold: rand(20, 80) }, { name: 'Besi', gold: rand(100, 250) }, { name: 'Emas', gold: rand(400, 900) }];
      const roll = Math.random();
      const ore = roll < 0.5 ? ores[0] : roll < 0.85 ? ores[1] : ores[2];
      await addMoney(sender, ore.gold); await addExp(sender, rand(8, 20));
      if (Math.random() < 0.05) { await useItem(sender, 'pickaxe', 1); await sock.sendMessage(jid, { text: `⛏️ ${ore.name} +${formatMoney(ore.gold)}\n💔 Pickaxe patah!` }, { quoted: m }); }
      else await sock.sendMessage(jid, { text: `⛏️ Nambang *${ore.name}*! +${formatMoney(ore.gold)}` }, { quoted: m });
      return;
    }
    const mon = pick(MONSTERS);
    let hpMon = mon.hp, hpPlayer = 50 + (u.level || 1) * 8;
    let atkPlayer = 8 + Math.floor((u.level || 1) * 1.5);
    if (await hasItem(sender, 'iron_sword')) atkPlayer += 15;
    else if (await hasItem(sender, 'sword')) atkPlayer += 5;
    let log = `🗡️ *Dungeon*\nMelawan *${mon.name}*\n\n`;
    for (let t = 1; t <= 6; t++) {
      const dmg = rand(Math.floor(atkPlayer * 0.7), atkPlayer);
      hpMon -= dmg; log += `Turn ${t}: pukul ${dmg}. HP musuh ${Math.max(0, hpMon)}\n`;
      if (hpMon <= 0) break;
      const dmgM = rand(Math.floor(mon.atk * 0.6), mon.atk);
      hpPlayer -= dmgM; log += `  ${mon.name} ${dmgM}. HP kamu ${Math.max(0, hpPlayer)}\n`;
      if (hpPlayer <= 0) break;
    }
    if (hpMon <= 0) {
      const gold = rand(mon.gold[0], mon.gold[1]);
      await addMoney(sender, gold); await addExp(sender, mon.exp);
      log += `\n🎉 Menang! +${formatMoney(gold)} +${mon.exp} EXP`;
    } else log += `\n💀 Kalah...`;
    await sock.sendMessage(jid, { text: log }, { quoted: m });
  },
};
