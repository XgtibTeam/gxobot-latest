/**
 * Sticker bersuara (WhatsApp Sound Sticker)
 *  1) Kirim video + caption .saudio  (atau reply video)  -> stiker animasi + suara video (maks 5 dtk)
 *  2) Gambar/stiker + audio: reply gambar/stiker .saudio, lalu reply audio/VN .saudio (dalam 90 dtk)
 *     atau kirim gambar dengan caption .saudio sambil me-reply audio/VN
 */
import {
  findMedia, loadMedia, imageToSticker, videoToSticker, toOpus, mediaDuration, addExif,
} from '../../lib/sticker.js';
import { sendSoundSticker } from '../../lib/soundsticker.js';

const pending = new Map(); // `${jid}|${sender}` -> { media, ts }
const WAIT_MS = 90 * 1000;

const HELP =
  '*Sticker Suara*\n' +
  '• Kirim *video* + caption *.saudio* → stiker animasi + suara videonya (maks 5 detik)\n' +
  '• Atau reply video dengan *.saudio*\n' +
  '• Gambar/stiker + audio: reply gambar/stiker dengan *.saudio*, lalu reply audio/VN dengan *.saudio* (maks 10 detik)\n' +
  'Tambah *crop* untuk memenuhi kotak 1:1.';

export default {
  command: ['saudio', 'stickersuara', 'ssuara', 'stickeraudio', 'as', 'soundsticker'],
  category: 'maker',
  help: ['saudio — stiker bersuara dari video / gambar + audio'],
  premium: false,
  limit: true, cooldown: 8,
  async run({ sock, m, jid, sender, args }) {
    const crop = args.some((a) => a.toLowerCase() === 'crop');
    const key = `${jid}|${sender}`;

    const own = findMedia(m, { only: 'self', allow: ['video', 'image', 'sticker', 'audio'] });
    const quo = findMedia(m, { only: 'quoted', allow: ['video', 'image', 'sticker', 'audio'] });
    const visual = [own, quo].find((x) => x && ['video', 'image', 'sticker'].includes(x.kind));
    const audioHit = [own, quo].find((x) => x && x.kind === 'audio');

    if (!visual && !audioHit) {
      await sock.sendMessage(jid, { text: HELP }, { quoted: m });
      return;
    }

    let webp;
    let ogg;
    let animated = true;
    let seconds = 5;

    try {
      // ---- A. video -> stiker + suara video ----
      if (visual?.kind === 'video' && !audioHit) {
        await sock.sendMessage(jid, { text: '⏳ Bikin stiker bersuara...' }, { quoted: m });
        const media = await loadMedia(visual);
        webp = await videoToSticker(media.buffer, { maxSeconds: 5, maxBytes: 500 * 1024, crop });
        try {
          ogg = await toOpus(media.buffer, 5);
        } catch (e) {
          if (e.code === 'NO_AUDIO') {
            await sock.sendMessage(jid, { text: 'Videonya tidak punya suara. Pakai video yang ada audionya, atau *.sticker* biasa.' }, { quoted: m });
            return;
          }
          throw e;
        }
        seconds = await mediaDuration(ogg, 'ogg');
      }
      // ---- B. gambar/stiker + audio ----
      else if (visual && audioHit) {
        await sock.sendMessage(jid, { text: '⏳ Bikin stiker bersuara...' }, { quoted: m });
        const [vm, am] = await Promise.all([loadMedia(visual), loadMedia(audioHit)]);
        ({ webp, animated } = await visualToWebp(vm, crop));
        ogg = await toOpus(am.buffer, 10);
        seconds = await mediaDuration(ogg, 'ogg');
      }
      // ---- C. cuma gambar/stiker -> simpan, tunggu audio ----
      else if (visual) {
        pending.set(key, { media: await loadMedia(visual), crop, ts: Date.now() });
        await sock.sendMessage(jid, {
          text: 'Oke, gambarnya sudah kusimpan. Sekarang *reply audio/VN* dengan *.saudio* (dalam 90 detik).',
        }, { quoted: m });
        return;
      }
      // ---- D. cuma audio -> pakai gambar yang disimpan ----
      else {
        const p = pending.get(key);
        if (!p || Date.now() - p.ts > WAIT_MS) {
          pending.delete(key);
          await sock.sendMessage(jid, {
            text: 'Belum ada gambar/stiker. Reply gambar/stiker dengan *.saudio* dulu, baru reply audionya.',
          }, { quoted: m });
          return;
        }
        pending.delete(key);
        await sock.sendMessage(jid, { text: '⏳ Bikin stiker bersuara...' }, { quoted: m });
        ({ webp, animated } = await visualToWebp(p.media, p.crop));
        const am = await loadMedia(audioHit);
        ogg = await toOpus(am.buffer, 10);
        seconds = await mediaDuration(ogg, 'ogg');
      }

      await sendSoundSticker(sock, jid, webp, ogg, { quoted: m, seconds, animated });
    } catch (e) {
      console.error('[saudio]', e);
      await sock.sendMessage(jid, { text: `Gagal bikin stiker bersuara: ${e.message}` }, { quoted: m });
    }
  },
};

async function visualToWebp(media, crop) {
  if (media.kind === 'sticker') {
    return { webp: await addExif(media.buffer), animated: media.animated };
  }
  if (media.kind === 'video') {
    return { webp: await videoToSticker(media.buffer, { maxSeconds: 5, maxBytes: 500 * 1024, crop }), animated: true };
  }
  return { webp: await imageToSticker(media.buffer, { crop }), animated: false };
}
