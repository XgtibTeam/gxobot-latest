/**
 * Handler utama: parse prefix, cek owner/premium/limit/ban/cooldown, jalankan plugin.
 */
import {
  normalizeMessageContent,
  getContentType,
  isLidUser,
} from '@whiskeysockets/baileys';
import chalk from 'chalk';
import config from './config.js';
import { plugins, pluginList } from './lib/loader.js';
import { getUser, saveUser, checkCooldown, setCooldown } from './lib/database.js';
import { ensureLimit, useLimit, isPremium } from './lib/limit.js';
import { isBanned, banLeft } from './lib/ban.js';
import { isOwner, cleanJid, resolveJid, isSentByBot } from './lib/util.js';
import { logMessage } from './lib/logger.js';

// tipe pesan "sistem" yang tidak perlu diproses / dilog
const IGNORE_TYPES = new Set([
  'protocolMessage',
  'senderKeyDistributionMessage',
  'reactionMessage',
  'pollUpdateMessage',
  'messageContextInfo',
  'encReactionMessage',
]);

export async function handler(sock, m) {
  try {
    if (!m?.message) return;

    const fromMe = !!m.key.fromMe;
    // abaikan pesan yang dikirim bot sendiri (anti-loop)
    if (fromMe && (sock.isJadibot || isSentByBot(m.key.id))) return;

    // buka pembungkus (ephemeral / viewOnce / documentWithCaption, dll)
    const content = normalizeMessageContent(m.message) || {};
    const msgType = getContentType(content) || 'unknown';
    if (IGNORE_TYPES.has(msgType)) return;

    const jid = m.key.remoteJid;
    if (!jid || jid === 'status@broadcast' || jid.endsWith('@broadcast') || jid.endsWith('@newsletter')) return;

    const isGroup = jid.endsWith('@g.us');

    // ---- siapa pengirimnya? (PN ←→ LID di Baileys v7) ----
    const rawSender = fromMe ? sock.user?.id : isGroup ? m.key.participant : jid;
    const altSender = fromMe ? null : isGroup ? m.key.participantAlt : m.key.remoteJidAlt;
    const sender = await resolveJid(sock, rawSender, altSender);
    const owner = fromMe || isOwner(sender, [rawSender, altSender]);
    const pushName = (fromMe ? sock.user?.name || config.ownerName : m.pushName) || 'User';

    // ---- shim m.quoted (dipakai parseTarget, dll) ----
    const ctxInfo = content[msgType]?.contextInfo;
    if (ctxInfo?.quotedMessage) {
      m.quoted = {
        id: ctxInfo.stanzaId,
        sender: await resolveJid(sock, ctxInfo.participant || (isGroup ? undefined : jid)),
        message: ctxInfo.quotedMessage,
      };
    }

    const text =
      content.conversation ||
      content.extendedTextMessage?.text ||
      content.imageMessage?.caption ||
      content.videoMessage?.caption ||
      content.documentMessage?.caption ||
      '';

    // ---- owner no-prefix: > eval  dan  $ shell ----
    if (owner && text) {
      // > kode JS  (contoh: > m.reply('anjay')  atau  > 1+1)
      if (text.startsWith('>')) {
        const code = text.slice(1).trim();
        if (code) {
          try {
            // helper biar user bisa m.reply(...)
            m.reply = async (t) => sock.sendMessage(jid, { text: String(t) }, { quoted: m });
            const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
            const fn = new AsyncFunction(
              'sock', 'm', 'jid', 'sender', 'isGroup', 'config', 'console',
              `return (async () => { ${code.includes('return') || code.includes('await') ? code : 'return (' + code + ')' } })()`
            );
            const result = await fn(sock, m, jid, sender, isGroup, config, console);
            if (result !== undefined) {
              const out = typeof result === 'string' ? result : JSON.stringify(result, null, 2);
              await sock.sendMessage(jid, { text: '```\n' + String(out).slice(0, 3500) + '\n```' }, { quoted: m });
            }
          } catch (e) {
            await sock.sendMessage(jid, { text: 'Eval error:\n```\n' + (e.stack || e.message).slice(0, 2000) + '\n```' }, { quoted: m });
          }
        }
        return;
      }
      // $ shell command tanpa prefix (contoh: $ ls -la)
      if (text.startsWith('$') && !text.startsWith('$.')) {
        const cmd = text.slice(1).trim();
        if (cmd) {
          try {
            const { exec } = await import('child_process');
            const { promisify } = await import('util');
            const execAsync = promisify(exec);
            const banned = ['rm -rf /', 'mkfs', 'dd if=', 'shutdown', 'reboot', ':(){', 'mkfs.'];
            if (banned.some((b) => cmd.includes(b))) {
              await sock.sendMessage(jid, { text: 'Command diblokir.' }, { quoted: m });
              return;
            }
            const { stdout, stderr } = await execAsync(cmd, { timeout: 30000, maxBuffer: 1024 * 1024 });
            await sock.sendMessage(jid, { text: '```\n' + (stdout || stderr || '(kosong)').slice(0, 3500) + '\n```' }, { quoted: m });
          } catch (e) {
            await sock.sendMessage(jid, { text: '```\n' + (e.stderr || e.message).slice(0, 2000) + '\n```' }, { quoted: m });
          }
        }
        return;
      }
    }

    // ---- parse command ----
    const prefixList = Array.isArray(config.prefix) ? config.prefix : [config.prefix];
    const usedPrefix = text ? prefixList.find((p) => text.startsWith(p)) : null;

    let body = '';
    let args = [];
    let command = '';
    let q = '';
    let plugin = null;
    if (usedPrefix) {
      body = text.slice(usedPrefix.length).trim();
      args = body.split(/\s+/);
      command = (args.shift() || '').toLowerCase();
      q = args.join(' ').trim();
      plugin = command ? plugins.get(command) : null;
    }

    // ---- log di terminal ----
    await logMessage({
      sock, jid, isGroup, sender, pushName, msgType, text,
      command: command || null, found: !!plugin, owner, fromMe,
    });

    // ---- non-command: anonymous relay + sambutan ----
    if (!usedPrefix || !command || !plugin) {
      try {
        // 1) Anonymous: teruskan pesan ke partner
        if (!isGroup && text && !fromMe) {
          const { getPartnerJid, getState } = await import('./lib/anonymous.js');
          const st = await getState(sender);
          if (st.status === 'chatting') {
            const partnerJid = await getPartnerJid(sender);
            if (partnerJid) {
              // teruskan teks / media sederhana
              if (content.imageMessage) {
                const { downloadMedia } = await import('./lib/sticker.js');
                const buf = await downloadMedia(sock, { key: m.key, message: content });
                if (buf) {
                  await sock.sendMessage(partnerJid, {
                    image: buf,
                    caption: content.imageMessage.caption || undefined,
                  });
                } else {
                  await sock.sendMessage(partnerJid, { text: text || '[gambar]' });
                }
              } else if (content.stickerMessage) {
                const { downloadMedia } = await import('./lib/sticker.js');
                const buf = await downloadMedia(sock, { key: m.key, message: content });
                if (buf) await sock.sendMessage(partnerJid, { sticker: buf });
                else await sock.sendMessage(partnerJid, { text: '[sticker]' });
              } else if (content.audioMessage) {
                const { downloadMedia } = await import('./lib/sticker.js');
                const buf = await downloadMedia(sock, { key: m.key, message: content });
                if (buf) {
                  await sock.sendMessage(partnerJid, {
                    audio: buf,
                    mimetype: content.audioMessage.mimetype || 'audio/ogg; codecs=opus',
                    ptt: !!content.audioMessage.ptt,
                  });
                }
              } else if (text) {
                await sock.sendMessage(partnerJid, { text });
              }
              return;
            }
          }
        }

        // 2) Sambutan bot (private, tanpa prefix, sekali per cooldown)
        if (!isGroup && !fromMe && text && text.trim().length > 0) {
          // skip kalau mirip command tanpa prefix yang kita kenal
          const { shouldSambutan, markSambutan, buildSambutanText } = await import('./lib/sambutan.js');
          if (await shouldSambutan(sender, isGroup)) {
            const greet = await buildSambutanText(pushName);
            await sock.sendMessage(jid, { text: greet }, { quoted: m });
            await markSambutan(sender);
          }
        }
      } catch (e) {
        console.error('[handler:noprefix]', e?.message || e);
      }
      return;
    }

    if (await isBanned(sender)) {
      const user = await getUser(sender);
      const left = banLeft(user);
      await sock.sendMessage(jid, {
        text: `${config.banMessage}\nSisa: ${left || '-'}`,
      }, { quoted: m });
      return;
    }

    if (plugin.owner && !owner) {
      if (isLidUser(sender)) {
        console.log(chalk.yellow(
          `[owner] Pengirim terbaca sebagai ${sender} (LID) dan belum cocok dengan config.owner.\n` +
          `        Kalau itu kamu: ketik .cekid lalu salin angkanya ke config.ownerLid.`
        ));
      }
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
    if (plugin.premium && !isPremium(user) && !owner) {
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
    if (remain > 0 && !owner) {
      await sock.sendMessage(jid, { text: `Tunggu ${remain} detik lagi ya~` }, { quoted: m });
      return;
    }

    if (plugin.limit && !owner && !isPremium(user)) {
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
      rawSender,
      altSender,
      isGroup,
      isOwner: owner,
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
