import { stopJadibot, deleteJadibot, listActive } from '../../lib/jadibot.js';
export default {
  command: ['forcebot', 'killbot'],
  category: 'jadibot', help: ['forcebot stop/del/list <nomor>'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid, args }) {
    const action = (args[0]||'').toLowerCase();
    const phone = (args[1]||'').replace(/\D/g,'');
    if (action === 'list') {
      const list = listActive();
      await sock.sendMessage(jid, { text: list.map(b => `• ${b.phone}`).join('\n') || 'Kosong' }, { quoted: m }); return;
    }
    if (!phone) { await sock.sendMessage(jid, { text: 'stop|del|list' }, { quoted: m }); return; }
    try {
      if (action === 'stop') { await stopJadibot(phone); await sock.sendMessage(jid, { text: `Force stop ${phone}` }, { quoted: m }); }
      else { await deleteJadibot(phone); await sock.sendMessage(jid, { text: `Force del ${phone}` }, { quoted: m }); }
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
