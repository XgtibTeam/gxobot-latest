import { fetchBuffer } from '../../lib/media.js';
export default {
  command: ['tts', 'say'],
  category: 'maker', help: ['tts <teks>', 'tts en hello'],
  premium: false, limit: true, cooldown: 5,
  async run({ sock, m, jid, args, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.tts halo dunia*' }, { quoted: m }); return; }
    let lang = 'id', text = q;
    const known = ['id','en','ja','ko','ar','es','fr','de'];
    if (args[0] && known.includes(args[0].toLowerCase()) && args.length > 1) {
      lang = args[0].toLowerCase(); text = args.slice(1).join(' ');
    }
    try {
      const buffer = await fetchBuffer(`https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text.slice(0,200))}&tl=${lang}&client=tw-ob`, { headers: { Referer: 'https://translate.google.com/' } });
      await sock.sendMessage(jid, { audio: buffer, mimetype: 'audio/mpeg', ptt: true }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: `Gagal TTS: ${e.message}` }, { quoted: m }); }
  },
};
