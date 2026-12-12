import { chat } from '../../lib/ai.js';
import config from '../../config.js';

/**
 * Generator teks undangan (AI) dari detail yang diisi user.
 * .undangan nama1 & nama2 | tanggal | tempat | catatan
 */
export default {
  command: ['undangan', 'invite'],
  category: 'maker',
  help: ['undangan nama1 & nama2 | tgl | tempat | catatan (PREMIUM)'],
  premium: true,
  limit: true,
  cooldown: 15,
  async run({ sock, m, jid, q }) {
    if (!q) {
      await sock.sendMessage(
        jid,
        {
          text:
            'Format:\n*.undangan Andi & Siti | 20 Des 2026 | Gedung Serbaguna | Dresscode hitam*\n\nBot akan buatkan teks undangan rapi.',
        },
        { quoted: m }
      );
      return;
    }

    await sock.sendMessage(jid, { text: '💌 Menyusun undangan...' }, { quoted: m });
    try {
      const content = await chat(
        [
          {
            role: 'system',
            content:
              'Kamu penulis undangan formal-santai Bahasa Indonesia. Buat teks undangan lengkap (pembuka, detail acara, penutup) rapi siap copy-paste. Jangan tambah fakta yang tidak disebutkan user.',
          },
          {
            role: 'user',
            content: `Buatkan undangan dari data berikut (pisah | ):\n${q}\n\nBrand bot: ${config.botName || 'Vorie'}`,
          },
        ],
        { maxTokens: 1500 }
      );
      const text = typeof content === 'string' ? content : JSON.stringify(content);
      for (const chunk of text.match(/[\s\S]{1,3500}/g) || [text]) {
        await sock.sendMessage(jid, { text: chunk }, { quoted: m });
      }
    } catch (e) {
      await sock.sendMessage(
        jid,
        {
          text: `Gagal: ${e.message}\nPastikan config.ai.token sudah diisi di config.js`,
        },
        { quoted: m }
      );
    }
  },
};
