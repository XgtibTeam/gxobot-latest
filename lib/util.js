import { jidNormalizedUser, isLidUser, isPnUser } from '@whiskeysockets/baileys';
import config from '../config.js';

/** Ambil angka saja dari JID: "6281:12@s.whatsapp.net" -> "6281" */
export function cleanJid(jid) {
  return (jid || '').split('@')[0].split(':')[0];
}

/** Normalisasi nomor dari config: buang +, spasi, strip; "08xx" -> "628xx" */
export function normalizeNumber(v) {
  let n = String(v || '').split('@')[0].split(':')[0].replace(/\D/g, '');
  if (n.startsWith('0')) n = '62' + n.slice(1);
  return n;
}

function ownerNumbers() {
  return [].concat(config.owner || []).map(normalizeNumber).filter(Boolean);
}

// Opsional: kalau WA kamu kirim ID bentuk @lid dan belum bisa dipetakan ke nomor,
// isi config.ownerLid = ['1234567890123'] (lihat .cekid di chat).
function ownerLids() {
  return [].concat(config.ownerLid || []).map(cleanJid).filter(Boolean);
}

/**
 * Cek owner. Boleh kirim beberapa ID sekaligus (PN, LID, alt) — salah satu cocok = owner.
 */
export function isOwner(jid, extraIds = []) {
  const ids = [jid, ...extraIds].filter(Boolean).map(cleanJid);
  const nums = ownerNumbers();
  const lids = ownerLids();
  return ids.some((id) => nums.includes(id) || lids.includes(id));
}

// ---- Resolusi LID -> nomor (Baileys v7 sering kirim sender bentuk 12345@lid) ----
const lidCache = new Map();

export async function resolveJid(sock, jid, altJid) {
  if (!jid) return jid;
  const norm = jidNormalizedUser(jid);
  if (!isLidUser(norm)) return norm;

  if (altJid && isPnUser(altJid)) {
    const pn = jidNormalizedUser(altJid);
    lidCache.set(norm, pn);
    return pn;
  }
  if (lidCache.has(norm)) return lidCache.get(norm);

  try {
    const pn = await sock?.signalRepository?.lidMapping?.getPNForLID(norm);
    if (pn) {
      const out = jidNormalizedUser(pn);
      lidCache.set(norm, out);
      return out;
    }
  } catch { /* belum ada mapping */ }
  return norm; // belum bisa dipetakan -> tetap LID
}

// ---- Catat ID pesan yang dikirim bot sendiri (cegah bot membalas pesannya sendiri) ----
const sentIds = new Map();

export function trackSent(sock) {
  if (sock.__sentTracked) return sock;
  sock.__sentTracked = true;
  const orig = sock.sendMessage.bind(sock);
  sock.sendMessage = async (...args) => {
    const res = await orig(...args);
    const id = res?.key?.id;
    if (id) {
      sentIds.set(id, Date.now());
      if (sentIds.size > 500) {
        const cutoff = Date.now() - 10 * 60 * 1000;
        for (const [k, t] of sentIds) if (t < cutoff) sentIds.delete(k);
      }
    }
    return res;
  };
  return sock;
}

export function isSentByBot(id) {
  return !!id && sentIds.has(id);
}

export function formatMoney(n) {
  return 'Rp' + Number(n || 0).toLocaleString('id-ID');
}

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function parseTarget(text, m) {
  if (m?.quoted?.sender) return m.quoted.sender;
  const ctx = m?.message?.extendedTextMessage?.contextInfo;
  const mention = ctx?.mentionedJid?.[0];
  if (mention) return mention;
  if (ctx?.participant && ctx?.quotedMessage) return ctx.participant;
  const num = normalizeNumber(text);
  if (num.length >= 10) return num + '@s.whatsapp.net';
  return null;
}

export function runtime(seconds) {
  seconds = Number(seconds);
  const d = Math.floor(seconds / (3600 * 24));
  const h = Math.floor((seconds % (3600 * 24)) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${d ? d + ' hari ' : ''}${h ? h + ' jam ' : ''}${m ? m + ' menit ' : ''}${s} detik`;
}

export function escapeMd(text) {
  return String(text).replace(/[_*~`]/g, (c) => '\\' + c);
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
