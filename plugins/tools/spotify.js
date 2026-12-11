import axios from 'axios';
export default {
  command: ['spotify', 'sp'],
  category: 'tools', help: ['spotify <url>'],
  premium: false, limit: true, cooldown: 5,
  async run({ sock, m, jid, q }) {
    if (!q || !q.includes('spotify.com')) { await sock.sendMessage(jid, { text: '*.spotify <url track>*' }, { quoted: m }); return; }
    try {
      const { data } = await axios.get('https://open.spotify.com/oembed', { params: { url: q.trim() }, timeout: 15000 });
      await sock.sendMessage(jid, { text: `🎧 *${data.title}*\n${q}\n_Full MP3: cari di .ytmp3_` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
