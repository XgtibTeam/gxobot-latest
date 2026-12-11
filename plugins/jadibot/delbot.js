import { deleteJadibot, getJadibotMeta } from '../../lib/jadibot.js';
export default {
  command: ['delbot', 'deletebot', 'hapusbot'],
  category: 'jadibot', help: ['delbot <nomor>'],
  premium: true, limit: false,
  async run({ sock, m, jid, sender, args, isOwner }) {
    const phone = (args[0]||'').replace(/\D/g,'');
    if (!phone) { await sock.sendMessage(jid, { text: '*.delbot 628xxx*' }, { quoted: m }); return; }
    const meta = await getJadibotMeta();
    const bot = meta.bots?.[phone];
    if (!bot || (bot.ownerJid !== sender && !isOwner)) { await sock.sendMessage(jid, { text: 'Tidak diizinkan.' }, { quoted: m }); return; }
    try { await deleteJadibot(phone); await sock.sendMessage(jid, { text: `🗑️ ${phone} dihapus.` }, { quoted: m }); }
    catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
