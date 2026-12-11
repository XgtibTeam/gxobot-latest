import { downloadMedia, getQuoted } from '../../lib/sticker.js';
import Jimp from 'jimp';
export default {
  command: ['toimg', 'toimage'],
  category: 'maker', help: ['toimg — sticker ke gambar'],
  premium: false, limit: true, cooldown: 4,
  async run({ sock, m, jid }) {
    const quoted = getQuoted(m);
    if (!quoted?.stickerMessage) { await sock.sendMessage(jid, { text: 'Reply sticker *.toimg*' }, { quoted: m }); return; }
    const buffer = await downloadMedia(sock, { key: m.key, message: quoted });
    if (!buffer) { await sock.sendMessage(jid, { text: 'Gagal download.' }, { quoted: m }); return; }
    try {
      const img = await Jimp.read(buffer);
      const png = await img.getBufferAsync(Jimp.MIME_PNG);
      await sock.sendMessage(jid, { image: png, caption: '✅ Sticker → Image' }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
