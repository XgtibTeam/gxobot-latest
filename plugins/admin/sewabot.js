import config from '../../config.js';
import {
  getSewaAll,
  setGroupSewa,
  getGroupSewa,
  isGroupSewaActive,
  formatUntil,
} from '../../lib/sewa.js';

/**
 * Sewa bot untuk grup.
 * Owner:
 *   .sewabot add <hari> [@buyer|reply]   — aktifkan sewa di GC ini
 *   .sewabot del                         — matikan sewa GC ini
 *   .sewabot list                        — daftar sewa aktif
 *   .sewabot info                        — info sewa GC ini
 * User/buyer:
 *   .sewabot                             — info harga & status
 */
export default {
  command: ['sewabot', 'sewa'],
  category: 'admin',
  help: ['sewabot — info sewa', 'sewabot add <hari> (owner, di GC)', 'sewabot list'],
  premium: false,
  limit: false,
  async run({ sock, m, jid, sender, args, isOwner, isGroup }) {
    const prices = config.sewaPrice || {
      '7hari': { days: 7, price: 15000 },
      '30hari': { days: 30, price: 40000 },
      permanent: { days: 9999, price: 100000 },
    };

    const sub = (args[0] || '').toLowerCase();

    if (!sub || sub === 'info' || sub === 'harga') {
      let text = `*🤖 Sewa ${config.botName}*\n\n*Harga:*\n`;
      for (const [k, v] of Object.entries(prices)) {
        text += `• ${k}: Rp${v.price.toLocaleString('id-ID')}` +
          (v.days >= 9999 ? ' (permanen)\n' : ` (${v.days} hari)\n`);
      }
      text += `\nMinat? Chat owner: ketik *.owner*`;
      if (isGroup) {
        const active = await isGroupSewaActive(jid);
        const s = await getGroupSewa(jid);
        text += `\n\n*Status GC ini:* ${active ? '✅ Aktif' : '❌ Tidak aktif'}`;
        if (s) {
          text += `\nBuyer: ${s.buyer || '-'}\nSisa: ${formatUntil(s.until, s.permanent)}`;
          text += `\nModerator: ${(s.moderators || []).length} orang`;
        }
      }
      await sock.sendMessage(jid, { text }, { quoted: m });
      return;
    }

    if (sub === 'list') {
      if (!isOwner) {
        await sock.sendMessage(jid, { text: 'Khusus owner.' }, { quoted: m });
        return;
      }
      const db = await getSewaAll();
      const entries = Object.values(db.groups || {});
      if (!entries.length) {
        await sock.sendMessage(jid, { text: 'Belum ada sewa.' }, { quoted: m });
        return;
      }
      let text = '*📋 Daftar Sewa*\n\n';
      for (const s of entries) {
        const active = s.permanent || (s.until && s.until > Date.now());
        text += `${active ? '✅' : '❌'} ${s.gid}\n   Buyer: ${s.buyer || '-'}\n   ${formatUntil(s.until, s.permanent)}\n\n`;
      }
      await sock.sendMessage(jid, { text }, { quoted: m });
      return;
    }

    if (sub === 'del' || sub === 'hapus' || sub === 'off') {
      if (!isOwner) {
        await sock.sendMessage(jid, { text: 'Khusus owner.' }, { quoted: m });
        return;
      }
      if (!isGroup) {
        await sock.sendMessage(jid, { text: 'Jalankan di dalam grup.' }, { quoted: m });
        return;
      }
      await setGroupSewa(jid, null);
      await sock.sendMessage(jid, { text: '✅ Sewa grup ini dihapus.' }, { quoted: m });
      return;
    }

    if (sub === 'add' || sub === 'on') {
      if (!isOwner) {
        await sock.sendMessage(jid, { text: 'Khusus owner.' }, { quoted: m });
        return;
      }
      if (!isGroup) {
        await sock.sendMessage(jid, { text: 'Jalankan di dalam grup yang mau di-sewa.' }, { quoted: m });
        return;
      }
      const days = parseInt(args[1], 10);
      if (!Number.isFinite(days) || days < 1) {
        await sock.sendMessage(
          jid,
          { text: 'Contoh: *.sewabot add 30*\nOpsional mention/reply buyer.' },
          { quoted: m }
        );
        return;
      }

      let buyer = sender;
      const ctx = m.message?.extendedTextMessage?.contextInfo;
      if (ctx?.mentionedJid?.[0]) buyer = ctx.mentionedJid[0];
      else if (ctx?.participant && ctx?.quotedMessage) buyer = ctx.participant;

      const permanent = days >= 9999;
      const until = permanent ? 0 : Date.now() + days * 86400000;
      const existing = await getGroupSewa(jid);
      const mods = existing?.moderators || [];
      const buyerId = String(buyer).split('@')[0];
      if (!mods.map((x) => String(x).split('@')[0]).includes(buyerId)) {
        mods.push(buyerId);
      }

      await setGroupSewa(jid, {
        buyer: buyerId,
        until,
        permanent,
        moderators: mods,
        startedAt: Date.now(),
        days,
      });

      await sock.sendMessage(
        jid,
        {
          text:
            `✅ *Sewa aktif!*\n` +
            `Buyer/Mod: ${buyerId}\n` +
            `Durasi: ${permanent ? 'Permanent' : days + ' hari'}\n` +
            `Sisa: ${formatUntil(until, permanent)}\n\n` +
            `Moderator bisa pakai fitur admin grup (lihat *.menuadmin*).`,
        },
        { quoted: m }
      );
      return;
    }

    await sock.sendMessage(
      jid,
      { text: 'Subcommand: *info* | *add <hari>* | *del* | *list*' },
      { quoted: m }
    );
  },
};
