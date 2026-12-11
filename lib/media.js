import axios from 'axios';
import fs from 'fs-extra';
import path from 'path';
import config from '../config.js';

const TMP = config.tempDir || './temp';

export async function fetchBuffer(url, options = {}) {
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 60000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      ...options.headers,
    },
  });
  return Buffer.from(res.data);
}

export async function saveTemp(buffer, ext = 'bin') {
  const fp = path.join(TMP, `tmp_${Date.now()}.${ext}`);
  await fs.writeFile(fp, buffer);
  return fp;
}
