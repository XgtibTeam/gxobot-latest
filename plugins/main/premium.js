import config from '../../config.js';
import { isPremium, premiumLeft } from '../../lib/premium.js';
import { getUser } from '../../lib/database.js';
export default {
  command: ['premium', 'prem'],
  category: 'main',
  help: ['premium — info & harga premium'],
  premium: false, limit: false, owner: false,
  async run({ sock, m, jid, sender, user }) {
    const u = user || (await getUser(sender));
    const prem = isPremium(u);
    let text = `*✨ Premium ${config.botName}*\n\n`;
    text += prem ? `Status kamu: *Premium*\nSisa: ${premiumLeft(u)}\n\n` : `Status kamu: Free\n\n`;
    text += `*Harga:*\n`;
    for (const [key, val] of Object.entries(config.premiumPrice)) {
      text += `• ${key}: Rp${val.price.toLocaleString('id-ID')} (${val.days >= 9999 ? 'permanen' : val.days + ' hari'})\n`;
    }
    text += `\nKeuntungan: limit ∞, akses fitur premium, cooldown lebih longgar, dll.\nMinat? Chat owner: ketik *.owner*`;
    await sock.sendMessage(jid, { text }, { quoted: m });
  },
};
