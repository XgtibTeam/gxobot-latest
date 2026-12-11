import { getGame, setGame } from '../../lib/database.js';
import { addExp, addMoney } from '../../lib/rpg.js';
import { pick } from '../../lib/util.js';
const SOAL = [
  { q: 'Sebutkan sesuatu di kamar mandi', a: ['sabun', 'sikat gigi', 'handuk', 'shampoo', 'ember', 'gayung'] },
  { q: 'Sebutkan aplikasi media sosial', a: ['whatsapp', 'instagram', 'tiktok', 'facebook', 'twitter', 'telegram'] },
];
export default {
  command: ['family100', 'f100', 'fam', 'jawab'],
  category: 'game', help: ['family100', 'jawab <teks>'],
  premium: false, limit: true, group: true, cooldown: 5,
  async run({ sock, m, jid, sender, args, command, prefix, text }) {
    const gameId = `f100:${jid}`;
    let game = await getGame(gameId);
    if (['family100', 'f100', 'fam'].includes(command) && !args[0]) {
      if (game) { await sock.sendMessage(jid, { text: 'Masih ada game aktif.' }, { quoted: m }); return; }
      const soal = pick(SOAL);
      game = { question: soal.q, answers: soal.a.map(x => x.toLowerCase()), found: [] };
      await setGame(gameId, game);
      await sock.sendMessage(jid, { text: `👪 *Family 100*\n\n${soal.q}\nAda *${soal.a.length}* jawaban.\n*${prefix}jawab <teks>*` }, { quoted: m });
      return;
    }
    if (!game) return;
    const jawab = (text || args.join(' ')).toLowerCase().replace(/^jawab\s+/i, '').trim();
    if (!jawab) return;
    const idx = game.answers.findIndex(a => a === jawab || a.includes(jawab));
    if (idx === -1 || game.found.includes(game.answers[idx])) {
      await sock.sendMessage(jid, { text: '❌ Bukan / sudah tertebak.' }, { quoted: m }); return;
    }
    game.found.push(game.answers[idx]);
    await addExp(sender, 10); await addMoney(sender, 150); await setGame(gameId, game);
    let out = `✅ *${game.answers[idx]}* +10 EXP\nSisa: ${game.answers.length - game.found.length}`;
    if (game.found.length >= game.answers.length) { await setGame(gameId, null); out += '\n\n🏁 Selesai!'; }
    await sock.sendMessage(jid, { text: out }, { quoted: m });
  },
};
