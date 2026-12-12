import { downloadMedia, getQuoted } from '../../lib/sticker.js';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs-extra';
import path from 'path';
import config from '../../config.js';

const execAsync = promisify(exec);
const TMP = config.tempDir || './temp';

/**
 * Sticker/video → GIF
 * reply sticker animasi / video + .togif
 */
export default {
  command: ['togif', 'togifsticker'],
  category: 'maker',
  help: ['togif — reply sticker animasi / video'],
  premium: false,
  limit: true,
  cooldown: 8,
  async run({ sock, m, jid }) {
    const quoted = getQuoted(m);
    const has =
      m.message?.videoMessage ||
      m.message?.stickerMessage ||
      quoted?.videoMessage ||
      quoted?.stickerMessage;
    if (!has) {
      await sock.sendMessage(jid, { text: 'Reply sticker animasi / video + *.togif*' }, { quoted: m });
      return;
    }

    await sock.sendMessage(jid, { text: '⏳ Convert ke GIF...' }, { quoted: m });
    try {
      const targetMsg = quoted ? { key: m.key, message: quoted } : m;
      const buffer = await downloadMedia(sock, targetMsg);
      if (!buffer) throw new Error('Gagal download');

      await fs.ensureDir(TMP);
      const inPath = path.join(TMP, `togif_${Date.now()}.webp`);
      const outPath = path.join(TMP, `togif_${Date.now()}.gif`);
      await fs.writeFile(inPath, buffer);

      try {
        await execAsync(
          `ffmpeg -y -i "${inPath}" -vf "fps=12,scale=320:-1:flags=lanczos" -loop 0 "${outPath}"`
        );
        const gif = await fs.readFile(outPath);
        await sock.sendMessage(
          jid,
          { video: gif, gifPlayback: true, caption: '✅ GIF' },
          { quoted: m }
        );
      } finally {
        await fs.remove(inPath).catch(() => {});
        await fs.remove(outPath).catch(() => {});
      }
    } catch (e) {
      await sock.sendMessage(
        jid,
        { text: `Gagal togif: ${e.message}\nPastikan ffmpeg terpasang di server.` },
        { quoted: m }
      );
    }
  },
};
