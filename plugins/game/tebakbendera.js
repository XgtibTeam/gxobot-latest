import { getGame, setGame } from '../../lib/database.js';
import { addExp, addMoney } from '../../lib/rpg.js';
import { pick } from '../../lib/util.js';
const B = [
  { flag: '🇮🇩', name: 'indonesia' }, { flag: '🇯🇵', name: 'jepang' },
  { flag: '🇰🇷', name: 'korea selatan' }, { flag: '🇺🇸', name: 'amerika serikat' },
  { flag: '🇲🇾', name: 'malaysia' }, { flag: '🇸🇬', name: 'singapura' },
];
export default {
  command: ['tebakbendera', 'tb', 'bendera'],
  category: 'game', help: ['tebakbendera'],
  premium: false, limit: true, cooldown: 3,
  async run({ sock, m, jid, sender, args, prefix }) {
    const gameId = `tb:${jid}:${sender}`;
    let game = await getGame(gameId);
    if (!game || args[0] === 'baru') {
      const soal = pick(B);
      game = { answer: soal.name, flag: soal.flag };
      await setGame(gameId, game);
      await sock.sendMessage(jid, { text: `🏳️ *Tebak Bendera*\n\n${soal.flag}\n\n*${prefix}tebakbendera <nama>*` }, { quoted: m });
      return;
    }
    const jawab = args.join(' ').toLowerCase().trim();
    if (!jawab) return;
    if (jawab === game.answer || game.answer.includes(jawab)) {
      await setGame(gameId, null); await addExp(sender, 20); await addMoney(sender, 300);
      await sock.sendMessage(jid, { text: `✅ *${game.answer}* +20 EXP +Rp300` }, { quoted: m });
    } else {
      await setGame(gameId, null);
      await sock.sendMessage(jid, { text: `❌ Jawaban: *${game.answer}*` }, { quoted: m });
    }
  },
};
