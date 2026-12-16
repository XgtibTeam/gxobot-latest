import { parseMenfessArgs, logMenfess, menfessFooter } from '../../lib/menfess.js';
import { cleanJid } from '../../lib/util.js';
import config from '../../config.js';

export default {
  command: ['menfess', 'confess', 'menfes'],
  category: 'fun',
  help: ['menfess 62xx|nama|pesan — kirim pesan rahasia'],
  premium: false,
  limit: true,
  cooldown: 10,
  private: false,
  async run({ sock, m, jid, q, sender, pushName }) {
    if (!q || !q.includes('|')) {
      await sock.sendMessage(
        jid,
        {
          text:
            '*💌 Menfess*\n\n' +
            'Format:\n*.menfess 628xxx|nama samaran|pesan kamu*\n\n' +
            'Contoh:\n*.menfess 6281234567890|Rahasia|Hai, aku suka kamu*',
        },
        { quoted: m }
      );
      return;
    }

    const data = parseMenfessArgs(q);
    if (!data) {
      await sock.sendMessage(jid, { text: 'Format salah / nomor tidak valid.\n*.menfess 628xxx|nama|pesan*' }, { quoted: m });
      return;
    }

    if (cleanJid(data.jid) === cleanJid(sender)) {
      await sock.sendMessage(jid, { text: 'Tidak bisa menfess ke diri sendiri.' }, { quoted: m });
      return;
    }

    const text =
      `*💌 MENFESS*\n\n` +
      `Dari: *${data.nama}*\n` +
      `Pesan:\n${data.pesan}\n\n` +
      `_Balas menfess? Ketik .menfess ke nomor pengirim (kalau tahu)._\n` +
      `_${menfessFooter()}_`;

    try {
      await sock.sendMessage(data.jid, { text });
      await logMenfess({
        from: cleanJid(sender),
        to: data.nomor,
        nama: data.nama,
        type: 'menfess',
      });
      await sock.sendMessage(
        jid,
        { text: `✅ Menfess terkirim ke *${data.nomor}*\nAlias: ${data.nama}` },
        { quoted: m }
      );
    } catch (e) {
      await sock.sendMessage(
        jid,
        { text: `Gagal kirim: ${e.message}\nPastikan nomor aktif di WhatsApp.` },
        { quoted: m }
      );
    }
  },
};
