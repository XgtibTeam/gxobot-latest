import { listProducts, setStock } from '../../lib/supabase.js';
export default {
  command: ['stok', 'stock'],
  category: 'jualan', help: ['stok', 'stok set <id> <n>'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args, prefix }) {
    try {
      if ((args[0]||'').toLowerCase() === 'set') {
        const id = args[1], qty = parseInt(args[2], 10);
        if (!id || isNaN(qty)) { await sock.sendMessage(jid, { text: `*${prefix}stok set <id> <n>*` }, { quoted: m }); return; }
        await setStock(id, qty);
        await sock.sendMessage(jid, { text: `✅ Stok → ${qty}` }, { quoted: m }); return;
      }
      const products = await listProducts(false);
      let text = `📊 *Stok*\n\n`;
      for (const p of products || []) text += `• ${p.name}: *${p.stock}*${p.stock <= 5 ? ' ⚠️' : ''}\n`;
      await sock.sendMessage(jid, { text }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
