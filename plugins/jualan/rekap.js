import { rekapHarian } from '../../lib/supabase.js';
import { formatMoney } from '../../lib/rpg.js';
export default {
  command: ['rekap', 'rekapharian'],
  category: 'jualan', help: ['rekap [YYYY-MM-DD]'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    const date = args[0] || new Date().toISOString().slice(0, 10);
    try {
      const { selesai, omzet, total } = await rekapHarian(date);
      await sock.sendMessage(jid, { text: `📅 *Rekap ${date}*\nTotal: ${total}\nSelesai: ${selesai.length}\nOmzet: *${formatMoney(omzet)}*` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
