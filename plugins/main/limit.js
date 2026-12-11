import { ensureLimit, isPremium } from '../../lib/limit.js';
import config from '../../config.js';
export default {
  command: ['limit', 'ceklimit'],
  category: 'main',
  help: ['limit — cek sisa limit harian'],
  premium: false, limit: false, owner: false,
  async run({ sock, m, jid, sender }) {
    const user = await ensureLimit(sender);
    const prem = isPremium(user);
    await sock.sendMessage(jid, {
      text: `*Limit Kamu*\n\nStatus: ${prem ? 'Premium ∞' : 'Free'}\nSisa limit: ${prem ? 'Tidak terbatas' : user.limit + ' / ' + config.limit.free}\n\nLimit reset setiap hari.`,
    }, { quoted: m });
  },
};
