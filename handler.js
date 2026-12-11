/**
 * Handler utama: parse prefix, cek owner/premium/limit/ban/cooldown, jalankan plugin.
 */
import config from './config.js';
import { plugins, pluginList } from './lib/loader.js';
import { getUser, saveUser, checkCooldown, setCooldown } from './lib/database.js';
import { ensureLimit, useLimit, isPremium } from './lib/limit.js';
import { isBanned, banLeft } from './lib/ban.js';
import { isOwner, cleanJid } from './lib/util.js';
import chalk from 'chalk';

export async function handler(sock, m) {
  try {
    if (!m || !m.message || m.key.fromMe) return;

    let text =
      m.message.conversation ||
      m.message.extendedTextMessage?.text ||
      m.message.imageMessage?.caption ||
      m.message.videoMessage?.caption ||
      m.message.documentMessage?.caption ||
      '';

    if (!text) return;

    const jid = m.key.remoteJid;
    const sender = m.key.participant || m.key.remoteJid;
    const isGroup = jid.endsWith('@g.us');
    const pushName = m.pushName || 'User';

    const prefixList = Array.isArray(config.prefix) ? config.prefix : [config.prefix];
    const usedPrefix = prefixList.find((p) => text.startsWith(p));
    if (!usedPrefix) return;

    const body = text.slice(usedPrefix.length).trim();
    const args = body.split(/\s+/);
    const command = (args.shift() || '').toLowerCase();
    const q = args.join(' ').trim();

    if (!command) return;

    const plugin = plugins.get(command);
    if (!plugin) return;

    if (await isBanned(sender)) {
      const user = await getUser(sender);
      const left = banLeft(user);
      await sock.sendMessage(jid, {
        text: `${config.banMessage}\nSisa: ${left || '-'}`,
      }, { quoted: m });
      return;
    }

    if (plugin.owner && !isOwner(sender)) {
      await sock.sendMessage(jid, { text: 'Fitur ini khusus owner ya.' }, { quoted: m });
      return;
    }

    if (plugin.group && !isGroup) {
      await sock.sendMessage(jid, { text: 'Fitur ini cuma bisa di grup.' }, { quoted: m });
      return;
    }

    if (plugin.private && isGroup) {
      await sock.sendMessage(jid, { text: 'Fitur ini cuma bisa di private chat.' }, { quoted: m });
      return;
    }

    const user = await ensureLimit(sender);
    if (plugin.premium && !isPremium(user) && !isOwner(sender)) {
      await sock.sendMessage(jid, {
        text: `Fitur *${command}* khusus premium.\nKetik *.premium* buat info langganan.`,
      }, { quoted: m });
      return;
    }

    const cdKey = `${command}:${cleanJid(sender)}`;
    let cdSec = plugin.cooldown ?? config.cooldown.default;
    if (isPremium(user) && (plugin.category === 'game' || plugin.category === 'rpg')) {
      cdSec = Math.min(cdSec, 2);
    }
    const remain = checkCooldown(cdKey);
    if (remain > 0 && !isOwner(sender)) {
      await sock.sendMessage(jid, { text: `Tunggu ${remain} detik lagi ya~` }, { quoted: m });
      return;
    }

    if (plugin.limit && !isOwner(sender) && !isPremium(user)) {
      const { ok, remaining } = await useLimit(sender, 1);
      if (!ok) {
        await sock.sendMessage(jid, {
          text: `Limit harian kamu habis (${remaining}).\nUpgrade premium biar bebas limit!`,
        }, { quoted: m });
        return;
      }
    }

    if (pushName && user.name !== pushName) {
      await saveUser(sender, { name: pushName });
    }

    if (cdSec > 0) setCooldown(cdKey, cdSec);

    const ctx = {
      sock,
      m,
      jid,
      sender,
      isGroup,
      isOwner: isOwner(sender),
      isPremium: isPremium(user),
      user,
      command,
      args,
      q,
      text: body,
      prefix: usedPrefix,
      plugin,
      plugins: pluginList,
    };

    try {
      await plugin.run(ctx);
    } catch (err) {
      console.error(chalk.red(`[plugin:${command}]`), err);
      await sock.sendMessage(jid, {
        text: `Waduh, fitur *${command}* error:\n\`\`\`${err.message}\`\`\``,
      }, { quoted: m }).catch(() => {});
    }
  } catch (e) {
    console.error(chalk.red('[handler]'), e);
  }
}
