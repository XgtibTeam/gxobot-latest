import { listProducts, upsertProduct, sbUpdate, TABLE_NAMES } from '../../lib/supabase.js';
import { formatMoney } from '../../lib/rpg.js';
import config from '../../config.js';
export default {
  command: ['produk'],
  category: 'jualan', help: ['produk list/tambah/hapus'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args, prefix }) {
    const sub = (args[0] || '').toLowerCase();
    try {
      if (!sub || sub === 'list') {
        const products = await listProducts(false);
        let text = `📦 *Produk*\n\n`;
        for (const p of products || []) text += `• *${p.name}* ${formatMoney(p.price)} stok:${p.stock}\n  ${p.id}\n\n`;
        await sock.sendMessage(jid, { text }, { quoted: m }); return;
      }
      if (sub === 'tambah' || sub === 'add') {
        const raw = args.slice(1).join(' ');
        const [name, price, stock, ...desc] = raw.split('|').map(s => s?.trim());
        if (!name || !price) { await sock.sendMessage(jid, { text: `*${prefix}produk tambah Nama|10000|50|desc*` }, { quoted: m }); return; }
        const row = await upsertProduct({ name, price: Number(price)||0, stock: Number(stock)||0, description: desc.join('|')||'', active: true });
        await sock.sendMessage(jid, { text: `✅ *${row?.name || name}* ditambah.\nID: ${row?.id}` }, { quoted: m }); return;
      }
      if (['hapus','delete','nonaktif'].includes(sub)) {
        const id = args[1];
        if (!id) { await sock.sendMessage(jid, { text: `*${prefix}produk hapus <id>*` }, { quoted: m }); return; }
        const activeCol = config.supabase?.columns?.productActive || 'active';
        const idCol = config.supabase?.columns?.productId || 'id';
        await sbUpdate(TABLE_NAMES.products, `?${idCol}=eq.${id}`, { [activeCol]: false });
        await sock.sendMessage(jid, { text: `Produk dinonaktifkan.` }, { quoted: m }); return;
      }
      await sock.sendMessage(jid, { text: 'list | tambah | hapus' }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
