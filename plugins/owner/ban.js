import { banUser } from '../../lib/ban.js';
import { parseTarget } from '../../lib/util.js';
export default {
  command: ['ban'],
  category: 'owner',
  help: ['ban <nomor/reply> <jam> — ban sementara'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    // nomor = argumen panjang (>=10 digit); jam = argumen angka pendek (default 24)
    const numArg = args.find((a) => a.replace(/\D/g, '').length >= 10);
    const hourArg = args.find((a) => /^\d{1,4}$/.test(a));
    const target = parseTarget(numArg, m);
    const hours = parseInt(hourArg, 10) || 24;
    if (!target) { await sock.sendMessage(jid, { text: 'Reply atau nomor + lama jam.\nContoh: .ban 628xxx 12' }, { quoted: m }); return; }
    await banUser(target, hours, 'Banned by owner');
    await sock.sendMessage(jid, { text: `User ${target.split('@')[0]} di-ban ${hours} jam.` }, { quoted: m });
  },
};
