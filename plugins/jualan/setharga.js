import { setPrice } from '../../lib/supabase.js';
import { formatMoney } from '../../lib/rpg.js';
export default {
  command: ['setharga', 'setprice'],
  category: 'jualan', help: ['setharga <id> <harga>'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    const id = args[0], price = parseInt(args[1], 10);
    if (!id || isNaN(price)) { await sock.sendMessage(jid, { text: '*.setharga <id> <harga>*' }, { quoted: m }); return; }
    try {
      await setPrice(id, price);
      await sock.sendMessage(jid, { text: `✅ Harga → ${formatMoney(price)}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
