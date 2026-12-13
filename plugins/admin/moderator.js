import {
  getGroupSewa,
  addModerator,
  removeModerator,
  isModerator,
  isGroupSewaActive,
} from '../../lib/sewa.js';

/**
 * Kelola moderator sewa bot di GC.
 * Buyer sewa + owner bisa add/del mod.
 * .moderator add @user
 * .moderator del @user
 * .moderator list
 */
export default {
  command: ['moderator', 'mod', 'mods'],
  category: 'admin',
  help: ['moderator add/del @user', 'moderator list'],
  premium: false,
  limit: false,
  group: true,
  async run({ sock, m, jid, sender, args, isOwner }) {
    const sub = (args[0] || 'list').toLowerCase();
    const active = await isGroupSewaActive(jid);
    const sewa = await getGroupSewa(jid);
    const senderId = String(sender).split('@')[0];
    const isBuyer = sewa && String(sewa.buyer || '').split('@')[0] === senderId;
    const canManage = isOwner || isBuyer;

    if (sub === 'list' || sub === 'cek') {
      if (!sewa) {
        await sock.sendMessage(jid, { text: 'Grup ini belum sewa bot.' }, { quoted: m });
        return;
      }
      const mods = sewa.moderators || [];
      let text = `*Moderator Sewa*\nBuyer: ${sewa.buyer || '-'}\nAktif: ${active ? 'Ya' : 'Tidak'}\n\n`;
      if (!mods.length) text += '_Belum ada moderator_';
      else mods.forEach((x, i) => { text += `${i + 1}. ${x}\n`; });
      await sock.sendMessage(jid, { text }, { quoted: m });
      return;
    }

    if (!canManage) {
      await sock.sendMessage(
        jid,
        { text: 'Hanya owner / buyer sewa yang bisa kelola moderator.' },
        { quoted: m }
      );
      return;
    }

    if (!active && !isOwner) {
      await sock.sendMessage(jid, { text: 'Sewa grup ini sudah habis.' }, { quoted: m });
      return;
    }

    const ctx = m.message?.extendedTextMessage?.contextInfo;
    let target = ctx?.mentionedJid?.[0];
    if (!target && ctx?.participant && ctx?.quotedMessage) target = ctx.participant;

    if (sub === 'add' || sub === 'tambah') {
      if (!target) {
        await sock.sendMessage(jid, { text: 'Tag/reply user: *.moderator add @user*' }, { quoted: m });
        return;
      }
      await addModerator(jid, target);
      await sock.sendMessage(
        jid,
        { text: `✅ @${String(target).split('@')[0]} jadi moderator sewa.`, mentions: [target] },
        { quoted: m }
      );
      return;
    }

    if (sub === 'del' || sub === 'hapus' || sub === 'remove') {
      if (!target) {
        await sock.sendMessage(jid, { text: 'Tag/reply user: *.moderator del @user*' }, { quoted: m });
        return;
      }
      await removeModerator(jid, target);
      await sock.sendMessage(
        jid,
        { text: `✅ @${String(target).split('@')[0]} dihapus dari moderator.`, mentions: [target] },
        { quoted: m }
      );
      return;
    }

    await sock.sendMessage(
      jid,
      { text: 'Pakai: *.moderator list* | *add @user* | *del @user*' },
      { quoted: m }
    );
  },
};
