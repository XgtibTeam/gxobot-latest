import axios from 'axios';
import dns from 'dns/promises';
export default {
  command: ['cekip', 'ip'],
  category: 'tools', help: ['cekip <domain>'],
  premium: false, limit: true, cooldown: 5,
  async run({ sock, m, jid, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.cekip google.com*' }, { quoted: m }); return; }
    const host = q.replace(/^https?:\/\//, '').split('/')[0];
    try {
      const ips = await dns.resolve4(host).catch(() => []);
      let geo = '';
      if (ips[0]) {
        try {
          const { data } = await axios.get(`http://ip-api.com/json/${ips[0]}`, { timeout: 8000 });
          geo = `\n${data.country}, ${data.city}\nISP: ${data.isp}`;
        } catch {}
      }
      await sock.sendMessage(jid, { text: `🌐 *${host}*\n${ips.join(', ') || '-'}${geo}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
