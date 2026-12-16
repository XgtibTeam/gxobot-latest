/**
 * Helper menfess / songfess
 */
import { normalizeNumber, cleanJid } from './util.js';
import { read, write } from './database.js';
import config from '../config.js';

export function toWaJid(input) {
  const n = normalizeNumber(input);
  if (n.length < 10 || n.length > 15) return null;
  return n + '@s.whatsapp.net';
}

export function parseMenfessArgs(q) {
  // format: nomor|nama|pesan
  const parts = String(q || '').split('|').map((s) => s.trim());
  if (parts.length < 3) return null;
  const [nomor, nama, ...rest] = parts;
  const pesan = rest.join('|').trim();
  if (!nomor || !nama || !pesan) return null;
  const jid = toWaJid(nomor);
  if (!jid) return null;
  return { jid, nomor: normalizeNumber(nomor), nama: nama.slice(0, 32), pesan: pesan.slice(0, 1500) };
}

export function parseSongfessArgs(q) {
  // format: nomor|nama|lagu|pesan  ATAU  nomor|nama|lagu
  const parts = String(q || '').split('|').map((s) => s.trim());
  if (parts.length < 3) return null;
  const nomor = parts[0];
  const nama = parts[1];
  let lagu, pesan;
  if (parts.length === 3) {
    lagu = parts[2];
    pesan = '';
  } else {
    lagu = parts[2];
    pesan = parts.slice(3).join('|').trim();
  }
  const jid = toWaJid(nomor);
  if (!jid || !nama || !lagu) return null;
  return {
    jid,
    nomor: normalizeNumber(nomor),
    nama: nama.slice(0, 32),
    lagu: lagu.slice(0, 120),
    pesan: (pesan || '').slice(0, 1000),
  };
}

export async function logMenfess(entry) {
  const db = await read('menfess', { logs: [] });
  db.logs.push({ ...entry, at: Date.now() });
  if (db.logs.length > 500) db.logs = db.logs.slice(-500);
  await write('menfess', db);
}

export function menfessFooter() {
  return (config.menfess && config.menfess.footer) || `Via ${config.botName || 'Bot'}`;
}
