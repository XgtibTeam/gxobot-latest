export default {
  command: ['calc', 'kalkulator', 'hitung'],
  category: 'tools', help: ['calc 2+3*4'],
  premium: false, limit: false, cooldown: 2,
  async run({ sock, m, jid, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.calc (20+5)*3*' }, { quoted: m }); return; }
    if (!/^[\d\s+\-*/().%]+$/.test(q)) { await sock.sendMessage(jid, { text: 'Karakter tidak diizinkan.' }, { quoted: m }); return; }
    try {
      const result = Function(`"use strict"; return (${q})`)();
      await sock.sendMessage(jid, { text: `🧮 ${q} = *${result}*` }, { quoted: m });
    } catch { await sock.sendMessage(jid, { text: 'Ekspresi invalid.' }, { quoted: m }); }
  },
};
