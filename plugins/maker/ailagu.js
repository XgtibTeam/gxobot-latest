import { generateMusic } from '../../lib/ai.js';
import { fetchBuffer } from '../../lib/media.js';
import config from '../../config.js';

/**
 * AI generate musik (via VorAI router).
 * .ailagu <prompt>
 */
export default {
  command: ['ailagu', 'aimusic', 'musik'],
  category: 'maker',
  help: ['ailagu <prompt> — generate musik AI (PREMIUM)'],
  premium: true,
  limit: true,
  cooldown: 30,
  async run({ sock, m, jid, q }) {
    if (!q) {
      await sock.sendMessage(
        jid,
        { text: 'Contoh: *.ailagu lo-fi chill rainy night*' },
        { quoted: m }
      );
      return;
    }

    await sock.sendMessage(jid, { text: '🎵 Generating musik... (bisa 30–90 dtk)' }, { quoted: m });
    try {
      if (!config.ai?.token || config.ai.token === 'ISI_TOKEN_DISINI') {
        throw new Error('config.ai.token belum diisi');
      }
      const { url } = await generateMusic(q);
      const buffer = await fetchBuffer(url);
      await sock.sendMessage(
        jid,
        {
          audio: buffer,
          mimetype: 'audio/mpeg',
          fileName: 'ailagu.mp3',
          caption: `✅ ${q.slice(0, 80)}`,
        },
        { quoted: m }
      );
    } catch (e) {
      await sock.sendMessage(
        jid,
        {
          text: `Gagal ailagu: ${e.message}\nCek config.ai.token & musicPath di config.js / lib/ai.js`,
        },
        { quoted: m }
      );
    }
  },
};
