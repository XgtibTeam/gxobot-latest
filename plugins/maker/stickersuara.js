import { downloadMedia, getQuoted } from '../../lib/sticker.js';
import { videoToWebp, sendAudioSticker } from '../../lib/audiosticker.js';

/**
 * Sticker Suara (audio sticker WhatsApp asli).
 * Reply / kirim video + .saudio / .stickersuara
 *
 * Alur (sama konsep referensi audiosticker.js):
 *  1. Video → animated WebP 512x512
 *  2. Track audio → OGG/Opus
 *  3. Embed audio di dalam sticker lewat proto patch → 1 pesan sticker ber-suara
 */
export default {
  command: ['stickersuara', 'saudio', 'ssuara', 'stickeraudio', 'as'],
  category: 'maker',
  help: [
    'saudio / stickersuara — reply video → sticker ber-suara (audio sticker)',
  ],
  premium: false,
  limit: true,
  cooldown: 12,
  async run({ sock, m, jid }) {
    const quoted = getQuoted(m);
    const hasVideo = m.message?.videoMessage || quoted?.videoMessage;

    if (!hasVideo) {
      await sock.sendMessage(
        jid,
        {
          text:
            '*🔊 Sticker Suara*\n\n' +
            'Kirim atau *reply video* lalu ketik:\n' +
            '• *.saudio*\n' +
            '• *.stickersuara*\n\n' +
            '_Video max ~5 dtk visual, audio max ~10 dtk. Wajib ada suara di video._',
        },
        { quoted: m }
      );
      return;
    }

    await sock.sendMessage(jid, { text: '🔊 Bikin audio sticker...' }, { quoted: m });

    try {
      const targetMsg = quoted ? { key: m.key, message: quoted } : m;
      const buffer = await downloadMedia(sock, targetMsg);
      if (!buffer?.length) throw new Error('Gagal download video');

      // 1) visual sticker
      const webp = videoToWebp(buffer);
      // 2+3) opus + proto embed + relay
      await sendAudioSticker(sock, jid, webp, buffer, 10);
    } catch (e) {
      await sock.sendMessage(
        jid,
        {
          text:
            `Gagal sticker suara: ${e.message}\n\n` +
            `Pastikan:\n` +
            `• *ffmpeg* terpasang (dengan libopus + libwebp)\n` +
            `• Video punya track audio\n` +
            `• \`npm install\` (butuh *protobufjs*)`,
        },
        { quoted: m }
      );
    }
  },
};
