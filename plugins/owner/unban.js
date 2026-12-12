import { unbanUser } from '../../lib/ban.js';
import { parseTarget } from '../../lib/util.js';
export default {
  command: ['unban'],
  category: 'owner',
  help: ['unban <nomor/reply> — buka ban'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    const target = parseTarget(args[0], m);
    if (!target) { await sock.sendMessage(jid, { text: 'Reply atau nomor.' }, { quoted: m }); return; }
    await unbanUser(target);
    await sock.sendMessage(jid, { text: `Ban ${target.split('@')[0]} dibuka.` }, { quoted: m });
  },
};
