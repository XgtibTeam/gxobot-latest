/**
 * Database lokal berbasis JSON (file per koleksi).
 */
import fs from 'fs-extra';
import path from 'path';
import config from '../config.js';

const DB_DIR = config.databaseDir;
await fs.ensureDir(DB_DIR);

function filePath(name) {
  return path.join(DB_DIR, `${name}.json`);
}

export async function read(name, defaultVal = {}) {
  const fp = filePath(name);
  if (!(await fs.pathExists(fp))) {
    await fs.writeJson(fp, defaultVal, { spaces: 2 });
    return structuredClone(defaultVal);
  }
  return fs.readJson(fp);
}

export async function write(name, data) {
  await fs.writeJson(filePath(name), data, { spaces: 2 });
}

export async function getUser(jid) {
  const users = await read('users', {});
  const id = jid.split('@')[0];
  if (!users[id]) {
    users[id] = {
      jid,
      name: '',
      money: 0,
      exp: 0,
      level: 1,
      limit: config.limit.free,
      limitReset: Date.now(),
      premium: false,
      premiumUntil: 0,
      banUntil: 0,
      warn: 0,
      lastDaily: 0,
      inventory: {},
      ojol1StarStreak: 0,
      registered: false,
      createdAt: Date.now(),
    };
    await write('users', users);
  }
  return users[id];
}

export async function saveUser(jid, data) {
  const users = await read('users', {});
  const id = jid.split('@')[0];
  users[id] = { ...users[id], ...data, jid };
  await write('users', users);
  return users[id];
}

export async function getAllUsers() {
  return read('users', {});
}

export async function getSetting(key, def = null) {
  const s = await read('settings', {});
  return s[key] ?? def;
}

export async function setSetting(key, value) {
  const s = await read('settings', {});
  s[key] = value;
  await write('settings', s);
}

export async function getGame(id) {
  const games = await read('games', {});
  return games[id] || null;
}

export async function setGame(id, data) {
  const games = await read('games', {});
  if (data === null) delete games[id];
  else games[id] = data;
  await write('games', games);
}

const cooldownMap = new Map();

export function setCooldown(key, seconds) {
  cooldownMap.set(key, Date.now() + seconds * 1000);
}

export function checkCooldown(key) {
  const until = cooldownMap.get(key) || 0;
  if (Date.now() < until) return Math.ceil((until - Date.now()) / 1000);
  return 0;
}
