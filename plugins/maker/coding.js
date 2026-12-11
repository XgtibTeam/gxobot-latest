import { chat } from '../../lib/ai.js';
export default {
  command: ['coding', 'code', 'kode'],
  category: 'maker', help: ['coding <bahasa> <req> (PREMIUM)'],
  premium: true, limit: true, cooldown: 10,
  async run({ sock, m, jid, args }) {
    if (args.length < 2) { await sock.sendMessage(jid, { text: '*.coding js buat fungsi sort*' }, { quoted: m }); return; }
    const lang = args[0], prompt = args.slice(1).join(' ');
    await sock.sendMessage(jid, { text: '💻 Nulis kode...' }, { quoted: m });
    try {
      const content = await chat([
        { role: 'system', content: 'Asisten coding. Kode bersih, penjelasan singkat Bahasa Indonesia.' },
        { role: 'user', content: `Bahasa: ${lang}\nPermintaan: ${prompt}` },
      ]);
      const text = typeof content === 'string' ? content : JSON.stringify(content);
      for (const chunk of (text.match(/[\s\S]{1,3500}/g) || [text])) {
        await sock.sendMessage(jid, { text: chunk }, { quoted: m });
      }
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
