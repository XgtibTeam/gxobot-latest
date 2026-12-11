import { getGame, setGame } from '../../lib/database.js';
import { shuffle } from '../../lib/util.js';
const ROLES = { werewolf: '🐺 Werewolf', seer: '🔮 Seer', guard: '🛡️ Guard', villager: '👨‍🌾 Villager' };
export default {
  command: ['werewolf', 'ww'],
  category: 'game',
  help: ['werewolf create/join/start/kill/vote/day/end'],
  premium: false, limit: true, group: true, cooldown: 2,
  async run({ sock, m, jid, sender, args, prefix }) {
    const gameId = `ww:${jid}`;
    let game = await getGame(gameId);
    const sub = (args[0] || '').toLowerCase();
    if (sub === 'create' || sub === 'buat') {
      if (game) { await sock.sendMessage(jid, { text: 'Sudah ada room.' }, { quoted: m }); return; }
      game = { status: 'lobby', host: sender, players: [sender], roles: {}, phase: null, votes: {}, dead: [] };
      await setGame(gameId, game);
      await sock.sendMessage(jid, { text: `🐺 Room dibuat!\n*${prefix}werewolf join*\nHost: *${prefix}werewolf start* (min 4)` }, { quoted: m });
      return;
    }
    if (sub === 'join') {
      if (!game || game.status !== 'lobby') { await sock.sendMessage(jid, { text: 'Tidak ada lobby.' }, { quoted: m }); return; }
      if (game.players.includes(sender)) { await sock.sendMessage(jid, { text: 'Sudah join.' }, { quoted: m }); return; }
      game.players.push(sender); await setGame(gameId, game);
      await sock.sendMessage(jid, { text: `✅ Join! Total: ${game.players.length}`, mentions: [sender] }, { quoted: m });
      return;
    }
    if (sub === 'start' && game?.status === 'lobby') {
      if (game.host !== sender) { await sock.sendMessage(jid, { text: 'Hanya host.' }, { quoted: m }); return; }
      if (game.players.length < 4) { await sock.sendMessage(jid, { text: 'Min 4 pemain.' }, { quoted: m }); return; }
      const roleList = ['werewolf', 'seer', 'guard'];
      while (roleList.length < game.players.length) roleList.push('villager');
      const shuffled = shuffle(roleList);
      game.roles = {}; game.players.forEach((p, i) => { game.roles[p] = shuffled[i]; });
      game.status = 'playing'; game.phase = 'night'; game.votes = {}; game.dead = [];
      await setGame(gameId, game);
      for (const p of game.players) {
        await sock.sendMessage(p, { text: `Role kamu: *${ROLES[game.roles[p]]}*` }).catch(() => {});
      }
      await sock.sendMessage(jid, { text: `🌙 Malam\nWW: *${prefix}ww kill @user*\nSeer: *${prefix}ww see @user*\nGuard: *${prefix}ww guard @user*\nHost: *${prefix}ww day*` }, { quoted: m });
      return;
    }
    if (!game || game.status !== 'playing') {
      await sock.sendMessage(jid, { text: 'create | join | start | kill/see/guard/vote | day | end' }, { quoted: m });
      return;
    }
    const mention = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const role = game.roles[sender];
    if (sub === 'kill' && game.phase === 'night' && role === 'werewolf' && mention) {
      game.killTarget = mention; await setGame(gameId, game);
      await sock.sendMessage(jid, { text: 'Target dicatat.' }, { quoted: m }); return;
    }
    if (sub === 'see' && game.phase === 'night' && role === 'seer' && mention) {
      await sock.sendMessage(sender, { text: `@${mention.split('@')[0]} = *${ROLES[game.roles[mention]]}*`, mentions: [mention] }).catch(() => {});
      await sock.sendMessage(jid, { text: 'Seer sudah melihat (PM).' }, { quoted: m }); return;
    }
    if (sub === 'guard' && game.phase === 'night' && role === 'guard' && mention) {
      game.protected = mention; await setGame(gameId, game);
      await sock.sendMessage(jid, { text: 'Guard melindungi seseorang.' }, { quoted: m }); return;
    }
    if (sub === 'day' && game.host === sender) {
      let killed = game.killTarget;
      if (killed && killed === game.protected) killed = null;
      if (killed) game.dead.push(killed);
      game.phase = 'day'; game.votes = {}; game.killTarget = null; game.protected = null;
      await setGame(gameId, game);
      await sock.sendMessage(jid, { text: killed ? `☀️ Mati: @${killed.split('@')[0]}\nVote: *${prefix}ww vote @user*\nHost: *${prefix}ww endvote*` : `☀️ Tidak ada yang mati.\nVote: *${prefix}ww vote @user*`, mentions: killed ? [killed] : [] }, { quoted: m });
      return;
    }
    if (sub === 'vote' && game.phase === 'day' && mention && !game.dead.includes(sender)) {
      game.votes[sender] = mention; await setGame(gameId, game);
      await sock.sendMessage(jid, { text: 'Vote diterima.' }, { quoted: m }); return;
    }
    if (sub === 'endvote' && game.host === sender && game.phase === 'day') {
      const count = {};
      for (const t of Object.values(game.votes)) count[t] = (count[t] || 0) + 1;
      let max = 0, target = null;
      for (const [t, c] of Object.entries(count)) if (c > max) { max = c; target = t; }
      if (target) {
        game.dead.push(target);
        await sock.sendMessage(jid, { text: `⚖️ @${target.split('@')[0]} digantung! ${ROLES[game.roles[target]]}`, mentions: [target] }, { quoted: m });
      }
      game.phase = 'night'; game.votes = {}; await setGame(gameId, game);
      const alive = game.players.filter(p => !game.dead.includes(p));
      const ww = alive.filter(p => game.roles[p] === 'werewolf');
      if (ww.length === 0) { await setGame(gameId, null); await sock.sendMessage(jid, { text: '🎉 Villager menang!' }, { quoted: m }); return; }
      if (ww.length >= alive.length - ww.length) { await setGame(gameId, null); await sock.sendMessage(jid, { text: '🐺 Werewolf menang!' }, { quoted: m }); return; }
      await sock.sendMessage(jid, { text: '🌙 Malam lagi...' }, { quoted: m }); return;
    }
    if ((sub === 'end' || sub === 'stop') && game.host === sender) {
      await setGame(gameId, null);
      await sock.sendMessage(jid, { text: 'Game dihentikan.' }, { quoted: m });
    }
  },
};
