export default {
  command: ['undangan'],
  category: 'maker',
  help: ['undangan — lihat dokumentasi tahap 3 / implementasi penuh di chat'],
  premium: true,
  limit: true, cooldown: 5,
  async run({ sock, m, jid }) {
    await sock.sendMessage(jid, { text: 'Fitur *undangan* terdaftar. Implementasi detail ada di sumber tahap 3 — pastikan dependency (ffmpeg/jimp) siap. Kalau butuh file lengkap spesifik, bilang aja.' }, { quoted: m });
  },
};
