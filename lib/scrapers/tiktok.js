import axios from 'axios';
export async function tiktokDl(url) {
  try {
    const { data } = await axios.get('https://www.tikwm.com/api/', { params: { url, hd: 1 }, timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (data?.data) {
      const d = data.data;
      return { title: d.title || 'TikTok', author: d.author?.nickname || '', video: d.hdplay || d.play || d.wmplay, source: 'tikwm' };
    }
  } catch {}
  throw new Error('Scraper TikTok gagal. Update lib/scrapers/tiktok.js');
}
