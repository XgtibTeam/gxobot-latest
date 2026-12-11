import { getGame, setGame, getUser } from '../../lib/database.js';
import { addMoney, formatMoney } from '../../lib/rpg.js';
import { rand } from '../../lib/util.js';
function draw() { return [1,2,3,4,5,6,7,8,9,10,10,10,10][rand(0, 12)]; }
function score(hand) { let s = hand.reduce((a,b)=>a+b,0); if (hand.includes(1) && s+10<=21) s+=10; return s; }
export default {
  command: ['blackjack', 'bj'],
  category: 'game', help: ['blackjack [bet]', 'bj hit/stand'],
  premium: false, limit: true, cooldown: 3,
  async run({ sock, m, jid, sender, args, prefix, user }) {
    const gameId = `bj:${sender}`;
    let game = await getGame(gameId);
    const cmd = (args[0] || '').toLowerCase();
    if (game && (cmd === 'hit' || cmd === 'stand')) {
      if (cmd === 'hit') {
        game.player.push(draw());
        const ps = score(game.player);
        if (ps > 21) { await setGame(gameId, null); await sock.sendMessage(jid, { text: `💥 BUST ${ps}! -${formatMoney(game.bet)}` }, { quoted: m }); return; }
        await setGame(gameId, game);
        await sock.sendMessage(jid, { text: `Kartu: ${game.player.join(', ')} (${ps})\n*${prefix}bj hit/stand*` }, { quoted: m }); return;
      }
      while (score(game.dealer) < 17) game.dealer.push(draw());
      const ps = score(game.player), ds = score(game.dealer);
      let result;
      if (ds > 21 || ps > ds) { await addMoney(sender, game.bet * 2); result = `Menang +${formatMoney(game.bet)}`; }
      else if (ps === ds) { await addMoney(sender, game.bet); result = 'Seri'; }
      else result = `Kalah -${formatMoney(game.bet)}`;
      await setGame(gameId, null);
      await sock.sendMessage(jid, { text: `🃏 Kamu ${ps} | Dealer ${ds}\n${result}` }, { quoted: m }); return;
    }
    const u = user || (await getUser(sender));
    let bet = parseInt(args[0], 10) || 200;
    if (bet < 100) bet = 100;
    if ((u.money || 0) < bet) { await sock.sendMessage(jid, { text: 'Uang kurang' }, { quoted: m }); return; }
    if (game) { await sock.sendMessage(jid, { text: 'Selesaikan game dulu (hit/stand)' }, { quoted: m }); return; }
    await addMoney(sender, -bet);
    game = { bet, player: [draw(), draw()], dealer: [draw()] };
    await setGame(gameId, game);
    await sock.sendMessage(jid, { text: `🃏 BJ ${formatMoney(bet)}\nKartu: ${game.player.join(', ')} (${score(game.player)})\n*${prefix}bj hit/stand*` }, { quoted: m });
  },
};
