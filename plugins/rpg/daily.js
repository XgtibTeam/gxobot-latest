import config from '../../config.js';
import { getUser, saveUser } from '../../lib/database.js';
import { addExp, addMoney, formatMoney } from '../../lib/rpg.js';
import { isPremium } from '../../lib/limit.js';
export default {
  command: ['daily', 'claim'],
  category: 'rpg',
  help: ['daily — klaim hadiah harian'],
  premium: false, limit: false, cooldown: 5,
  async run({ sock, m, jid, sender, user }) {
    const u = user || (await getUser(sender));
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    if (now - (u.lastDaily || 0) < dayMs) {
      const sisa = Math.ceil((dayMs - (now - u.lastDaily)) / 3600000);
      await sock.sendMessage(jid, { text: `Daily sudah diambil. Coba lagi ~${sisa} jam.` }, { quoted: m });
      return;
    }
    const reward = config.rpg?.dailyReward || { money: 5000, exp: 100 };
    let money = reward.money, exp = reward.exp;
    if (isPremium(u)) { money *= 2; exp *= 2; }
    await addMoney(sender, money);
    const { leveled, newLevel } = await addExp(sender, exp);
    await saveUser(sender, { lastDaily: now });
    let text = `🎁 *Daily Claim!*\n\n+${formatMoney(money)}\n+${exp} EXP`;
    if (leveled) text += `\n🎉 Level up! Level ${newLevel}`;
    if (isPremium(u)) text += `\n_(Bonus 2x Premium)_`;
    await sock.sendMessage(jid, { text }, { quoted: m });
  },
};
