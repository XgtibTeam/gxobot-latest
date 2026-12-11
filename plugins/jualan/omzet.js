import { omzetTotal, rekapHarian } from '../../lib/supabase.js';
import { formatMoney } from '../../lib/rpg.js';
export default {
  command: ['omzet'],
  category: 'jualan', help: ['omzet'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid }) {
    try {
      const total = await omzetTotal();
      const today = new Date().toISOString().slice(0, 10);
      const h = await rekapHarian(today);
      await sock.sendMessage(jid, { text: `💰 *Omzet*\nHari ini: ${formatMoney(h.omzet)}\nSemua: *${formatMoney(total)}*` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
