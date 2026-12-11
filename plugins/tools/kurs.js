import axios from 'axios';
export default {
  command: ['kurs', 'currency', 'convert'],
  category: 'tools', help: ['kurs 100 usd idr'],
  premium: false, limit: true, cooldown: 4,
  async run({ sock, m, jid, args }) {
    if (args.length < 3) { await sock.sendMessage(jid, { text: '*.kurs 100 usd idr*' }, { quoted: m }); return; }
    const amount = parseFloat(args[0]), from = args[1].toLowerCase(), to = args[2].toLowerCase();
    if (isNaN(amount)) { await sock.sendMessage(jid, { text: 'Jumlah invalid' }, { quoted: m }); return; }
    try {
      const { data } = await axios.get(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${from}.json`, { timeout: 10000 });
      const rate = data[from]?.[to];
      if (!rate) { await sock.sendMessage(jid, { text: 'Kurs tidak ketemu' }, { quoted: m }); return; }
      await sock.sendMessage(jid, { text: `💱 ${amount} ${from.toUpperCase()} = *${(amount*rate).toLocaleString('id-ID',{maximumFractionDigits:2})} ${to.toUpperCase()}*` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
