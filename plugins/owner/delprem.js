import { removePremium } from '../../lib/premium.js';
import { parseTarget } from '../../lib/util.js';
export default {
  command: ['delprem', 'removepremium'],
  category: 'owner',
  help: ['delprem <nomor/reply> — cabut premium'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    const target = parseTarget(args[0], m) || (args[0] ? args[0].replace(/\D/g, '') + '@s.whatsapp.net' : null);
    if (!target) { await sock.sendMessage(jid, { text: 'Reply pesan atau kasih nomor.' }, { quoted: m }); return; }
    await removePremium(target);
    await sock.sendMessage(jid, { text: `Premium ${target.split('@')[0]} dicabut.` }, { quoted: m });
  },
};
