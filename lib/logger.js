/**
 * Log pesan masuk di terminal (berwarna RGB).
 */
import chalk from 'chalk';
import config from '../config.js';
import { cleanJid } from './util.js';

const groupNameCache = new Map(); // jid -> { name, exp }

async function groupName(sock, jid) {
  const hit = groupNameCache.get(jid);
  if (hit && hit.exp > Date.now()) return hit.name;
  let name = 'Grup ' + cleanJid(jid).slice(-6);
  let ttl = 5 * 60 * 1000; // gagal -> coba lagi 5 menit lagi
  try {
    const meta = await sock.groupMetadata(jid);
    if (meta?.subject) {
      name = meta.subject;
      ttl = 30 * 60 * 1000;
    }
  } catch { /* rate limit / bukan member */ }
  groupNameCache.set(jid, { name, exp: Date.now() + ttl });
  return name;
}

const TYPE_LABEL = {
  conversation: 'teks',
  extendedTextMessage: 'teks',
  imageMessage: 'gambar',
  videoMessage: 'video',
  audioMessage: 'audio',
  documentMessage: 'dokumen',
  stickerMessage: 'stiker',
  contactMessage: 'kontak',
  locationMessage: 'lokasi',
  pollCreationMessage: 'polling',
  buttonsResponseMessage: 'tombol',
  listResponseMessage: 'list',
};

function clock() {
  try {
    return new Date().toLocaleTimeString('id-ID', {
      timeZone: config.timezone || 'Asia/Jakarta',
      hour12: false,
    }).replace(/\./g, ':');
  } catch {
    return new Date().toLocaleTimeString('id-ID', { hour12: false });
  }
}

const c = {
  time: chalk.rgb(140, 140, 160),
  group: chalk.rgb(255, 170, 0).bold,
  priv: chalk.rgb(0, 200, 255).bold,
  name: chalk.rgb(120, 255, 160).bold,
  num: chalk.rgb(140, 140, 160),
  owner: chalk.rgb(255, 80, 200).bold,
  text: chalk.rgb(235, 235, 235),
  cmd: chalk.rgb(90, 255, 120).bold,
  unknown: chalk.rgb(200, 200, 90),
  media: chalk.rgb(180, 140, 255),
  dim: chalk.rgb(90, 90, 110),
};

export async function logMessage({ sock, jid, isGroup, sender, pushName, msgType, text, command, found, owner, fromMe }) {
  try {
    const where = isGroup
      ? c.group('GRUP') + c.dim(' › ') + c.text(await groupName(sock, jid))
      : c.priv('PRIVATE');

    const who =
      c.name(pushName || 'User') +
      ' ' + c.num(`(${cleanJid(sender)})`) +
      (owner ? ' ' + c.owner('👑 OWNER') : '') +
      (fromMe ? ' ' + c.owner('[dari HP bot]') : '');

    const label = TYPE_LABEL[msgType] || msgType || 'pesan';
    let body;
    if (text) {
      const preview = text.replace(/\s*\n\s*/g, ' ⏎ ');
      const short = preview.length > 140 ? preview.slice(0, 140) + '…' : preview;
      body = c.text(short);
    } else {
      body = c.media(`[${label}]`);
    }

    let tag = '';
    if (command) tag = found ? c.cmd(`  ⚡ ${command}`) : c.unknown(`  ? ${command} (tidak ada)`);

    console.log(
      c.time(`[${clock()}]`) + ' ' + where + '\n' +
      c.dim('  ├ ') + who + '\n' +
      c.dim('  └ ') + body + tag
    );
  } catch {
    /* logging tidak boleh bikin bot error */
  }
}

export function logInfo(msg) {
  console.log(c.time(`[${clock()}]`) + ' ' + chalk.rgb(100, 200, 255)('ℹ ') + msg);
}
