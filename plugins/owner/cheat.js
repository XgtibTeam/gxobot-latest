import { getUser, saveUser, getAllUsers } from '../../lib/database.js';
import { addMoney, addExp, formatMoney } from '../../lib/rpg.js';
import { cleanJid } from '../../lib/util.js';

/**
 * Cheat owner — semua tersedia lewat .cheat (menu) atau .cheat <aksi>
 *
 * .cheat                      → menu lengkap
 * .cheat money [n] [@user]
 * .cheat exp [n]
 * .cheat level [n]
 * .cheat limit [n]
 * .cheat inv <item> [qty]
 * .cheat win [@user]          → paket naikin biar atas leaderboard
 * .cheat reset [@user]
 * .cheat allmoney [n]
 */
export default {
  command: ['cheat', 'cheats'],
  category: 'owner',
  help: ['cheat — menu semua cheat owner', 'cheat money/exp/level/limit/win/reset'],
  premium: false,
  limit: false,
  owner: true,
  async run({ sock, m, jid, sender, args, prefix }) {
    const p = prefix || '.';

    // resolve target: mention > reply > self
    const ctx = m.message?.extendedTextMessage?.contextInfo;
    let target = sender;
    if (ctx?.mentionedJid?.[0]) target = ctx.mentionedJid[0];
    else if (ctx?.participant && ctx?.quotedMessage) target = ctx.participant;

    const action = (args[0] || '').toLowerCase();

    // ===== MENU (.cheat doang) =====
    if (!action) {
      const text =
        `*🛠️ CHEAT OWNER*\n` +
        `_Target default = kamu. Tag/reply buat user lain._\n\n` +
        `*Ekonomi & RPG*\n` +
        `• ${p}cheat money [jumlah] — default +1.000.000\n` +
        `• ${p}cheat exp [jumlah] — default +50.000\n` +
        `• ${p}cheat level [angka] — default 100\n` +
        `• ${p}cheat limit [angka] — default 9999\n` +
        `• ${p}cheat inv <item> [qty] — kasih item\n\n` +
        `*Leaderboard*\n` +
        `• ${p}cheat win — paket top: money+level+exp\n` +
        `• ${p}cheat allmoney [n] — kasih uang ke SEMUA user\n\n` +
        `*Reset*\n` +
        `• ${p}cheat reset — reset money/exp/level/inv\n\n` +
        `*Contoh*\n` +
        `• ${p}cheat money\n` +
        `• ${p}cheat money 500000 @user\n` +
        `• ${p}cheat win\n` +
        `• reply orang + ${p}cheat level 50`;
      await sock.sendMessage(jid, { text }, { quoted: m });
      return;
    }

    const u = await getUser(target);
    const name = u.name || cleanJid(target) || String(target).split('@')[0];

    // ===== MONEY =====
    if (action === 'money' || action === 'uang' || action === 'cash') {
      const amount = Number.isFinite(parseInt(args[1], 10))
        ? parseInt(args[1], 10)
        : 1_000_000;
      await addMoney(target, amount);
      const after = await getUser(target);
      await sock.sendMessage(
        jid,
        {
          text:
            `✅ *Cheat money* → ${name}\n` +
            `${amount >= 0 ? '+' : ''}${formatMoney(amount)}\n` +
            `Saldo: ${formatMoney(after.money)}`,
        },
        { quoted: m }
      );
      return;
    }

    // ===== EXP =====
    if (action === 'exp' || action === 'xp') {
      const amount = Number.isFinite(parseInt(args[1], 10))
        ? parseInt(args[1], 10)
        : 50_000;
      const res = await addExp(target, amount);
      await sock.sendMessage(
        jid,
        {
          text:
            `✅ *Cheat EXP* → ${name}\n+${amount} EXP` +
            (res?.leveled ? `\n🎉 Level up → ${res.newLevel}` : ''),
        },
        { quoted: m }
      );
      return;
    }

    // ===== LEVEL =====
    if (action === 'level' || action === 'lv' || action === 'lvl') {
      const lv = Number.isFinite(parseInt(args[1], 10))
        ? Math.max(1, parseInt(args[1], 10))
        : 100;
      await saveUser(target, { level: lv, exp: 0 });
      await sock.sendMessage(
        jid,
        { text: `✅ *${name}* level → *${lv}*` },
        { quoted: m }
      );
      return;
    }

    // ===== LIMIT =====
    if (action === 'limit') {
      const n = Number.isFinite(parseInt(args[1], 10))
        ? parseInt(args[1], 10)
        : 9999;
      await saveUser(target, { limit: n });
      await sock.sendMessage(
        jid,
        { text: `✅ Limit *${name}* → ${n}` },
        { quoted: m }
      );
      return;
    }

    // ===== INVENTORY =====
    if (action === 'inv' || action === 'item') {
      const item = (args[1] || '').toLowerCase();
      const qty = Number.isFinite(parseInt(args[2], 10))
        ? parseInt(args[2], 10)
        : 1;
      if (!item) {
        await sock.sendMessage(
          jid,
          { text: `Contoh: ${p}cheat inv potion 10\nItem: potion, sword, iron_sword, pickaxe, bait, energy` },
          { quoted: m }
        );
        return;
      }
      const cur = await getUser(target);
      const inv = { ...(cur.inventory || {}) };
      inv[item] = (inv[item] || 0) + qty;
      if (inv[item] <= 0) delete inv[item];
      await saveUser(target, { inventory: inv });
      await sock.sendMessage(
        jid,
        { text: `✅ Inv *${name}*: ${item} ${qty >= 0 ? '+' : ''}${qty} (total ${inv[item] || 0})` },
        { quoted: m }
      );
      return;
    }

    // ===== WIN paket leaderboard =====
    if (action === 'win' || action === 'god' || action === 'top') {
      await addMoney(target, 5_000_000);
      await saveUser(target, { level: 100, exp: 99999 });
      const after = await getUser(target);
      // pastikan level 100
      await saveUser(target, { level: Math.max(after.level || 1, 100), exp: Math.max(after.exp || 0, 99999) });
      const final = await getUser(target);
      await sock.sendMessage(
        jid,
        {
          text:
            `👑 *Cheat WIN* → ${name}\n` +
            `Level: ${final.level}\n` +
            `EXP: ${final.exp}\n` +
            `Uang: ${formatMoney(final.money)}\n` +
            `_Cek ${p}rank_`,
        },
        { quoted: m }
      );
      return;
    }

    // ===== RESET =====
    if (action === 'reset') {
      await saveUser(target, {
        money: 0,
        exp: 0,
        level: 1,
        inventory: {},
        lastDaily: 0,
      });
      await sock.sendMessage(
        jid,
        { text: `✅ Stats *${name}* di-reset.` },
        { quoted: m }
      );
      return;
    }

    // ===== ALL MONEY =====
    if (action === 'allmoney') {
      const amount = Number.isFinite(parseInt(args[1], 10))
        ? parseInt(args[1], 10)
        : 10_000;
      const all = await getAllUsers();
      let n = 0;
      for (const id of Object.keys(all)) {
        await addMoney(all[id].jid || id, amount);
        n++;
      }
      await sock.sendMessage(
        jid,
        { text: `✅ +${formatMoney(amount)} ke *${n}* user.` },
        { quoted: m }
      );
      return;
    }

    await sock.sendMessage(
      jid,
      {
        text:
          `Aksi *${action}* tidak dikenal.\n` +
          `Ketik *${p}cheat* untuk lihat semua cheat.`,
      },
      { quoted: m }
    );
  },
};
