import { cleanJid } from '../../lib/util.js';
export default {
  command: ['cekid', 'myid'],
  category: 'main',
  help: ['cekid — cek ID WhatsApp kamu & status owner (buat debug)'],
  premium: false, limit: false, owner: false,
  async run({ sock, m, jid, sender, rawSender, altSender, isOwner }) {
    const lines = [
      '*Cek ID*',
      `Status owner: ${isOwner ? '✅ YA' : '❌ BUKAN'}`,
      `Sender (dipakai bot): ${sender}`,
      `Sender mentah: ${rawSender || '-'}`,
      `Sender alt: ${altSender || '-'}`,
      `Chat: ${jid}`,
    ];
    if (!isOwner) {
      const id = cleanJid(rawSender);
      lines.push('', `Kalau ini kamu, isi di config.js:`, `ownerLid: ['${id}'],`);
    }
    await sock.sendMessage(jid, { text: lines.join('\n') }, { quoted: m });
  },
};
