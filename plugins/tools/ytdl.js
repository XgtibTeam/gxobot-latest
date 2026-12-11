import { ytDownload, ytMeta, extractYtId } from '../../lib/scrapers/yt.js';
export default {
  command: ['yt', 'ytdl', 'ytmp3', 'ytmp4', 'play'],
  category: 'tools', help: ['ytmp3/ytmp4 <url>'],
  premium: false, limit: true, cooldown: 12,
  async run({ sock, m, jid, command, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.ytmp3 <url youtube>*' }, { quoted: m }); return; }
    try {
      if (command === 'yt' || command === 'ytdl') {
        const meta = await ytMeta(q.trim());
        await sock.sendMessage(jid, { text: `▶️ *${meta.title}*\n${meta.author}\n.ytmp3 / .ytmp4` }, { quoted: m }); return;
      }
      const type = command === 'ytmp4' ? 'video' : 'audio';
      await sock.sendMessage(jid, { text: `⏳ Download ${type}...` }, { quoted: m });
      const { buffer, filename, meta } = await ytDownload(q.trim(), type);
      if (type === 'audio') await sock.sendMessage(jid, { audio: buffer, mimetype: 'audio/mpeg', fileName: filename || 'a.mp3' }, { quoted: m });
      else await sock.sendMessage(jid, { video: buffer, caption: meta?.title || 'YT' }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
