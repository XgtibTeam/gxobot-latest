import { getGame, setGame } from '../../lib/database.js';
import { addExp, addMoney } from '../../lib/rpg.js';
import { pick } from '../../lib/util.js';
const KATA = [
  { word: 'komputer', hint: 'Alat olah data' },
  { word: 'indonesia', hint: 'Nama negara kita' },
  { word: 'whatsapp', hint: 'Aplikasi chat populer' },
  { word: 'gajah', hint: 'Hewan darat terbesar' },
];
export default {
  command: ['tebakkata', 'tk'],
  category: 'game', help: ['tebakkata'],
  premium: false, limit: true, cooldown: 3,
  async run({ sock, m, jid, sender, args, prefix }) {
    const gameId = `tk:${jid}:${sender}`;
    let game = await getGame(gameId);
    if (!game || args[0] === 'baru') {
      const soal = pick(KATA);
      game = { word: soal.word, hint: soal.hint, wrong: 0, maxWrong: 5 };
      await setGame(gameId, game);
      await sock.sendMessage(jid, { text: `🔤 *Tebak Kata*\nHint: ${soal.hint}\n\n${'_ '.repeat(soal.word.length)}\n*${prefix}tebakkata <jawab>*` }, { quoted: m });
      return;
    }
    const guess = args.join(' ').toLowerCase().trim();
    if (!guess) return;
    if (guess === game.word) {
      await setGame(gameId, null); await addExp(sender, 25); await addMoney(sender, 400);
      await sock.sendMessage(jid, { text: `🎉 Benar! *${game.word}* +25 EXP +Rp400` }, { quoted: m });
    } else {
      game.wrong++;
      if (game.wrong >= game.maxWrong) {
        await setGame(gameId, null);
        await sock.sendMessage(jid, { text: `❌ Habis. Jawaban: *${game.word}*` }, { quoted: m });
      } else {
        await setGame(gameId, game);
        await sock.sendMessage(jid, { text: `Salah! Sisa nyawa: ${game.maxWrong - game.wrong}` }, { quoted: m });
      }
    }
  },
};
