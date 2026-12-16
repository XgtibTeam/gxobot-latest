import { parseSongfessArgs, logMenfess, menfessFooter } from '../../lib/menfess.js';
import { cleanJid } from '../../lib/util.js';
import { fetchBuffer } from '../../lib/media.js';

export default {
  command: ['songfess', 'songfes', 'lagufess'],
  category: 'fun',
  help: ['songfess 62xx|nama|judul lagu|pesan — menfess + lagu'],
  premium: false,
  limit: true,
  cooldown: 15,
  async run({ sock, m, jid, q, sender }) {
    if (!q || !q.includes('|')) {
      await sock.sendMessage(
        jid,
        {
          text:
            '*🎵 Songfess*\n\n' +
            'Format:\n*.songfess 628xxx|nama|judul lagu|pesan*\n' +
            'atau\n*.songfess 628xxx|nama|judul lagu*\n\n' +
            'Contoh:\n*.songfess 6281234567890|Anonim|Perfect - Ed Sheeran|Buat kamu*',
        },
        { quoted: m }
      );
      return;
    }

    const data = parseSongfessArgs(q);
    if (!data) {
      await sock.sendMessage(jid, { text: 'Format salah / nomor tidak valid.' }, { quoted: m });
      return;
    }

    if (cleanJid(data.jid) === cleanJid(sender)) {
      await sock.sendMessage(jid, { text: 'Tidak bisa songfess ke diri sendiri.' }, { quoted: m });
      return;
    }

    const caption =
      `*🎵 SONGFESS*\n\n` +
      `Dari: *${data.nama}*\n` +
      `Lagu: *${data.lagu}*\n` +
      (data.pesan ? `Pesan:\n${data.pesan}\n\n` : '\n') +
      `_${menfessFooter()}_`;

    try {
      // coba kirim audio via API publik pencarian (best-effort)
      let sentAudio = false;
      try {
        const searchUrl =
          'https://api.siputzx.my.id/api/s/youtube?query=' + encodeURIComponent(data.lagu);
        const res = await fetch(searchUrl);
        const json = await res.json();
        const item = json?.data?.[0] || json?.result?.[0];
        const audioUrl = item?.url || item?.download || item?.audio;
        // banyak API beda shape — fallback teks saja kalau gagal
        if (audioUrl && String(audioUrl).startsWith('http')) {
          const buf = await fetchBuffer(audioUrl);
          await sock.sendMessage(data.jid, {
            audio: buf,
            mimetype: 'audio/mpeg',
            fileName: (data.lagu.slice(0, 40) || 'song') + '.mp3',
            caption,
          });
          sentAudio = true;
        }
      } catch {
        /* fallback text */
      }

      if (!sentAudio) {
        await sock.sendMessage(data.jid, { text: caption + '\n\n_(Audio tidak tersedia, cek judul lagu di music app)_' });
      }

      await logMenfess({
        from: cleanJid(sender),
        to: data.nomor,
        nama: data.nama,
        type: 'songfess',
        lagu: data.lagu,
      });
      await sock.sendMessage(
        jid,
        { text: `✅ Songfess terkirim ke *${data.nomor}*\nLagu: ${data.lagu}` },
        { quoted: m }
      );
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal: ${e.message}` }, { quoted: m });
    }
  },
};
