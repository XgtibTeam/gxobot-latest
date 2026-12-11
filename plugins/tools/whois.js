import axios from 'axios';
export default {
  command: ['whois', 'domain'],
  category: 'tools', help: ['whois <domain>'],
  premium: false, limit: true, cooldown: 5,
  async run({ sock, m, jid, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.whois google.com*' }, { quoted: m }); return; }
    const domain = q.replace(/^https?:\/\//, '').split('/')[0];
    try {
      const { data } = await axios.get(`https://rdap.org/domain/${domain}`, { timeout: 12000 });
      const status = (data.status || []).join(', ');
      const events = (data.events || []).map(e => `${e.eventAction}: ${e.eventDate?.slice(0,10)}`).join('\n');
      await sock.sendMessage(jid, { text: `🌍 *${domain}*\nStatus: ${status}\n${events}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
