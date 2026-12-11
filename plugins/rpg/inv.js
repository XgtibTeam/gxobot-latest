import { getUser } from '../../lib/database.js';
import { SHOP_ITEMS } from '../../lib/rpg.js';
export default {
  command: ['inv', 'inventory', 'inventori'],
  category: 'rpg',
  help: ['inv — lihat inventory'],
  premium: false, limit: false,
  async run({ sock, m, jid, sender, user }) {
    const u = user || (await getUser(sender));
    const inv = u.inventory || {};
    const keys = Object.keys(inv);
    if (!keys.length) { await sock.sendMessage(jid, { text: 'Inventory kosong. Belanja di *.shop*' }, { quoted: m }); return; }
    let text = `🎒 *Inventory*\n\n`;
    for (const k of keys) text += `• ${SHOP_ITEMS[k]?.name || k}: ${inv[k]}\n`;
    await sock.sendMessage(jid, { text }, { quoted: m });
  },
};
