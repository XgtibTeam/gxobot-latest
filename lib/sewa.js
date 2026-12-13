/**
 * Sewa bot + moderator grup.
 * Data di database/sewa.json
 */
import { read, write } from './database.js';

export async function getSewaAll() {
  return read('sewa', { groups: {}, buyers: {} });
}

export async function saveSewa(data) {
  await write('sewa', data);
}

export async function getGroupSewa(gid) {
  const db = await getSewaAll();
  return db.groups[gid] || null;
}

export async function setGroupSewa(gid, data) {
  const db = await getSewaAll();
  if (data === null) delete db.groups[gid];
  else db.groups[gid] = { ...(db.groups[gid] || {}), ...data, gid };
  await saveSewa(db);
  return db.groups[gid] || null;
}

export async function isGroupSewaActive(gid) {
  const s = await getGroupSewa(gid);
  if (!s) return false;
  if (s.permanent) return true;
  return !!(s.until && s.until > Date.now());
}

export async function isModerator(gid, jid) {
  const s = await getGroupSewa(gid);
  if (!s) return false;
  const id = String(jid || '').split('@')[0];
  const mods = (s.moderators || []).map((x) => String(x).split('@')[0]);
  const buyer = String(s.buyer || '').split('@')[0];
  return mods.includes(id) || buyer === id;
}

export async function addModerator(gid, jid) {
  const s = (await getGroupSewa(gid)) || { moderators: [] };
  const id = String(jid).split('@')[0];
  const mods = new Set((s.moderators || []).map((x) => String(x).split('@')[0]));
  mods.add(id);
  return setGroupSewa(gid, { moderators: [...mods] });
}

export async function removeModerator(gid, jid) {
  const s = await getGroupSewa(gid);
  if (!s) return null;
  const id = String(jid).split('@')[0];
  const mods = (s.moderators || []).filter((x) => String(x).split('@')[0] !== id);
  return setGroupSewa(gid, { moderators: mods });
}

export function formatUntil(until, permanent) {
  if (permanent) return 'Permanent';
  if (!until) return '-';
  const left = until - Date.now();
  if (left <= 0) return 'Expired';
  const d = Math.floor(left / 86400000);
  const h = Math.floor((left % 86400000) / 3600000);
  return `${d}h ${h}j lagi`;
}
