import { listActive, getJadibotMeta, countActive } from '../../lib/jadibot.js';
import { runtime } from '../../lib/util.js';
import config from '../../config.js';
export default {
  command: ['infobot', 'botinfo'],
  category: 'jadibot', help: ['infobot [nomor]'],
  premium: true, limit: false,
  async run({ sock, m, jid, sender, args, isOwner }) {
    const phone = (args[0]||'').replace(/\D/g,'');
    if (!phone) {
      await sock.sendMessage(jid, { text: `Aktif: ${countActive()}/${config.jadibot?.maxBots||5}\n*.infobot <nomor>*` }, { quoted: m }); return;
    }
    const meta = await getJadibotMeta();
    const bot = meta.bots?.[phone];
    const live = listActive().find(a => a.phone === phone);
    if (!bot && !live) { await sock.sendMessage(jid, { text: 'Tidak ada.' }, { quoted: m }); return; }
    if (bot && bot.ownerJid !== sender && !isOwner) { await sock.sendMessage(jid, { text: 'Bukan bot kamu.' }, { quoted: m }); return; }
    await sock.sendMessage(jid, { text: `📱 ${phone}\nStatus: ${live?'🟢 Online':'🔴 Offline'}\n${live?`Uptime: ${runtime(Math.floor(live.uptime/1000))}`:''}` }, { quoted: m });
  },
};
