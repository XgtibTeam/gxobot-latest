import { getOrder, updateOrderStatus } from '../../lib/supabase.js';
import { notifyCustomerStatus } from '../../lib/jualan-watch.js';
export default {
  command: ['proses'],
  category: 'jualan', help: ['proses <kode>'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    const id = args[0];
    if (!id) { await sock.sendMessage(jid, { text: '*.proses <kode>*' }, { quoted: m }); return; }
    try {
      const order = await getOrder(id);
      if (!order) { await sock.sendMessage(jid, { text: 'Tidak ketemu.' }, { quoted: m }); return; }
      await updateOrderStatus(order.id, 'proses');
      await notifyCustomerStatus(sock, { ...order, status: 'proses' });
      await sock.sendMessage(jid, { text: `✅ ${order.order_code} → *proses*` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
