import { stopJadibot, getJadibotMeta } from '../../lib/jadibot.js';
export default {
  command: ['stopbot'],
  category: 'jadibot', help: ['stopbot <nomor>'],
  premium: true, limit: false,
  async run({ sock, m, jid, sender, args, isOwner }) {
    const phone = (args[0]||'').replace(/\D/g,'');
    if (!phone) { await sock.sendMessage(jid, { text: '*.stopbot 628xxx*' }, { quoted: m }); return; }
    const meta = await getJadibotMeta();
    const bot = meta.bots?.[phone];
    if (!bot || (bot.ownerJid !== sender && !isOwner)) { await sock.sendMessage(jid, { text: 'Tidak diizinkan / tidak ada.' }, { quoted: m }); return; }
    try { await stopJadibot(phone); await sock.sendMessage(jid, { text: `🛑 ${phone} dimatikan.` }, { quoted: m }); }
    catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
