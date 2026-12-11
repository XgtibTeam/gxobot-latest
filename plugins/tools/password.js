import crypto from 'crypto';
export default {
  command: ['password', 'passgen', 'genpass'],
  category: 'tools', help: ['password [panjang]'],
  premium: false, limit: false, cooldown: 2,
  async run({ sock, m, jid, args }) {
    let len = parseInt(args[0], 10) || 12;
    if (len < 6) len = 6; if (len > 64) len = 64;
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
    const bytes = crypto.randomBytes(len);
    let pass = '';
    for (let i = 0; i < len; i++) pass += chars[bytes[i] % chars.length];
    await sock.sendMessage(jid, { text: `🔐 \`${pass}\`` }, { quoted: m });
  },
};
