import { getUser, saveUser } from './database.js';
import { isPremium } from './limit.js';

export { isPremium };

export async function addPremium(jid, days) {
  const user = await getUser(jid);
  const now = Date.now();
  const base = user.premiumUntil > now ? user.premiumUntil : now;
  user.premium = true;
  if (days >= 9999) {
    user.premiumUntil = 0;
  } else {
    user.premiumUntil = base + days * 24 * 60 * 60 * 1000;
  }
  await saveUser(jid, user);
  return user;
}

export async function removePremium(jid) {
  const user = await getUser(jid);
  user.premium = false;
  user.premiumUntil = 0;
  await saveUser(jid, user);
  return user;
}

export function premiumLeft(user) {
  if (!isPremium(user)) return 'Tidak aktif';
  if (user.premiumUntil === 0) return 'Permanent';
  const ms = user.premiumUntil - Date.now();
  const d = Math.floor(ms / (24 * 60 * 60 * 1000));
  const h = Math.floor((ms % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  return `${d} hari ${h} jam`;
}
