import axios from 'axios';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs-extra';
import path from 'path';
import config from '../../config.js';
const execAsync = promisify(exec);
export function extractYtId(url) {
  const m = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}
export async function ytMeta(url) {
  const { data } = await axios.get('https://www.youtube.com/oembed', { params: { url, format: 'json' }, timeout: 15000 });
  return { title: data.title, author: data.author_name, thumbnail: data.thumbnail_url };
}
export async function ytDownload(url, type = 'audio') {
  const outTpl = path.join(config.tempDir, `yt_${Date.now()}.%(ext)s`);
  const format = type === 'audio' ? '-x --audio-format mp3 --audio-quality 5' : '-f "bv*[height<=720]+ba/b[height<=720]" --merge-output-format mp4';
  try {
    await execAsync(`yt-dlp ${format} -o "${outTpl}" --no-playlist "${url}"`, { timeout: 180000 });
    const files = await fs.readdir(config.tempDir);
    const prefix = path.basename(outTpl).split('.')[0];
    const found = files.find(f => f.startsWith(prefix));
    if (!found) throw new Error('Output tidak ditemukan');
    const fp = path.join(config.tempDir, found);
    const buffer = await fs.readFile(fp);
    await fs.remove(fp).catch(() => {});
    return { buffer, filename: found, meta: await ytMeta(url).catch(() => ({})) };
  } catch (e) {
    throw new Error(`Download gagal. Install yt-dlp. Detail: ${e.message}`);
  }
}
