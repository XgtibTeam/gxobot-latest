import config from '../config.js';
import { getUser, saveUser } from './database.js';

export async function ensureLimit(jid) {
  const user = await getUser(jid);
  const now = new Date();
  const last = new Date(user.limitReset || 0);

  if (
    now.getDate() !== last.getDate() ||
    now.getMonth() !== last.getMonth() ||
    now.getFullYear() !== last.getFullYear()
  ) {
    const isPrem = isPremium(user);
    user.limit = isPrem ? config.limit.premium : config.limit.free;
    user.limitReset = Date.now();
    await saveUser(jid, user);
  }
  return user;
}

export function isPremium(user) {
  if (!user) return false;
  if (user.premium && user.premiumUntil > Date.now()) return true;
  if (user.premium && user.premiumUntil === 0) return true;
  return false;
}

export async function useLimit(jid, amount = 1) {
  const user = await ensureLimit(jid);
  if (isPremium(user)) return { ok: true, remaining: user.limit };

  if (user.limit < amount) {
    return { ok: false, remaining: user.limit };
  }
  user.limit -= amount;
  await saveUser(jid, user);
  return { ok: true, remaining: user.limit };
}

export async function addLimit(jid, amount) {
  const user = await getUser(jid);
  user.limit = (user.limit || 0) + amount;
  await saveUser(jid, user);
  return user.limit;
}
