import axios from 'axios';
export async function mediafireDl(url) {
  const { data: html } = await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' } });
  const direct = html.match(/href="(https:\/\/download[^"]+)"/)?.[1];
  const name = html.match(/filename">([^<]+)</)?.[1]?.trim() || 'file';
  const size = html.match(/([\d.]+\s*[KMG]B)/)?.[1] || '-';
  if (!direct) throw new Error('Link MediaFire tidak ditemukan');
  return { name, size, url: direct.replace(/&amp;/g, '&') };
}
