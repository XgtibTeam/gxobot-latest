import Jimp from 'jimp';
import { imageToSticker } from '../../lib/sticker.js';
export default {
  command: ['attp', 'ttp'],
  category: 'maker', help: ['attp/ttp <teks>'],
  premium: false, limit: true, cooldown: 4,
  async run({ sock, m, jid, q, command }) {
    if (!q) { await sock.sendMessage(jid, { text: `*.${command} teks*` }, { quoted: m }); return; }
    try {
      const img = new Jimp(512, 512, command === 'attp' ? 0x00000000 : 0xffffffff);
      const font = await Jimp.loadFont(command === 'attp' ? Jimp.FONT_SANS_64_WHITE : Jimp.FONT_SANS_64_BLACK);
      img.print(font, 0, 0, { text: q.slice(0, 40), alignmentX: Jimp.HORIZONTAL_ALIGN_CENTER, alignmentY: Jimp.VERTICAL_ALIGN_MIDDLE }, 512, 512);
      const webp = await imageToSticker(await img.getBufferAsync(Jimp.MIME_PNG));
      await sock.sendMessage(jid, { sticker: webp }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
