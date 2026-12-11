import config from '../config.js';

export function cleanJid(jid) {
  return (jid || '').split('@')[0].split(':')[0];
}

export function isOwner(jid) {
  const num = cleanJid(jid);
  return config.owner.some((o) => cleanJid(o) === num);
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
  const mention = m?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
  if (mention) return mention;
  const num = (text || '').replace(/\D/g, '');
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
