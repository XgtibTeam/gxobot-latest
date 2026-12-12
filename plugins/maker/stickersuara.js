import { fetchBuffer } from '../../lib/media.js';
import { imageToSticker } from '../../lib/sticker.js';
import Jimp from 'jimp';

/**
 * Text → sticker "suara" (bubble + waveform visual) + kirim audio TTS.
 * .stickersuara <teks>
 */
export default {
  command: ['stickersuara', 'ssuara', 'voicesticker'],
  category: 'maker',
  help: ['stickersuara <teks> — sticker + voice (PREMIUM)'],
  premium: true,
  limit: true,
  cooldown: 8,
  async run({ sock, m, jid, q, args }) {
    if (!q) {
      await sock.sendMessage(jid, { text: 'Contoh: *.stickersuara halo gaes*' }, { quoted: m });
      return;
    }

    let lang = 'id';
    let text = q;
    const known = ['id', 'en', 'ja', 'ko', 'ar', 'es', 'fr', 'de'];
    if (args[0] && known.includes(args[0].toLowerCase()) && args.length > 1) {
      lang = args[0].toLowerCase();
      text = args.slice(1).join(' ');
    }
    text = text.slice(0, 160);

    await sock.sendMessage(jid, { text: '🎙️ Bikin sticker suara...' }, { quoted: m });
    try {
      // TTS
      const audio = await fetchBuffer(
        `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=${lang}&client=tw-ob`,
        { headers: { Referer: 'https://translate.google.com/' } }
      );

      // visual sticker: bubble + teks
      const img = new Jimp(512, 320, 0x128c7eff);
      const font = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
      const words = text.split(/\s+/);
      const lines = [];
      let line = '';
      for (const w of words) {
        const t = line ? `${line} ${w}` : w;
        if (t.length > 18 && line) {
          lines.push(line);
          line = w;
        } else line = t;
      }
      if (line) lines.push(line);
      let y = 100;
      for (const ln of lines.slice(0, 4)) {
        img.print(font, 0, y, { text: ln, alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER }, 512);
        y += 40;
      }
      // fake waveform
      for (let x = 40; x < 472; x += 6) {
        const h = 10 + Math.floor(Math.random() * 40);
        const bar = new Jimp(3, h, 0xffffffaa);
        img.composite(bar, x, 260 - h / 2);
      }

      const png = await img.getBufferAsync(Jimp.MIME_PNG);
      const webp = await imageToSticker(png);

      await sock.sendMessage(jid, { sticker: webp }, { quoted: m });
      await sock.sendMessage(
        jid,
        { audio, mimetype: 'audio/mpeg', ptt: true },
        { quoted: m }
      );
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal: ${e.message}` }, { quoted: m });
    }
  },
};
