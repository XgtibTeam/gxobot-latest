import { listCustomers } from '../../lib/supabase.js';
import { sleep } from '../../lib/util.js';
import config from '../../config.js';
export default {
  command: ['bcpromo', 'broadcastpromo'],
  category: 'jualan', help: ['bcpromo <pesan>'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.bcpromo Diskon 20%!*' }, { quoted: m }); return; }
    try {
      const customers = await listCustomers(200);
      if (!customers?.length) { await sock.sendMessage(jid, { text: 'Tidak ada pelanggan.' }, { quoted: m }); return; }
      await sock.sendMessage(jid, { text: `Kirim ke ${customers.length}...` }, { quoted: m });
      let ok = 0, fail = 0;
      for (const c of customers) {
        try {
          await sock.sendMessage((c.phone||'').replace(/\D/g,'')+'@s.whatsapp.net', { text: `📢 *Promo ${config.botName}*\n\n${q}` });
          ok++;
        } catch { fail++; }
        await sleep(1200);
      }
      await sock.sendMessage(jid, { text: `Selesai. OK:${ok} Gagal:${fail}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
