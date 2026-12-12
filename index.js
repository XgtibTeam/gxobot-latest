/**
 * Entry point GxoBot (Vorie Bot) — koneksi lewat PAIRING CODE (tanpa QR)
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
import readline from 'readline/promises';
import fs from 'fs-extra';
import chalk from 'chalk';
import config from './config.js';
import { printBanner, rgb } from './lib/banner.js';
import { loadPlugins } from './lib/loader.js';
import { handler } from './handler.js';
import { startOrderWatcher } from './lib/jualan-watch.js';
import { restoreAllJadibots } from './lib/jadibot.js';
import { normalizeNumber, trackSent } from './lib/util.js';

await fs.ensureDir(config.sessionDir);
await fs.ensureDir(config.databaseDir);
await fs.ensureDir(config.tempDir);
await fs.ensureDir('./plugins');

const logger = pino({ level: 'silent' });

// jangan sampai bot mati gara-gara error yang tidak tertangkap
process.on('unhandledRejection', (e) => console.error(chalk.red('[unhandledRejection]'), e?.message || e));
process.on('uncaughtException', (e) => console.error(chalk.red('[uncaughtException]'), e?.message || e));

// ---------- nomor untuk pairing ----------
let pairingNumber = '';

async function getPairingNumber() {
  if (pairingNumber) return pairingNumber;

  const fromConfig = normalizeNumber(config.pairingNumber);
  if (fromConfig.length >= 10) return (pairingNumber = fromConfig);

  if (process.stdin.isTTY) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      for (;;) {
        const ans = await rl.question(
          chalk.cyan('\n📱 Masukkan nomor WhatsApp bot (contoh 6281234567890): ')
        );
        const num = normalizeNumber(ans);
        if (num.length >= 10 && num.length <= 15) {
          pairingNumber = num;
          return num;
        }
        console.log(chalk.red('Nomor tidak valid. Pakai kode negara, tanpa + / spasi.'));
      }
    } finally {
      rl.close();
    }
  }

  const fallback = normalizeNumber([].concat(config.owner || [])[0]);
  if (fallback.length >= 10) {
    console.log(chalk.yellow(`[pairing] stdin tidak interaktif — pakai nomor owner (${fallback}). Isi config.pairingNumber kalau beda.`));
    return (pairingNumber = fallback);
  }
  throw new Error('Isi config.pairingNumber (nomor WA bot) lalu jalankan ulang.');
}

function printPairingCode(code, number) {
  const pretty = code.match(/.{1,4}/g)?.join('-') || code;
  console.log('\n' + rgb('  ╔══════════════════════════════╗', 0));
  console.log(rgb('  ║', 0) + chalk.bold.rgb(255, 255, 255)(`   🔑  KODE PAIRING:  ${pretty}   `) + rgb('║', 200));
  console.log(rgb('  ╚══════════════════════════════╝', 200));
  console.log(chalk.gray(`  Nomor: ${number}`));
  console.log(chalk.gray('  WhatsApp → Perangkat tertaut → Tautkan perangkat → "Tautkan dengan nomor telepon" → masukkan kode.\n'));
}

// ---------- koneksi ----------
async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(config.sessionDir);
  const { version } = await fetchLatestBaileysVersion();

  const needPairing = !state.creds.registered;
  const number = needPairing ? await getPairingNumber() : '';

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
  trackSent(sock);

  sock.ev.on('creds.update', saveCreds);

  let pairingRequested = false;

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    // Event `qr` = socket sudah siap. Di sini kita minta pairing code, QR diabaikan.
    if (qr && needPairing && !sock.authState.creds.registered && !pairingRequested) {
      pairingRequested = true;
      try {
        const code = await sock.requestPairingCode(number);
        printPairingCode(code, number);
      } catch (e) {
        pairingRequested = false; // coba lagi di event berikutnya
        console.error(chalk.red('[pairing] gagal minta kode:'), e.message);
      }
    }

    if (connection === 'connecting' && !needPairing) {
      console.log(chalk.gray('[…] Menghubungkan ke WhatsApp...'));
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

      console.log(chalk.yellow(`[!] Koneksi putus (${statusCode || '?'}).`));

      if (statusCode === DisconnectReason.loggedOut) {
        console.log(chalk.red('[x] Logged out. Session dihapus otomatis, minta pairing code baru...'));
        await fs.emptyDir(config.sessionDir).catch(() => {});
        setTimeout(() => startBot(), 3000);
      } else if (statusCode === DisconnectReason.connectionReplaced) {
        console.log(chalk.red('[x] Sesi dipakai di tempat lain (connection replaced). Matikan instance lain lalu jalankan ulang.'));
      } else {
        setTimeout(() => startBot(), 3000);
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

printBanner();
await loadPlugins();
console.log(chalk.blue(`🚀 ${config.botName} starting...\n`));
await startBot();
