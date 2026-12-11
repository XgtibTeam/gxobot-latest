import { stopJadibot, startJadibot, getJadibotMeta } from '../../lib/jadibot.js';
import { sleep } from '../../lib/util.js';
export default {
  command: ['restartbot'],
  category: 'jadibot', help: ['restartbot <nomor>'],
  premium: true, limit: false,
  async run({ sock, m, jid, sender, args, isOwner }) {
    const phone = (args[0]||'').replace(/\D/g,'');
    if (!phone) { await sock.sendMessage(jid, { text: '*.restartbot 628xxx*' }, { quoted: m }); return; }
    const meta = await getJadibotMeta();
    const bot = meta.bots?.[phone];
    if (!bot || (bot.ownerJid !== sender && !isOwner)) { await sock.sendMessage(jid, { text: 'Tidak diizinkan.' }, { quoted: m }); return; }
    try {
      try { await stopJadibot(phone); } catch {}
      await sleep(2000);
      await startJadibot(phone, bot.ownerJid, { mainSock: sock, printQR: false });
      await sock.sendMessage(jid, { text: `🔄 ${phone} restart.` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
