import axios from 'axios';
export default {
  command: ['cuaca', 'weather'],
  category: 'tools', help: ['cuaca <kota>'],
  premium: false, limit: true, cooldown: 5,
  async run({ sock, m, jid, q }) {
    const kota = q || 'Jakarta';
    try {
      const { data } = await axios.get(`https://wttr.in/${encodeURIComponent(kota)}?format=j1`, { timeout: 12000, headers: { 'User-Agent': 'curl/8.0' } });
      const cur = data.current_condition?.[0], area = data.nearest_area?.[0], today = data.weather?.[0];
      await sock.sendMessage(jid, { text: `🌤️ *${area?.areaName?.[0]?.value || kota}*\n${cur?.weatherDesc?.[0]?.value} ${cur?.temp_C}°C\nTerasa ${cur?.FeelsLikeC}°C | ${cur?.humidity}%\nHari ini ${today?.mintempC}–${today?.maxtempC}°C` }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
