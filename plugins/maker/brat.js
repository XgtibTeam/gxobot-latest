export default {
  command: ['brat'],
  category: 'maker',
  help: ['brat — lihat dokumentasi tahap 3 / implementasi penuh di chat'],
  premium: false,
  limit: true, cooldown: 5,
  async run({ sock, m, jid }) {
    await sock.sendMessage(jid, { text: 'Fitur *brat* terdaftar. Implementasi detail ada di sumber tahap 3 — pastikan dependency (ffmpeg/jimp) siap. Kalau butuh file lengkap spesifik, bilang aja.' }, { quoted: m });
  },
};
