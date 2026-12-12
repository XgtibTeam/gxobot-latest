/**
 * Manager Jadibot — satu folder sesi per user, auto-restore, batas max.
 */
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  Browsers,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import qrcode from 'qrcode-terminal';
import config from '../config.js';
import { read, write } from './database.js';
import { handler } from '../handler.js';
import { trackSent } from './util.js';

const logger = pino({ level: 'silent' });
const BASE = config.jadibot?.sessionBase || './jadibot-sessions';
const MAX = config.jadibot?.maxBots || 5;

await fs.ensureDir(BASE);

export const activeBots = new Map();

function sessionPath(phone) {
  return path.join(BASE, phone.replace(/\D/g, ''));
}

export async function getJadibotMeta() {
  return read('jadibot', { bots: {} });
}

export async function saveJadibotMeta(data) {
  return write('jadibot', data);
}

export function countActive() {
  return activeBots.size;
}

export function listActive() {
  return [...activeBots.entries()].map(([phone, info]) => ({
    phone,
    ownerJid: info.ownerJid,
    uptime: Date.now() - info.startTime,
    prefix: info.prefix || '.',
    name: info.name || phone,
  }));
}

export async function startJadibot(phone, ownerJid, opts = {}) {
  phone = phone.replace(/\D/g, '');
  if (activeBots.has(phone)) throw new Error(`Bot ${phone} sudah aktif.`);
  if (activeBots.size >= MAX) throw new Error(`Batas jadibot tercapai (max ${MAX}).`);

  const dir = sessionPath(phone);
  await fs.ensureDir(dir);

  const { state, saveCreds } = await useMultiFileAuthState(dir);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger),
    },
    logger,
    browser: Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: false,
    syncFullHistory: false,
  });
  sock.isJadibot = true; // handler: pesan fromMe di jadibot diabaikan
  sock.botLabel = phone;
  trackSent(sock);

  sock.ev.on('creds.update', saveCreds);

  let resolved = false;
  let wasOpen = false;

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        reject(new Error('Timeout menunggu koneksi jadibot (2 menit).'));
      }
    }, 120000);

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr && opts.printQR) {
        console.log(chalk.cyan(`[jadibot ${phone}] QR:`));
        qrcode.generate(qr, { small: true });
      }

      if (qr && opts.pairCode && !sock.authState.creds.registered) {
        try {
          const code = await sock.requestPairingCode(phone);
          opts.onPairingCode?.(code);
        } catch (e) {
          console.error('[jadibot pairing]', e.message);
        }
      }

      if (connection === 'open') {
        clearTimeout(timeout);
        wasOpen = true;
        console.log(chalk.green(`[jadibot] ${phone} connected`));

        const meta = await getJadibotMeta();
        meta.bots[phone] = {
          phone,
          ownerJid,
          prefix: meta.bots[phone]?.prefix || '.',
          name: meta.bots[phone]?.name || phone,
          createdAt: meta.bots[phone]?.createdAt || Date.now(),
          lastActive: Date.now(),
        };
        await saveJadibotMeta(meta);

        activeBots.set(phone, {
          sock,
          startTime: Date.now(),
          ownerJid,
          prefix: meta.bots[phone].prefix,
          name: meta.bots[phone].name,
        });

        sock.ev.on('messages.upsert', async ({ messages, type }) => {
          if (type !== 'notify') return;
          for (const raw of messages) {
            if (!raw.message || raw.key.fromMe) continue;
            if (raw.key.remoteJid === 'status@broadcast') continue;
            try {
              await handler(sock, raw);
            } catch (e) {
              console.error(`[jadibot ${phone} handler]`, e.message);
            }
          }
        });

        if (!resolved) {
          resolved = true;
          resolve(sock);
        }
      }

      if (connection === 'close') {
        const code =
          lastDisconnect?.error instanceof Boom
            ? lastDisconnect.error.output?.statusCode
            : 0;
        const loggedOut = code === DisconnectReason.loggedOut;
        console.log(chalk.yellow(`[jadibot ${phone}] close (${code}) logout=${loggedOut}`));
        activeBots.delete(phone);

        try {
          if (opts.mainSock && ownerJid && (wasOpen || loggedOut)) {
            await opts.mainSock.sendMessage(ownerJid, {
              text: `⚠️ Jadibot *${phone}* terputus.${loggedOut ? ' (Logged out — perlu scan ulang)' : ' Mencoba reconnect...'}`,
            });
          }
        } catch { /* ignore */ }

        const retry = () =>
          startJadibot(phone, ownerJid, { ...opts, printQR: false, pairCode: false });

        if (loggedOut) {
          if (!resolved) {
            resolved = true;
            clearTimeout(timeout);
            reject(new Error('Logged out / pairing ditolak.'));
          }
        } else if (!resolved && code === DisconnectReason.restartRequired) {
          // Setelah kode pairing dimasukkan, WA minta restart (515) — itu normal.
          // Sambungkan ulang & teruskan hasilnya ke pemanggil awal.
          resolved = true;
          clearTimeout(timeout);
          setTimeout(() => retry().then(resolve, reject), 2000);
        } else if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          reject(new Error(`Koneksi ditutup (${code})`));
        } else if (wasOpen) {
          setTimeout(() => retry().catch(() => {}), 5000);
        }
      }
    });
  });
}

export async function stopJadibot(phone) {
  phone = phone.replace(/\D/g, '');
  const info = activeBots.get(phone);
  if (!info) throw new Error('Bot tidak aktif.');
  try {
    info.sock.end?.(undefined);
    info.sock.ws?.close?.();
  } catch { /* ignore */ }
  activeBots.delete(phone);
  return true;
}

export async function deleteJadibot(phone) {
  phone = phone.replace(/\D/g, '');
  if (activeBots.has(phone)) await stopJadibot(phone);
  await fs.remove(sessionPath(phone)).catch(() => {});
  const meta = await getJadibotMeta();
  delete meta.bots[phone];
  await saveJadibotMeta(meta);
  return true;
}

export async function restoreAllJadibots(mainSock) {
  const meta = await getJadibotMeta();
  const phones = Object.keys(meta.bots || {});
  console.log(chalk.cyan(`[jadibot] restore ${phones.length} sesi...`));
  for (const phone of phones) {
    if (activeBots.size >= MAX) break;
    const ownerJid = meta.bots[phone].ownerJid;
    if (!(await fs.pathExists(path.join(sessionPath(phone), 'creds.json')))) continue;
    try {
      await startJadibot(phone, ownerJid, { mainSock, printQR: false });
    } catch (e) {
      console.warn(chalk.yellow(`[jadibot] gagal restore ${phone}:`), e.message);
    }
  }
}

export async function setBotPrefix(phone, prefix) {
  phone = phone.replace(/\D/g, '');
  const meta = await getJadibotMeta();
  if (!meta.bots[phone]) throw new Error('Bot tidak terdaftar.');
  meta.bots[phone].prefix = prefix;
  await saveJadibotMeta(meta);
  const active = activeBots.get(phone);
  if (active) active.prefix = prefix;
  return true;
}

export async function setBotName(phone, name) {
  phone = phone.replace(/\D/g, '');
  const meta = await getJadibotMeta();
  if (!meta.bots[phone]) throw new Error('Bot tidak terdaftar.');
  meta.bots[phone].name = name;
  await saveJadibotMeta(meta);
  const active = activeBots.get(phone);
  if (active) {
    active.name = name;
    try { await active.sock.updateProfileName(name); } catch { /* ignore */ }
  }
  return true;
}

export async function broadcastToJadibots(text) {
  let ok = 0;
  for (const [, info] of activeBots) {
    try {
      await info.sock.sendMessage(info.ownerJid, { text });
      ok++;
    } catch { /* ignore */ }
  }
  return ok;
}
