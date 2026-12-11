import { getGame, setGame } from '../../lib/database.js';
import { addExp, addMoney } from '../../lib/rpg.js';
import { rand } from '../../lib/util.js';
function genSoal() {
  const ops = ['+', '-', '*']; const op = ops[rand(0, 2)];
  let a, b, ans;
  if (op === '+') { a = rand(10, 50); b = rand(10, 50); ans = a + b; }
  else if (op === '-') { a = rand(20, 80); b = rand(1, a); ans = a - b; }
  else { a = rand(2, 12); b = rand(2, 12); ans = a * b; }
  return { q: `${a} ${op} ${b} = ?`, ans };
}
export default {
  command: ['kuis', 'math', 'matematika'],
  category: 'game', help: ['kuis — soal matematika'],
  premium: false, limit: true, cooldown: 2,
  async run({ sock, m, jid, sender, args, prefix }) {
    const gameId = `math:${jid}:${sender}`;
    let game = await getGame(gameId);
    if (!game || args[0] === 'baru') {
      const soal = genSoal();
      game = { answer: soal.ans, q: soal.q };
      await setGame(gameId, game);
      await sock.sendMessage(jid, { text: `🧮 *Kuis*\n\n${soal.q}\n*${prefix}kuis <angka>*` }, { quoted: m });
      return;
    }
    const jawab = parseInt(args[0], 10);
    if (isNaN(jawab)) return;
    if (jawab === game.answer) {
      await setGame(gameId, null); await addExp(sender, 15); await addMoney(sender, 250);
      await sock.sendMessage(jid, { text: `✅ Benar! +15 EXP +Rp250` }, { quoted: m });
    } else {
      await setGame(gameId, null);
      await sock.sendMessage(jid, { text: `❌ Jawaban: *${game.answer}*` }, { quoted: m });
    }
  },
};
