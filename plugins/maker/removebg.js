import { downloadMedia, getQuoted } from '../../lib/sticker.js';
import { fetchBuffer } from '../../lib/media.js';
import FormData from 'form-data';
import axios from 'axios';
import config from '../../config.js';

/**
 * Remove background.
 * Prioritas: config.removebgKey (remove.bg) → fallback API publik.
 * reply/kirim gambar + .removebg
 */
export default {
  command: ['removebg', 'nobg', 'rmbg'],
  category: 'maker',
  help: ['removebg — reply gambar hapus background (PREMIUM)'],
  premium: true,
  limit: true,
  cooldown: 12,
  async run({ sock, m, jid }) {
    const quoted = getQuoted(m);
    const has = m.message?.imageMessage || quoted?.imageMessage;
    if (!has) {
      await sock.sendMessage(jid, { text: 'Kirim/reply gambar + *.removebg*' }, { quoted: m });
      return;
    }

    await sock.sendMessage(jid, { text: '✂️ Hapus background...' }, { quoted: m });
    try {
      const targetMsg = quoted ? { key: m.key, message: quoted } : m;
      const buffer = await downloadMedia(sock, targetMsg);
      if (!buffer) throw new Error('Gagal download');

      let result = null;
      const apiKey = config.removebgKey || config.ai?.removebgKey;

      if (apiKey && apiKey !== 'ISI_TOKEN_DISINI') {
        const form = new FormData();
        form.append('image_file', buffer, { filename: 'image.png' });
        form.append('size', 'auto');
        const res = await axios.post('https://api.remove.bg/v1.0/removebg', form, {
          headers: { ...form.getHeaders(), 'X-Api-Key': apiKey },
          responseType: 'arraybuffer',
          timeout: 60000,
        });
        result = Buffer.from(res.data);
      } else {
        // fallback: beberapa API publik (bisa down)
        const form = new FormData();
        form.append('image', buffer, { filename: 'image.png' });
        try {
          const res = await axios.post('https://api.siputzx.my.id/api/tools/removebg', form, {
            headers: form.getHeaders(),
            responseType: 'arraybuffer',
            timeout: 60000,
          });
          result = Buffer.from(res.data);
        } catch {
          throw new Error(
            'API removebg gagal. Isi config.removebgKey (dari remove.bg) biar stabil.'
          );
        }
      }

      await sock.sendMessage(
        jid,
        { image: result, caption: '✅ Background dihapus', mimetype: 'image/png' },
        { quoted: m }
      );
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal removebg: ${e.message}` }, { quoted: m });
    }
  },
};
