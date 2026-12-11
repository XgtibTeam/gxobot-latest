import { getUser, saveUser } from '../../lib/database.js';
export default {
  command: ['customwm', 'setwm'],
  category: 'premium', help: ['customwm pack|author'],
  premium: true, limit: false,
  async run({ sock, m, jid, sender, q, user }) {
    if (!q || !q.includes('|')) {
      const u = user || (await getUser(sender));
      const wm = u.customWm || { pack: '-', author: '-' };
      await sock.sendMessage(jid, { text: `🎨 Pack: ${wm.pack}\nAuthor: ${wm.author}\n\n*.customwm Pack|@author*` }, { quoted: m }); return;
    }
    const [pack, author] = q.split('|').map(s => s.trim());
    await saveUser(sender, { customWm: { pack: pack || 'Vorie', author: author || '@vorie' } });
    await sock.sendMessage(jid, { text: `✅ WM disimpan.\n${pack} | ${author}` }, { quoted: m });
  },
};
