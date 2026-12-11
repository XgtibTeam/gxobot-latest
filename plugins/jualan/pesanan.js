import { listOrders, getOrder } from '../../lib/supabase.js';
import { formatMoney } from '../../lib/rpg.js';
export default {
  command: ['pesanan', 'order', 'orders'],
  category: 'jualan', help: ['pesanan [status]', 'pesanan detail <kode>'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    try {
      if ((args[0]||'').toLowerCase() === 'detail' && args[1]) {
        const o = await getOrder(args[1]);
        if (!o) { await sock.sendMessage(jid, { text: 'Tidak ditemukan.' }, { quoted: m }); return; }
        await sock.sendMessage(jid, { text: `🧾 *${o.order_code}*\n${o.product_name} x${o.qty} = ${formatMoney(o.total)}\n${o.customer_name} (${o.customer_phone})\nStatus: *${o.status}*` }, { quoted: m });
        return;
      }
      const statusFilter = ['baru','proses','selesai','tolak'].includes((args[0]||'').toLowerCase()) ? args[0].toLowerCase() : null;
      const orders = await listOrders(statusFilter, 15);
      if (!orders?.length) { await sock.sendMessage(jid, { text: 'Tidak ada pesanan.' }, { quoted: m }); return; }
      let text = `📋 *Pesanan*\n\n`;
      for (const o of orders) text += `• *${o.order_code}* [${o.status}] ${formatMoney(o.total)}\n`;
      await sock.sendMessage(jid, { text }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
