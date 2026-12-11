import { addMoney, addExp, formatMoney } from '../../lib/rpg.js';
import { sleep, rand, pick } from '../../lib/util.js';
const RUTE = ['Jakarta → Bali', 'Surabaya → Makassar', 'Medan → Jakarta', 'Bali → Singapore'];
export default {
  command: ['pilot', 'terbang', 'flight'],
  category: 'game', help: ['pilot — terbang (risiko crash)'],
  premium: false, limit: true, cooldown: 12,
  async run({ sock, m, jid, sender }) {
    const rute = pick(RUTE), fee = rand(8000, 25000);
    const frames = ['✈️          🏙️', '  ✈️        🏙️', '    ✈️      🏙️', '      ✈️    🏙️', '        ✈️  🏙️'];
    const sent = await sock.sendMessage(jid, { text: `✈️ *Pilot*\nRute: ${rute}\n\n${frames[0]}` }, { quoted: m });
    for (let i = 1; i < frames.length; i++) {
      await sleep(650);
      await sock.sendMessage(jid, { text: `✈️ *Pilot*\nRute: ${rute}\n\n${frames[i]}`, edit: sent.key }).catch(() => {});
    }
    if (Math.random() < 0.18) {
      const damage = rand(3000, 12000);
      await addMoney(sender, -damage);
      await sock.sendMessage(jid, { text: `💥 CRASH! Perbaikan -${formatMoney(damage)}` }, { quoted: m });
      return;
    }
    const repair = Math.random() < 0.25 ? rand(500, 2500) : 0;
    await addMoney(sender, fee - repair);
    await addExp(sender, rand(20, 45));
    let text = `✅ Mendarat!\nBayaran: ${formatMoney(fee)}`;
    if (repair) text += `\nKerusakan: -${formatMoney(repair)}`;
    await sock.sendMessage(jid, { text }, { quoted: m });
  },
};
