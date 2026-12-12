import { fetchBuffer } from '../../lib/media.js';
import { imageToSticker } from '../../lib/sticker.js';

/**
 * Mix 2 emoji (Google Emoji Kitchen style).
 * .emojimix 😎+😂
 * .emojimix 😎 😂
 */
export default {
  command: ['emojimix', 'emix'],
  category: 'maker',
  help: ['emojimix 😎+😂', 'emojimix 😎 😂'],
  premium: false,
  limit: true,
  cooldown: 5,
  async run({ sock, m, jid, q, args }) {
    let e1, e2;
    if (q && q.includes('+')) {
      const parts = q.split('+').map((s) => s.trim());
      e1 = parts[0];
      e2 = parts[1];
    } else if (args.length >= 2) {
      e1 = args[0];
      e2 = args[1];
    }
    if (!e1 || !e2) {
      await sock.sendMessage(
        jid,
        { text: 'Contoh:\n*.emojimix 😎+😂*\n*.emojimix 🔥 ❤️*' },
        { quoted: m }
      );
      return;
    }

    await sock.sendMessage(jid, { text: '⏳ Mix emoji...' }, { quoted: m });
    try {
      // codepoint format
      const toCode = (emoji) =>
        [...emoji]
          .map((c) => c.codePointAt(0).toString(16))
          .filter((x) => x !== 'fe0f')
          .join('-');

      const c1 = toCode(e1);
      const c2 = toCode(e2);
      const urls = [
        `https://cdn.jsdelivr.net/gh/xsalazar/emoji-kitchen-backend@main/png/${c1}_${c2}.png`,
        `https://www.gstatic.com/android/keyboard/emojikitchen/20201001/${c1}/${c1}_${c2}.png`,
        `https://cdn.jsdelivr.net/gh/xsalazar/emoji-kitchen-backend@main/png/${c2}_${c1}.png`,
      ];

      let buffer = null;
      for (const url of urls) {
        try {
          buffer = await fetchBuffer(url);
          if (buffer && buffer.length > 200) break;
          buffer = null;
        } catch {
          buffer = null;
        }
      }
      if (!buffer) throw new Error('Kombinasi emoji tidak tersedia');

      const webp = await imageToSticker(buffer);
      await sock.sendMessage(jid, { sticker: webp }, { quoted: m });
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal mix: ${e.message}` }, { quoted: m });
    }
  },
};
