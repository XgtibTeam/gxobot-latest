import { getUser } from '../../lib/database.js';
import { SHOP_ITEMS, addMoney, addItem, formatMoney } from '../../lib/rpg.js';
export default {
  command: ['shop', 'toko'],
  category: 'rpg',
  help: ['shop — toko', 'shop buy <item> [jumlah]'],
  premium: false, limit: false,
  async run({ sock, m, jid, sender, args, user }) {
    const u = user || (await getUser(sender));
    if (['buy', 'beli'].includes((args[0] || '').toLowerCase())) {
      const itemKey = (args[1] || '').toLowerCase();
      const qty = Math.max(1, parseInt(args[2] || '1', 10));
      const item = SHOP_ITEMS[itemKey];
      if (!item) { await sock.sendMessage(jid, { text: 'Item tidak ada. Ketik *.shop*' }, { quoted: m }); return; }
      const total = item.price * qty;
      if ((u.money || 0) < total) { await sock.sendMessage(jid, { text: `Uang kurang. Butuh ${formatMoney(total)}` }, { quoted: m }); return; }
      await addMoney(sender, -total);
      await addItem(sender, itemKey, qty);
      await sock.sendMessage(jid, { text: `✅ Beli *${item.name}* x${qty}\n-${formatMoney(total)}` }, { quoted: m });
      return;
    }
    let text = `🛒 *Toko Vorie*\nUang: ${formatMoney(u.money)}\n\n`;
    for (const [key, item] of Object.entries(SHOP_ITEMS)) {
      text += `*${item.name}* (\`${key}\`)\n  ${formatMoney(item.price)} — ${item.desc}\n\n`;
    }
    text += `Beli: *.shop buy <kode> [jumlah]*`;
    await sock.sendMessage(jid, { text }, { quoted: m });
  },
};
