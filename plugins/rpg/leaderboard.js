import { getLeaderboard } from '../../lib/rpg.js';
export default {
  command: ['leaderboard', 'lb', 'top'],
  category: 'rpg',
  help: ['leaderboard — ranking level'],
  premium: false, limit: false,
  async run({ sock, m, jid }) {
    const list = await getLeaderboard(10);
    if (!list.length) { await sock.sendMessage(jid, { text: 'Belum ada data.' }, { quoted: m }); return; }
    let text = `🏆 *Top 10 Level*\n\n`;
    list.forEach((u, i) => { text += `${i + 1}. ${u.name || u.jid?.split('@')[0] || '?'} — Lv.${u.level || 1}\n`; });
    await sock.sendMessage(jid, { text }, { quoted: m });
  },
};
