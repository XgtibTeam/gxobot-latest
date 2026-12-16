/**
 * Anonymous chat matching (rooms).
 * State di database/anonymous.json
 */
import { read, write } from './database.js';
import { cleanJid } from './util.js';

async function load() {
  return read('anonymous', { queue: [], rooms: {}, userRoom: {} });
}

async function save(db) {
  await write('anonymous', db);
}

function uid(jid) {
  return cleanJid(jid);
}

export async function getState(jid) {
  const db = await load();
  const id = uid(jid);
  if (db.userRoom[id]) {
    const room = db.rooms[db.userRoom[id]];
    if (room) return { status: 'chatting', roomId: db.userRoom[id], room, partner: room.a === id ? room.b : room.a };
  }
  if (db.queue.includes(id)) return { status: 'waiting' };
  return { status: 'idle' };
}

export async function joinQueue(jid, name = '') {
  const db = await load();
  const id = uid(jid);
  if (db.userRoom[id]) return { ok: false, reason: 'already_chatting' };
  if (db.queue.includes(id)) return { ok: false, reason: 'already_waiting' };

  // coba match
  if (db.queue.length > 0) {
    const partnerId = db.queue.shift();
    if (partnerId === id) {
      db.queue.push(id);
      await save(db);
      return { ok: true, status: 'waiting' };
    }
    const roomId = `r_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    db.rooms[roomId] = {
      a: partnerId,
      b: id,
      createdAt: Date.now(),
      names: { [partnerId]: db._names?.[partnerId] || '', [id]: name },
    };
    db.userRoom[partnerId] = roomId;
    db.userRoom[id] = roomId;
    if (!db._names) db._names = {};
    db._names[id] = name;
    await save(db);
    return {
      ok: true,
      status: 'matched',
      roomId,
      partner: partnerId,
      partnerJid: partnerId.includes('@') ? partnerId : partnerId + '@s.whatsapp.net',
    };
  }

  db.queue.push(id);
  if (!db._names) db._names = {};
  db._names[id] = name;
  await save(db);
  return { ok: true, status: 'waiting' };
}

export async function leave(jid) {
  const db = await load();
  const id = uid(jid);
  let partner = null;
  let roomId = db.userRoom[id];

  // keluar queue
  db.queue = db.queue.filter((x) => x !== id);

  if (roomId && db.rooms[roomId]) {
    const room = db.rooms[roomId];
    partner = room.a === id ? room.b : room.a;
    delete db.userRoom[room.a];
    delete db.userRoom[room.b];
    delete db.rooms[roomId];
  } else {
    delete db.userRoom[id];
  }

  await save(db);
  return {
    ok: true,
    partner,
    partnerJid: partner ? (partner.includes('@') ? partner : partner + '@s.whatsapp.net') : null,
  };
}

export async function getPartnerJid(jid) {
  const st = await getState(jid);
  if (st.status !== 'chatting') return null;
  const p = st.partner;
  return p.includes('@') ? p : p + '@s.whatsapp.net';
}

export function toUserJid(id) {
  if (!id) return null;
  return id.includes('@') ? id : id + '@s.whatsapp.net';
}
