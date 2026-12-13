import { getAllUsers } from '../../lib/database.js';
import { formatMoney } from '../../lib/rpg.js';

/**
 * Ranking global: level, uang, exp.
 * .leaderboard / .lb / .rank / .top [level|money|exp|all]
 */
export default {
  command: ['leaderboard', 'lb', 'rank', 'top', 'ranking'],
  category: 'game',
  help: [
    'leaderboard / rank / lb — ranking game',
    'rank level | rank money | rank exp | rank all',
  ],
  premium: false,
  limit: false,
  async run({ sock, m, jid, args, prefix }) {
    const users = Object.values(await getAllUsers());
    if (!users.length) {
      await sock.sendMessage(jid, { text: 'Belum ada data pemain.' }, { quoted: m });
      return;
    }

    const mode = (args[0] || 'all').toLowerCase();
    const p = prefix || '.';

    const top = (key, n = 10) =>
      [...users]
        .sort((a, b) => {
          if (key === 'level') {
            return (b.level || 1) - (a.level || 1) || (b.exp || 0) - (a.exp || 0);
          }
          if (key === 'money') return (b.money || 0) - (a.money || 0);
          if (key === 'exp') return (b.exp || 0) - (a.exp || 0);
          // overall: weighted score
          const score = (u) =>
            (u.level || 1) * 1000 + (u.exp || 0) + Math.floor((u.money || 0) / 100);
          return score(b) - score(a);
        })
        .slice(0, n);

    const nameOf = (u) => u.name || String(u.jid || '').split('@')[0] || '?';

    const render = (title, list, fmt) => {
      let t = `🏆 *${title}*\n\n`;
      list.forEach((u, i) => {
        const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
        t += `${medal} ${nameOf(u)} — ${fmt(u)}\n`;
      });
      return t + '\n';
    };

    let text = '';

    if (mode === 'level' || mode === 'lv' || mode === 'lvl') {
      text = render(
        'Top Level',
        top('level'),
        (u) => `Lv.${u.level || 1} (${u.exp || 0} EXP)`
      );
    } else if (mode === 'money' || mode === 'uang' || mode === 'rich') {
      text = render('Top Uang', top('money'), (u) => formatMoney(u.money));
    } else if (mode === 'exp' || mode === 'xp') {
      text = render('Top EXP', top('exp'), (u) => `${u.exp || 0} EXP (Lv.${u.level || 1})`);
    } else if (mode === 'overall' || mode === 'score') {
      text = render(
        'Top Overall',
        top('overall'),
        (u) => `Lv.${u.level || 1} | ${formatMoney(u.money)} | ${u.exp || 0} XP`
      );
    } else {
      // all — ringkas 5 besar tiap kategori
      text += render(
        'Top Level',
        top('level', 5),
        (u) => `Lv.${u.level || 1}`
      );
      text += render(
        'Top Uang',
        top('money', 5),
        (u) => formatMoney(u.money)
      );
      text += render(
        'Top EXP',
        top('exp', 5),
        (u) => `${u.exp || 0} XP`
      );
      text += render(
        'Top Overall',
        top('overall', 5),
        (u) => `Lv.${u.level || 1} · ${formatMoney(u.money)}`
      );
      text += `_Filter: ${p}rank level | money | exp | overall_`;
    }

    await sock.sendMessage(jid, { text: text.trim() }, { quoted: m });
  },
};
