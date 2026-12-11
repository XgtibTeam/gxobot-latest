import config from '../config.js';
import { getUser, saveUser, getAllUsers } from './database.js';

export function expToLevel(level) {
  return level * (config.rpg?.expPerLevel || 500);
}

export async function addExp(jid, amount) {
  const user = await getUser(jid);
  user.exp = (user.exp || 0) + amount;
  let leveled = false;
  while (user.exp >= expToLevel(user.level || 1)) {
    user.exp -= expToLevel(user.level || 1);
    user.level = (user.level || 1) + 1;
    leveled = true;
  }
  await saveUser(jid, user);
  return { user, leveled, newLevel: user.level };
}

export async function addMoney(jid, amount) {
  const user = await getUser(jid);
  user.money = Math.max(0, (user.money || 0) + amount);
  await saveUser(jid, user);
  return user.money;
}

export async function addItem(jid, item, qty = 1) {
  const user = await getUser(jid);
  if (!user.inventory) user.inventory = {};
  user.inventory[item] = (user.inventory[item] || 0) + qty;
  if (user.inventory[item] <= 0) delete user.inventory[item];
  await saveUser(jid, user);
  return user.inventory;
}

export async function hasItem(jid, item, qty = 1) {
  const user = await getUser(jid);
  return (user.inventory?.[item] || 0) >= qty;
}

export async function useItem(jid, item, qty = 1) {
  if (!(await hasItem(jid, item, qty))) return false;
  await addItem(jid, item, -qty);
  return true;
}

export async function getLeaderboard(limit = 10) {
  const users = await getAllUsers();
  return Object.values(users)
    .sort((a, b) => (b.level || 1) - (a.level || 1) || (b.exp || 0) - (a.exp || 0))
    .slice(0, limit);
}

export function formatMoney(n) {
  return 'Rp' + Number(n || 0).toLocaleString('id-ID');
}

export const SHOP_ITEMS = {
  potion: { name: 'Potion', price: 500, desc: 'Pulihkan HP di dungeon' },
  sword: { name: 'Pedang Kayu', price: 2000, desc: 'Senjata dasar (+5 ATK)' },
  iron_sword: { name: 'Pedang Besi', price: 8000, desc: 'Senjata menengah (+15 ATK)' },
  pickaxe: { name: 'Pickaxe', price: 1500, desc: 'Untuk nambang' },
  bait: { name: 'Umpan', price: 100, desc: 'Untuk mancing' },
  energy: { name: 'Energy Drink', price: 300, desc: 'Isi stamina ojol/pilot' },
};
