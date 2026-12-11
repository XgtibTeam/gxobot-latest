import { addPremium } from '../../lib/premium.js';
import { parseTarget } from '../../lib/util.js';
export default {
  command: ['addprem', 'addpremium'],
  category: 'owner',
  help: ['addprem <nomor/reply> <hari> — tambah premium'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    const target = parseTarget(args[0], m) || (args[0] ? args[0].replace(/\D/g, '') + '@s.whatsapp.net' : null);
    const days = parseInt(args[1] || args[0], 10);
    if (!target || isNaN(days)) {
      await sock.sendMessage(jid, { text: `Contoh:\n.addprem 628xxx 30\natau reply pesan + .addprem 30` }, { quoted: m });
      return;
    }
    await addPremium(target, days);
    await sock.sendMessage(jid, { text: `Berhasil premium ${target.split('@')[0]} (${days >= 9999 ? 'permanen' : days + ' hari'})` }, { quoted: m });
  },
};
