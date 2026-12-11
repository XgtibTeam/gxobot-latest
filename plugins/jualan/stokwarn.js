import { listProducts } from '../../lib/supabase.js';
export default {
  command: ['stokwarn', 'cekstok'],
  category: 'jualan', help: ['stokwarn'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid }) {
    try {
      const low = (await listProducts(false) || []).filter(p => Number(p.stock) <= 5);
      if (!low.length) { await sock.sendMessage(jid, { text: '✅ Stok aman.' }, { quoted: m }); return; }
      let text = `⚠️ *Stok Menipis*\n\n`;
      for (const p of low) text += `• ${p.name}: *${p.stock}*\n`;
      await sock.sendMessage(jid, { text }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
