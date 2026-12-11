import axios from 'axios';
const gh = axios.create({ baseURL: 'https://api.github.com', timeout: 15000, headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Vorie-Bot' } });
export async function searchRepos(query, limit = 5) {
  const { data } = await gh.get('/search/repositories', { params: { q: query, sort: 'stars', order: 'desc', per_page: limit } });
  return (data.items || []).map(r => ({ name: r.full_name, desc: r.description, stars: r.stargazers_count, url: r.html_url }));
}
export async function repoInfo(ownerRepo) {
  const { data } = await gh.get(`/repos/${ownerRepo}`);
  return { name: data.full_name, desc: data.description, stars: data.stargazers_count, forks: data.forks_count, url: data.html_url };
}
