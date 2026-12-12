import { addPremium } from '../../lib/premium.js';
import { parseTarget } from '../../lib/util.js';
export default {
  command: ['addprem', 'addpremium'],
  category: 'owner',
  help: ['addprem <nomor/reply> <hari> — tambah premium'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    // nomor = argumen panjang (>=10 digit); hari = argumen angka pendek
    const numArg = args.find((a) => a.replace(/\D/g, '').length >= 10);
    const dayArg = args.find((a) => /^\d{1,4}$/.test(a));
    const target = parseTarget(numArg, m);
    const days = parseInt(dayArg, 10);
    if (!target || isNaN(days) || days < 1) {
      await sock.sendMessage(jid, { text: `Contoh:\n.addprem 628xxx 30\natau reply pesan + .addprem 30` }, { quoted: m });
      return;
    }
    await addPremium(target, days);
    await sock.sendMessage(jid, { text: `Berhasil premium ${target.split('@')[0]} (${days >= 9999 ? 'permanen' : days + ' hari'})` }, { quoted: m });
  },
};
