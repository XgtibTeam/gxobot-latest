import { tiktokDl } from '../../lib/scrapers/tiktok.js';
import { fetchBuffer } from '../../lib/media.js';
export default {
  command: ['tiktok', 'tt', 'ttdl'],
  category: 'tools', help: ['tiktok <url>'],
  premium: false, limit: true, cooldown: 10,
  async run({ sock, m, jid, q }) {
    if (!q || !/tiktok\.com/i.test(q)) { await sock.sendMessage(jid, { text: '*.tiktok <url>*' }, { quoted: m }); return; }
    try {
      const data = await tiktokDl(q.trim());
      const buffer = await fetchBuffer(data.video);
      await sock.sendMessage(jid, { video: buffer, caption: `🎵 ${data.title}\n👤 ${data.author}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
