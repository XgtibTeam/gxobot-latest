import { getGame, setGame } from '../../lib/database.js';
import { addExp, addMoney } from '../../lib/rpg.js';
import { rand } from '../../lib/util.js';
export default {
  command: ['tebakumur', 'umur'],
  category: 'game', help: ['tebakumur — tebak 1-100'],
  premium: false, limit: true, cooldown: 3,
  async run({ sock, m, jid, sender, args, prefix }) {
    const gameId = `umur:${sender}`;
    let game = await getGame(gameId);
    if (!game || args[0] === 'baru') {
      game = { answer: rand(1, 100), tries: 0, max: 7 };
      await setGame(gameId, game);
      await sock.sendMessage(jid, { text: `🎂 Tebak angka 1–100\n*${prefix}tebakumur <angka>*` }, { quoted: m });
      return;
    }
    const n = parseInt(args[0], 10);
    if (isNaN(n)) return;
    game.tries++;
    if (n === game.answer) {
      await setGame(gameId, null); await addExp(sender, 20); await addMoney(sender, 300);
      await sock.sendMessage(jid, { text: `✅ Benar! ${game.answer} (${game.tries}x)` }, { quoted: m }); return;
    }
    if (game.tries >= game.max) {
      await setGame(gameId, null);
      await sock.sendMessage(jid, { text: `❌ Habis. Jawaban: *${game.answer}*` }, { quoted: m }); return;
    }
    await setGame(gameId, game);
    await sock.sendMessage(jid, { text: `${n < game.answer ? 'Terlalu kecil' : 'Terlalu besar'}! Sisa ${game.max - game.tries}` }, { quoted: m });
  },
};
