/**
 * Bot join grup via invite link.
 * .join <link>  /  .joingc <link>
 * Owner atau yang punya sewa (buyer) — owner always.
 */
export default {
  command: ['join', 'joingc', 'jointgc'],
  category: 'admin',
  help: ['join <link grup> — bot masuk GC'],
  premium: false,
  limit: false,
  async run({ sock, m, jid, q, isOwner }) {
    if (!isOwner) {
      await sock.sendMessage(jid, { text: 'Khusus owner (atau hubungi owner untuk sewa).' }, { quoted: m });
      return;
    }
    if (!q) {
      await sock.sendMessage(
        jid,
        { text: 'Contoh: *.join https://chat.whatsapp.com/XXXX*' },
        { quoted: m }
      );
      return;
    }

    const match = q.match(/chat\.whatsapp\.com\/([A-Za-z0-9_-]+)/);
    const code = match?.[1] || q.trim();
    if (!code || code.length < 8) {
      await sock.sendMessage(jid, { text: 'Link / kode invite tidak valid.' }, { quoted: m });
      return;
    }

    await sock.sendMessage(jid, { text: '⏳ Join grup...' }, { quoted: m });
    try {
      const res = await sock.groupAcceptInvite(code);
      await sock.sendMessage(
        jid,
        { text: `✅ Berhasil join!\nGID: ${res || code}` },
        { quoted: m }
      );
    } catch (e) {
      await sock.sendMessage(
        jid,
        { text: `Gagal join: ${e.message}\nPastikan link valid & bot tidak di-ban.` },
        { quoted: m }
      );
    }
  },
};
