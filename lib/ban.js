import { getUser, saveUser } from './database.js';

export async function isBanned(jid) {
  const user = await getUser(jid);
  if (!user.banUntil) return false;
  if (user.banUntil > Date.now()) return true;
  user.banUntil = 0;
  await saveUser(jid, user);
  return false;
}

export async function banUser(jid, hours, reason = '') {
  const user = await getUser(jid);
  user.banUntil = Date.now() + hours * 60 * 60 * 1000;
  user.banReason = reason;
  await saveUser(jid, user);
  return user;
}

export async function unbanUser(jid) {
  const user = await getUser(jid);
  user.banUntil = 0;
  user.banReason = '';
  await saveUser(jid, user);
  return user;
}

export function banLeft(user) {
  if (!user.banUntil || user.banUntil < Date.now()) return null;
  const ms = user.banUntil - Date.now();
  const h = Math.floor(ms / (60 * 60 * 1000));
  const m = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
  return `${h} jam ${m} menit`;
}
