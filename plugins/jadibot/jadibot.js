import { startJadibot, countActive } from '../../lib/jadibot.js';
import config from '../../config.js';
import { isPremium } from '../../lib/limit.js';
import { getUser } from '../../lib/database.js';
export default {
  command: ['jadibot', 'jadi'],
  category: 'jadibot',
  help: ['jadibot pair/qr <nomor>'],
  premium: true, limit: false, cooldown: 10,
  async run({ sock, m, jid, sender, args, prefix, user, isOwner }) {
    const u = user || (await getUser(sender));
    if (!isPremium(u) && !isOwner) {
      await sock.sendMessage(jid, { text: 'Jadibot khusus Premium. *.premium*' }, { quoted: m }); return;
    }
    const sub = (args[0] || '').toLowerCase();
    let phone = (args[1] || args[0] || '').replace(/\D/g, '');
    let mode = 'pair';
    if (sub === 'qr') { mode = 'qr'; phone = (args[1] || '').replace(/\D/g, ''); }
    else if (sub === 'pair' || sub === 'code') { mode = 'pair'; phone = (args[1] || '').replace(/\D/g, ''); }
    else if (/^\d{10,15}$/.test(sub)) { phone = sub; mode = 'pair'; }
    if (!phone || phone.length < 10) {
      await sock.sendMessage(jid, { text: `🤖 Jadibot (${countActive()}/${config.jadibot?.maxBots||5})\n*${prefix}jadibot pair 628xxx*\n*${prefix}jadibot qr 628xxx*` }, { quoted: m }); return;
    }
    if (phone.startsWith('0')) phone = '62' + phone.slice(1);
    await sock.sendMessage(jid, { text: `Memulai ${phone} (${mode})...` }, { quoted: m });
    try {
      await startJadibot(phone, sender, {
        mainSock: sock, printQR: mode === 'qr', pairCode: mode === 'pair',
        onPairingCode: async (code) => {
          await sock.sendMessage(jid, { text: `🔑 Pairing Code *${phone}*:\n\n*${code}*\n\nWA → Perangkat Tertaut → Tautkan nomor → masukkan kode.` }, { quoted: m });
        },
      });
      await sock.sendMessage(jid, { text: `✅ Jadibot *${phone}* terhubung!` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: `Gagal: ${e.message}` }, { quoted: m }); }
  },
};
