import { listActive, getJadibotMeta, countActive } from '../../lib/jadibot.js';
import config from '../../config.js';
import { runtime } from '../../lib/util.js';
export default {
  command: ['listbot', 'listjadibot'],
  category: 'jadibot', help: ['listbot'],
  premium: true, limit: false,
  async run({ sock, m, jid, sender, isOwner }) {
    const active = listActive();
    const meta = await getJadibotMeta();
    let text = `🤖 Jadibot ${countActive()}/${config.jadibot?.maxBots||5}\n\n*Aktif:*\n`;
    const show = isOwner ? active : active.filter(b => b.ownerJid === sender);
    if (!show.length) text += '_tidak ada_\n';
    for (const b of show) text += `• ${b.phone} up ${runtime(Math.floor(b.uptime/1000))}\n`;
    text += `\n*Tersimpan:*\n`;
    const saved = Object.values(meta.bots||{}).filter(b => isOwner || b.ownerJid === sender);
    for (const b of saved) text += `${active.find(a=>a.phone===b.phone)?'🟢':'🔴'} ${b.phone}\n`;
    await sock.sendMessage(jid, { text }, { quoted: m });
  },
};
