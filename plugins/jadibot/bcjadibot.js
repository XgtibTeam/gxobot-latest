import { broadcastToJadibots, countActive } from '../../lib/jadibot.js';
export default {
  command: ['bcjadibot'],
  category: 'jadibot', help: ['bcjadibot <pesan>'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.bcjadibot maintenance*' }, { quoted: m }); return; }
    const n = countActive();
    if (!n) { await sock.sendMessage(jid, { text: 'Tidak ada jadibot aktif.' }, { quoted: m }); return; }
    const ok = await broadcastToJadibots(`📢 *Broadcast*\n\n${q}`);
    await sock.sendMessage(jid, { text: `Terkirim ${ok}/${n}` }, { quoted: m });
  },
};
