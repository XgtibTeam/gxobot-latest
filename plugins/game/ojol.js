import { getUser, saveUser } from '../../lib/database.js';
import { addMoney, addExp, formatMoney } from '../../lib/rpg.js';
import { sleep, rand, pick } from '../../lib/util.js';
import config from '../../config.js';
import { banUser } from '../../lib/ban.js';
const NAMA = ['Bu Siti', 'Pak Budi', 'Mas Andi', 'Mbak Rina', 'Om Joko'];
const TUJUAN = ['pasar', 'kantor', 'sekolah', 'mall', 'stasiun'];
export default {
  command: ['ojol', 'ojek', 'gojek'],
  category: 'game',
  help: ['ojol — kerja ojek online'],
  premium: false, limit: true, cooldown: 10,
  async run({ sock, m, jid, sender, user }) {
    const u = user || (await getUser(sender));
    const pelanggan = pick(NAMA), tujuan = pick(TUJUAN), jarak = rand(2, 15), bayar = jarak * rand(2000, 4000);
    const frames = ['🛵💨          🏠', '  🛵💨        🏠', '    🛵💨      🏠', '      🛵💨    🏠', '        🛵💨  🏠', '          🛵💨🏠'];
    const sent = await sock.sendMessage(jid, { text: `🛵 *Ojol*\nAntar ${pelanggan} ke ${tujuan} (${jarak} km)...\n\n${frames[0]}` }, { quoted: m });
    for (let i = 1; i < frames.length; i++) {
      await sleep(700);
      await sock.sendMessage(jid, { text: `🛵 *Ojol*\nAntar ${pelanggan} ke ${tujuan} (${jarak} km)...\n\n${frames[i]}`, edit: sent.key }).catch(() => {});
    }
    const stars = rand(1, 5);
    let streak = u.ojol1StarStreak || 0;
    if (stars === 1) streak++; else streak = 0;
    await addMoney(sender, bayar);
    await addExp(sender, Math.floor(jarak * 3));
    await saveUser(sender, { ojol1StarStreak: streak });
    let extra = '';
    const limit1 = config.ojol?.banAfter1Star || 5;
    if (streak >= limit1) {
      await banUser(sender, config.ojol?.banDurationHours || 24, 'Terlalu banyak bintang 1');
      await saveUser(sender, { ojol1StarStreak: 0 });
      extra = `\n\n🚫 Bintang 1 ${limit1}x berturut — ban 24 jam!`;
    }
    await sock.sendMessage(jid, { text: `✅ Sampai!\nRating: ${'⭐'.repeat(stars)}${'☆'.repeat(5 - stars)}\nBayaran: ${formatMoney(bayar)}${extra}` }, { quoted: m });
  },
};
