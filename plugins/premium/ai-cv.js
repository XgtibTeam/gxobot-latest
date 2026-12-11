import { chat } from '../../lib/ai.js';
export default {
  command: ['aicv', 'buatcv', 'cv'],
  category: 'premium', help: ['aicv <data diri>'],
  premium: true, limit: true, cooldown: 12,
  async run({ sock, m, jid, q }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.aicv Nama, lulusan IT, 2th React...*' }, { quoted: m }); return; }
    try {
      const content = await chat([
        { role: 'system', content: 'Buat draft CV profesional Bahasa Indonesia. Format: Profil, Pendidikan, Pengalaman, Skill.' },
        { role: 'user', content: q },
      ]);
      const text = typeof content === 'string' ? content : JSON.stringify(content);
      for (const c of (text.match(/[\s\S]{1,3500}/g) || [text])) await sock.sendMessage(jid, { text: c }, { quoted: m });
    } catch (e) { await sock.sendMessage(jid, { text: e.message }, { quoted: m }); }
  },
};
