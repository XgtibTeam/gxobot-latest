import Jimp from 'jimp';
import { imageToSticker } from '../../lib/sticker.js';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs-extra';
import path from 'path';
import config from '../../config.js';

const execAsync = promisify(exec);
const TMP = config.tempDir || './temp';

/**
 * Sticker anomali — teks gede gaya brat, dianimasikan muncul per kata.
 * .stickeranomali <teks>
 */
export default {
  command: ['stickeranomali', 'sanomali', 'anomali'],
  category: 'maker',
  help: ['stickeranomali <teks> — teks anomali animasi per kata'],
  premium: false,
  limit: true,
  cooldown: 8,
  async run({ sock, m, jid, q }) {
    if (!q) {
      await sock.sendMessage(
        jid,
        { text: 'Contoh: *.stickeranomali anjink pepek*' },
        { quoted: m }
      );
      return;
    }

    const words = String(q).trim().split(/\s+/).filter(Boolean).slice(0, 12);
    if (!words.length) {
      await sock.sendMessage(jid, { text: 'Teks kosong.' }, { quoted: m });
      return;
    }

    await sock.sendMessage(jid, { text: '🌀 Bikin sticker anomali animasi...' }, { quoted: m });

    try {
      await fs.ensureDir(TMP);
      const stamp = Date.now();
      const framePaths = [];
      const font = await Jimp.loadFont(Jimp.FONT_SANS_64_BLACK);

      // tiap frame: tampilkan kata 1..n
      for (let i = 0; i < words.length; i++) {
        const shown = words.slice(0, i + 1).join(' ');
        const img = new Jimp(512, 512, 0xffffffff);

        // wrap kasar
        const parts = [];
        let line = '';
        for (const w of shown.split(/\s+/)) {
          const t = line ? `${line} ${w}` : w;
          if (t.length > 10 && line) {
            parts.push(line);
            line = w;
          } else line = t;
        }
        if (line) parts.push(line);

        const startY = Math.max(40, 256 - (parts.length * 55) / 2);
        let y = startY;
        for (const ln of parts.slice(0, 6)) {
          img.print(
            font,
            16,
            y,
            { text: ln, alignmentX: Jimp.HORIZONTAL_ALIGN_LEFT },
            480
          );
          y += 70;
        }

        const fp = path.join(TMP, `anom_${stamp}_${String(i).padStart(3, '0')}.png`);
        await img.writeAsync(fp);
        framePaths.push(fp);
      }

      // hold last frame a bit longer — duplicate last 2x
      const last = framePaths[framePaths.length - 1];
      for (let k = 0; k < 2; k++) {
        const fp = path.join(TMP, `anom_${stamp}_${String(words.length + k).padStart(3, '0')}.png`);
        await fs.copy(last, fp);
        framePaths.push(fp);
      }

      const listFile = path.join(TMP, `anom_${stamp}_list.txt`);
      // tiap kata ~0.45s
      const duration = 0.45;
      const listContent = framePaths
        .map((f) => `file '${f.replace(/'/g, "'\\''")}'\nduration ${duration}`)
        .join('\n');
      // last frame needs no trailing duration issue — ffmpeg concat demuxer
      await fs.writeFile(listFile, listContent + `\nfile '${last.replace(/'/g, "'\\''")}'\n`);

      const outWebp = path.join(TMP, `anom_${stamp}.webp`);
      try {
        await execAsync(
          `ffmpeg -y -f concat -safe 0 -i "${listFile}" -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=white,fps=10,format=rgba" -vcodec libwebp -loop 0 -an -vsync 0 -lossless 0 -compression_level 4 -q:v 50 "${outWebp}"`,
          { timeout: 60000 }
        );
        const webp = await fs.readFile(outWebp);
        await sock.sendMessage(jid, { sticker: webp }, { quoted: m });
      } catch (ffErr) {
        // fallback: static last frame as sticker
        const png = await fs.readFile(last);
        const webp = await imageToSticker(png);
        await sock.sendMessage(jid, { sticker: webp }, { quoted: m });
      } finally {
        for (const f of framePaths) await fs.remove(f).catch(() => {});
        await fs.remove(listFile).catch(() => {});
        await fs.remove(outWebp).catch(() => {});
      }
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal anomali: ${e.message}` }, { quoted: m });
    }
  },
};
