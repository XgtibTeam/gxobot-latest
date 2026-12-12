import { removePremium } from '../../lib/premium.js';
import { parseTarget } from '../../lib/util.js';
export default {
  command: ['delprem', 'removepremium'],
  category: 'owner',
  help: ['delprem <nomor/reply> — cabut premium'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    const target = parseTarget(args[0], m);
    if (!target) { await sock.sendMessage(jid, { text: 'Reply pesan atau kasih nomor.' }, { quoted: m }); return; }
    await removePremium(target);
    await sock.sendMessage(jid, { text: `Premium ${target.split('@')[0]} dicabut.` }, { quoted: m });
  },
};
