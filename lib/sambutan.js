/**
 * Sambutan otomatis (tanpa prefix) — sekali per cooldown.
 */
import { read, write } from './database.js';
import { cleanJid } from './util.js';
import config from '../config.js';
import { chat } from './ai.js';

function cfg() {
  return {
    enabled: config.sambutan?.enabled !== false,
    cooldownHours: Number(config.sambutan?.cooldownHours ?? 24),
    useAI: config.sambutan?.useAI !== false,
    template:
      config.sambutan?.template ||
      'hai kak👋🏻 saya adalah {namabot}, ada yang bisa saya bantu? untuk akses fitur kita langsung aja ketik .menu atau .all ya kak',
    privateOnly: config.sambutan?.privateOnly !== false,
  };
}

export async function shouldSambutan(jid, isGroup) {
  const c = cfg();
  if (!c.enabled) return false;
  if (c.privateOnly && isGroup) return false;
  const db = await read('sambutan', { last: {} });
  const id = cleanJid(jid);
  const last = db.last[id] || 0;
  const gap = c.cooldownHours * 3600 * 1000;
  return Date.now() - last >= gap;
}

export async function markSambutan(jid) {
  const db = await read('sambutan', { last: {} });
  db.last[cleanJid(jid)] = Date.now();
  await write('sambutan', db);
}

export async function buildSambutanText(pushName = 'kak') {
  const c = cfg();
  const botName = config.botName || 'Bot';
  let base = c.template
    .replace(/\{namabot\}/gi, botName)
    .replace(/\{bot\}/gi, botName)
    .replace(/\{nama\}/gi, pushName || 'kak')
    .replace(/\{name\}/gi, pushName || 'kak');

  if (!c.useAI) return base;

  try {
    const out = await chat(
      [
        {
          role: 'system',
          content:
            'Kamu asisten WhatsApp ramah Bahasa Indonesia. Tulis ulang sambutan singkat (max 2-3 kalimat) dari template user. Pertahankan makna: perkenalkan bot, ajak ketik .menu atau .all. Jangan tambah link/spam.',
        },
        {
          role: 'user',
          content: `Nama user: ${pushName}\nNama bot: ${botName}\nTemplate:\n${base}`,
        },
      ],
      { maxTokens: 200, temperature: 0.8 }
    );
    const text = typeof out === 'string' ? out.trim() : base;
    return text || base;
  } catch {
    return base;
  }
}

export { cfg as sambutanConfig };
