import axios from 'axios';
export default {
  command: ['sholat', 'jadwalsholat', 'solat'],
  category: 'tools', help: ['sholat <kota>'],
  premium: false, limit: true, cooldown: 5,
  async run({ sock, m, jid, q }) {
    const kota = (q || 'jakarta').toLowerCase();
    try {
      const { data } = await axios.get('https://api.aladhan.com/v1/timingsByCity', { params: { city: kota, country: 'Indonesia', method: 20 }, timeout: 12000 });
      const t = data.data.timings, date = data.data.date.readable;
      await sock.sendMessage(jid, { text: `🕌 *${kota}*\n📅 ${date}\nSubuh ${t.Fajr}\nDzuhur ${t.Dhuhr}\nAshar ${t.Asr}\nMaghrib ${t.Maghrib}\nIsya ${t.Isha}` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
