import { listProducts } from '../../lib/supabase.js';
import { formatMoney } from '../../lib/rpg.js';
export default {
  command: ['katalog', 'catalog'],
  category: 'jualan', help: ['katalog — daftar produk'],
  premium: false, limit: false,
  async run({ sock, m, jid }) {
    try {
      const products = await listProducts(true);
      if (!products?.length) { await sock.sendMessage(jid, { text: 'Katalog kosong.' }, { quoted: m }); return; }
      let text = `🛍️ *Katalog*\n\n`;
      products.forEach((p, i) => {
        text += `${i + 1}. *${p.name}*\n   💰 ${formatMoney(p.price)} | Stok: ${p.stock}\n   ID: \`${String(p.id).slice(0, 8)}...\`\n\n`;
      });
      await sock.sendMessage(jid, { text }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: `Gagal: ${e.message}` }, { quoted: m }); }
  },
};
