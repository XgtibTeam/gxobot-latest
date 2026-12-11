import config from '../../config.js';
export default {
  command: ['owner', 'creator'],
  category: 'main',
  help: ['owner — kontak owner bot'],
  premium: false, limit: false, owner: false,
  async run({ sock, m, jid }) {
    const owners = config.owner.map((n) => n.replace(/\D/g, '') + '@s.whatsapp.net');
    const list = config.owner.map((n) => `• wa.me/${n.replace(/\D/g, '')}`).join('\n');
    await sock.sendMessage(jid, {
      text: `*Owner ${config.botName}*\n${config.ownerName}\n\n${list}`,
      mentions: owners,
    }, { quoted: m });
  },
};
