import { createOrder, upsertCustomer, listProducts } from '../../lib/supabase.js';
import { notifyOwnerNewOrder } from '../../lib/jualan-watch.js';
import { formatMoney } from '../../lib/rpg.js';
export default {
  command: ['buatorder', 'createorder'],
  category: 'jualan', help: ['buatorder phone|nama|produk|qty'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, q, prefix }) {
    if (!q || !q.includes('|')) { await sock.sendMessage(jid, { text: `*${prefix}buatorder 628xxx|Budi|Kaos|1*` }, { quoted: m }); return; }
    try {
      const [phone, name, productName, qtyStr] = q.split('|').map(s => s.trim());
      const qty = parseInt(qtyStr || '1', 10) || 1;
      const products = await listProducts(true);
      const product = (products || []).find(p => p.name.toLowerCase().includes(productName.toLowerCase()));
      if (!product) { await sock.sendMessage(jid, { text: 'Produk tidak ketemu.' }, { quoted: m }); return; }
      await upsertCustomer(phone.replace(/\D/g, ''), name);
      const order = await createOrder({
        customer_phone: phone.replace(/\D/g, ''),
        customer_name: name,
        product_id: product.id,
        product_name: product.name,
        qty,
        total: product.price * qty,
        status: 'baru',
      });
      await notifyOwnerNewOrder(sock, order);
      await sock.sendMessage(jid, { text: `✅ *${order.order_code}* ${formatMoney(order.total)}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
