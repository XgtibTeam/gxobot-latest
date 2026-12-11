import { getUser } from '../../lib/database.js';
import { isPremium, premiumLeft } from '../../lib/premium.js';
import { formatMoney, expToLevel } from '../../lib/rpg.js';
export default {
  command: ['profile', 'profil', 'me'],
  category: 'rpg',
  help: ['profile — lihat profil RPG'],
  premium: false, limit: false,
  async run({ sock, m, jid, sender, user }) {
    const u = user || (await getUser(sender));
    const prem = isPremium(u);
    const need = expToLevel(u.level || 1);
    let text = `👤 *Profil ${u.name || 'User'}*\n\n🆔 ${sender.split('@')[0]}\n⭐ Level: ${u.level || 1}\n✨ EXP: ${u.exp || 0} / ${need}\n💰 Uang: ${formatMoney(u.money)}\n🎫 Limit: ${prem ? '∞' : u.limit}\n👑 Premium: ${prem ? premiumLeft(u) : 'Tidak'}\n\nKetik *.inv* untuk inventory.`;
    await sock.sendMessage(jid, { text }, { quoted: m });
  },
};
