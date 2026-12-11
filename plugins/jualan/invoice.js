import { getOrder } from '../../lib/supabase.js';
import { formatMoney } from '../../lib/rpg.js';
import config from '../../config.js';
export default {
  command: ['invoice', 'faktur'],
  category: 'jualan', help: ['invoice <kode>'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    if (!args[0]) { await sock.sendMessage(jid, { text: '*.invoice <kode>*' }, { quoted: m }); return; }
    try {
      const o = await getOrder(args[0]);
      if (!o) { await sock.sendMessage(jid, { text: 'Tidak ditemukan.' }, { quoted: m }); return; }
      const text = `🧾 *INVOICE ${config.botName}*\nNo: ${o.order_code}\n${o.product_name} x${o.qty}\nTotal: *${formatMoney(o.total)}*\nStatus: ${o.status}`;
      await sock.sendMessage(jid, { text }, { quoted: m });
      if (o.customer_phone) {
        await sock.sendMessage(o.customer_phone.replace(/\D/g,'') + '@s.whatsapp.net', { text }).catch(() => {});
      }
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
