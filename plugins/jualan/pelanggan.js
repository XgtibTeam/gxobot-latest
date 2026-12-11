import { listCustomers, upsertCustomer } from '../../lib/supabase.js';
export default {
  command: ['pelanggan', 'customers'],
  category: 'jualan', help: ['pelanggan', 'pelanggan add phone|nama'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args, prefix }) {
    try {
      if (['add','tambah'].includes((args[0]||'').toLowerCase())) {
        const [phone, name] = args.slice(1).join(' ').split('|').map(s => s?.trim());
        if (!phone) { await sock.sendMessage(jid, { text: `*${prefix}pelanggan add 628xxx|Nama*` }, { quoted: m }); return; }
        await upsertCustomer(phone.replace(/\D/g, ''), name || '');
        await sock.sendMessage(jid, { text: '✅ Disimpan.' }, { quoted: m }); return;
      }
      const list = await listCustomers(30);
      let text = `👥 *Pelanggan*\n\n`;
      for (const c of list || []) text += `• ${c.name || '-'} — ${c.phone}\n`;
      await sock.sendMessage(jid, { text }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
