import { pick } from '../../lib/util.js';
const TRUTH = ['Siapa crush kamu?', 'Kebohongan terbesar yang pernah kamu bilang?', 'Hal paling memalukan?'];
const DARE = ['Kirim VN nyanyi 10 detik', 'Bilang "aku sayang Vorie Bot" di chat', 'Update status dengan emoji random'];
export default {
  command: ['tod', 'truthordare', 'truth', 'dare'],
  category: 'game', help: ['tod / truth / dare'],
  premium: false, limit: true, cooldown: 3,
  async run({ sock, m, jid, command }) {
    let text;
    if (command === 'truth') text = `🗣️ *Truth*\n${pick(TRUTH)}`;
    else if (command === 'dare') text = `🔥 *Dare*\n${pick(DARE)}`;
    else text = Math.random() < 0.5 ? `🗣️ *Truth*\n${pick(TRUTH)}` : `🔥 *Dare*\n${pick(DARE)}`;
    await sock.sendMessage(jid, { text }, { quoted: m });
  },
};
