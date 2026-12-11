import { fetchBuffer } from '../../lib/media.js';
export default {
  command: ['ssweb', 'ss', 'screenshot'],
  category: 'tools', help: ['ssweb <url>'],
  premium: false, limit: true, cooldown: 8,
  async run({ sock, m, jid, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.ssweb https://example.com*' }, { quoted: m }); return; }
    try {
      const url = q.startsWith('http') ? q : `https://${q}`;
      const buffer = await fetchBuffer(`https://image.thum.io/get/width/1280/crop/768/${encodeURIComponent(url)}`);
      await sock.sendMessage(jid, { image: buffer, caption: `📸 ${url}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
