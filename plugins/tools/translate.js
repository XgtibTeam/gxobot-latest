import axios from 'axios';
export default {
  command: ['tr', 'translate', 'terjemah'],
  category: 'tools', help: ['tr <kode> <teks>'],
  premium: false, limit: true, cooldown: 3,
  async run({ sock, m, jid, args }) {
    if (args.length < 2) { await sock.sendMessage(jid, { text: '*.tr en Selamat pagi*' }, { quoted: m }); return; }
    const to = args[0].toLowerCase(), text = args.slice(1).join(' ');
    try {
      const { data } = await axios.get(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${to}&dt=t&q=${encodeURIComponent(text)}`, { timeout: 10000 });
      const result = data[0].map(x => x[0]).join('');
      await sock.sendMessage(jid, { text: `🌐 → ${to}\n${result}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
