import { getGame, setGame } from '../../lib/database.js';
import { addExp, addMoney } from '../../lib/rpg.js';
const EMPTY = '⬜', X = '❌', O = '⭕';
function boardStr(b) { return `${b[0]}${b[1]}${b[2]}\n${b[3]}${b[4]}${b[5]}\n${b[6]}${b[7]}${b[8]}`; }
function checkWin(b, p) {
  return [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]].some(([a,c,d]) => b[a]===p&&b[c]===p&&b[d]===p);
}
export default {
  command: ['tictactoe', 'ttt', 'xo'],
  category: 'game', help: ['tictactoe @user', 'ttt <1-9>'],
  premium: false, limit: true, group: true, cooldown: 3,
  async run({ sock, m, jid, sender, args, prefix }) {
    const gameId = `ttt:${jid}`;
    let game = await getGame(gameId);
    if (game && game.status === 'playing' && /^\d+$/.test(args[0] || '')) {
      if (sender !== game.turn) { await sock.sendMessage(jid, { text: 'Bukan giliranmu!' }, { quoted: m }); return; }
      const pos = parseInt(args[0], 10) - 1;
      if (pos < 0 || pos > 8 || game.board[pos] !== EMPTY) { await sock.sendMessage(jid, { text: 'Posisi invalid (1-9).' }, { quoted: m }); return; }
      const mark = sender === game.p1 ? X : O;
      game.board[pos] = mark;
      if (checkWin(game.board, mark)) {
        await setGame(gameId, null); await addExp(sender, 30); await addMoney(sender, 500);
        await sock.sendMessage(jid, { text: `${boardStr(game.board)}\n\n🎉 @${sender.split('@')[0]} menang!`, mentions: [sender] }, { quoted: m }); return;
      }
      if (game.board.every(c => c !== EMPTY)) { await setGame(gameId, null); await sock.sendMessage(jid, { text: `${boardStr(game.board)}\n\nSeri!` }, { quoted: m }); return; }
      game.turn = sender === game.p1 ? game.p2 : game.p1;
      await setGame(gameId, game);
      await sock.sendMessage(jid, { text: `${boardStr(game.board)}\n\nGiliran @${game.turn.split('@')[0]}`, mentions: [game.turn] }, { quoted: m }); return;
    }
    const mention = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (!mention) { await sock.sendMessage(jid, { text: `Ajak: *${prefix}tictactoe @user*` }, { quoted: m }); return; }
    if (mention === sender) { await sock.sendMessage(jid, { text: 'Tidak bisa challenge diri sendiri.' }, { quoted: m }); return; }
    if (game) { await sock.sendMessage(jid, { text: 'Masih ada game aktif.' }, { quoted: m }); return; }
    game = { status: 'playing', p1: sender, p2: mention, turn: sender, board: Array(9).fill(EMPTY) };
    await setGame(gameId, game);
    await sock.sendMessage(jid, { text: `🎮 XO\n@${sender.split('@')[0]} vs @${mention.split('@')[0]}\n\n${boardStr(game.board)}\n*${prefix}ttt <1-9>*`, mentions: [sender, mention] }, { quoted: m });
  },
};
