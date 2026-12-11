import { getOrder, updateOrderStatus } from '../../lib/supabase.js';
import { notifyCustomerStatus } from '../../lib/jualan-watch.js';
export default {
  command: ['selesai', 'done'],
  category: 'jualan', help: ['selesai <kode>'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    const id = args[0];
    if (!id) { await sock.sendMessage(jid, { text: '*.selesai <kode>*' }, { quoted: m }); return; }
    try {
      const order = await getOrder(id);
      if (!order) { await sock.sendMessage(jid, { text: 'Tidak ketemu.' }, { quoted: m }); return; }
      await updateOrderStatus(order.id, 'selesai');
      await notifyCustomerStatus(sock, { ...order, status: 'selesai' });
      await sock.sendMessage(jid, { text: `✅ ${order.order_code} → *selesai*` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
