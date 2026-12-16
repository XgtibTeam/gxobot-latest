import {
  joinQueue,
  leave,
  getState,
  toUserJid,
} from '../../lib/anonymous.js';

export default {
  command: ['anonymous', 'anonym', 'anon', 'startanon', 'stopanon'],
  category: 'fun',
  help: [
    'anonymous — mulai chat anonim',
    'anonymous stop — keluar',
    'anonymous status — cek status',
  ],
  premium: false,
  limit: false,
  cooldown: 3,
  private: true,
  async run({ sock, m, jid, sender, args, command }) {
    const sub = (args[0] || '').toLowerCase();
    const wantStop =
      ['stop', 'leave', 'keluar', 'end'].includes(sub) ||
      command === 'stopanon';
    const wantStatus = ['status', 'cek', 'info'].includes(sub);

    if (wantStatus) {
      const st = await getState(sender);
      const map = {
        idle: 'Tidak dalam sesi. Ketik *.anonymous* untuk mulai.',
        waiting: '⏳ Mencari pasangan...',
        chatting: '💬 Sedang chat anonim. Ketik *.anonymous stop* untuk keluar.',
      };
      await sock.sendMessage(jid, { text: `*Anonymous*\nStatus: ${map[st.status] || st.status}` }, { quoted: m });
      return;
    }

    if (wantStop) {
      const st = await getState(sender);
      if (st.status === 'idle') {
        await sock.sendMessage(jid, { text: 'Kamu tidak sedang anonymous.' }, { quoted: m });
        return;
      }
      const res = await leave(sender);
      await sock.sendMessage(jid, { text: '✅ Kamu keluar dari anonymous.' }, { quoted: m });
      if (res.partnerJid) {
        await sock.sendMessage(res.partnerJid, {
          text: '⚠️ Pasangan anonymous meninggalkan chat.\nKetik *.anonymous* untuk cari lagi.',
        }).catch(() => {});
      }
      return;
    }

    // start / default
    const st = await getState(sender);
    if (st.status === 'chatting') {
      await sock.sendMessage(
        jid,
        { text: 'Kamu masih chat. Ketik *.anonymous stop* dulu.' },
        { quoted: m }
      );
      return;
    }
    if (st.status === 'waiting') {
      await sock.sendMessage(jid, { text: '⏳ Masih mencari pasangan...' }, { quoted: m });
      return;
    }

    const res = await joinQueue(sender, m.pushName || '');
    if (res.status === 'waiting') {
      await sock.sendMessage(
        jid,
        {
          text:
            '🔍 *Anonymous*\nMencari pasangan...\n\n' +
            'Ketik apa saja untuk chat setelah match.\n' +
            '*.anonymous stop* untuk batal.',
        },
        { quoted: m }
      );
      return;
    }

    if (res.status === 'matched') {
      const partnerJid = toUserJid(res.partner);
      const msg =
        '✅ *Anonymous terhubung!*\n' +
        'Ketik pesan biasa (tanpa command) — bot akan teruskan.\n' +
        '*.anonymous stop* untuk keluar.';
      await sock.sendMessage(jid, { text: msg }, { quoted: m });
      if (partnerJid) {
        await sock.sendMessage(partnerJid, { text: msg }).catch(() => {});
      }
    }
  },
};
