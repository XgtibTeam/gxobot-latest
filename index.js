/**
 * Entry point Vorie Bot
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
import qrcode from 'qrcode-terminal';
import fs from 'fs-extra';
import chalk from 'chalk';
import config from './config.js';
import { loadPlugins } from './lib/loader.js';
import { handler } from './handler.js';
import { startOrderWatcher } from './lib/jualan-watch.js';
import { restoreAllJadibots } from './lib/jadibot.js';

await fs.ensureDir(config.sessionDir);
await fs.ensureDir(config.databaseDir);
await fs.ensureDir(config.tempDir);
await fs.ensureDir('./plugins');

const logger = pino({ level: 'silent' });

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(config.sessionDir);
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
    generateHighQualityLinkPreview: false,
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log(chalk.cyan('\n[QR] Scan QR berikut:\n'));
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'open') {
      console.log(chalk.green(`[✓] Terhubung sebagai ${sock.user?.id || 'unknown'}`));
      try {
        startOrderWatcher(sock, config.supabase?.pollIntervalMs || 15000);
      } catch (e) {
        console.warn(chalk.yellow('[jualan] watcher skip:'), e.message);
      }
      try {
        await restoreAllJadibots(sock);
      } catch (e) {
        console.warn(chalk.yellow('[jadibot] restore skip:'), e.message);
      }
    }

    if (connection === 'close') {
      const statusCode =
        lastDisconnect?.error instanceof Boom
          ? lastDisconnect.error.output?.statusCode
          : 0;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

      console.log(chalk.yellow(`[!] Koneksi putus (${statusCode}). Reconnect: ${shouldReconnect}`));

      if (shouldReconnect) {
        setTimeout(() => startBot(), 3000);
      } else {
        console.log(chalk.red('[x] Logged out. Hapus folder session lalu jalankan ulang.'));
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const raw of messages) {
      if (!raw.message) continue;
      if (raw.key.remoteJid === 'status@broadcast') continue;
      await handler(sock, raw);
    }
  });

  return sock;
}

await loadPlugins();
console.log(chalk.blue(`\n🚀 ${config.botName} starting...\n`));
await startBot();
