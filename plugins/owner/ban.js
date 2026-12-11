import { banUser } from '../../lib/ban.js';
import { parseTarget } from '../../lib/util.js';
export default {
  command: ['ban'],
  category: 'owner',
  help: ['ban <nomor/reply> <jam> — ban sementara'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    const target = parseTarget(args[0], m);
    const hours = parseInt(args[1] || args[0], 10) || 24;
    if (!target) { await sock.sendMessage(jid, { text: 'Reply atau nomor + lama jam.' }, { quoted: m }); return; }
    await banUser(target, hours, 'Banned by owner');
    await sock.sendMessage(jid, { text: `User ${target.split('@')[0]} di-ban ${hours} jam.` }, { quoted: m });
  },
};
