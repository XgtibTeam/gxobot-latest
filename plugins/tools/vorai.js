import { chat, VORAI_SYSTEM } from '../../lib/ai.js';
import { getUser, saveUser } from '../../lib/database.js';
import { isPremium } from '../../lib/limit.js';
import config from '../../config.js';
export default {
  command: ['vorai', 'ai', 'tanya', 'chatgpt'],
  category: 'tools', help: ['vorai <pesan>'],
  premium: false, limit: true, cooldown: 3,
  async run({ sock, m, jid, sender, q, user, isOwner }) {
    if (!q) { await sock.sendMessage(jid, { text: '*.vorai jelasin Node.js*' }, { quoted: m }); return; }
    const u = user || (await getUser(sender));
    const prem = isPremium(u) || isOwner;
    if (!prem) {
      const today = new Date().toDateString();
      if (u.aiChatDate !== today) { u.aiChatCount = 0; u.aiChatDate = today; }
      const max = config.ai?.freeChatLimit || 15;
      if ((u.aiChatCount || 0) >= max) {
        await sock.sendMessage(jid, { text: `Limit AI harian habis (${max}). Upgrade premium!` }, { quoted: m }); return;
      }
      u.aiChatCount = (u.aiChatCount || 0) + 1;
      await saveUser(sender, { aiChatCount: u.aiChatCount, aiChatDate: u.aiChatDate });
    }
    try {
      const content = await chat([{ role: 'system', content: VORAI_SYSTEM }, { role: 'user', content: q }]);
      const text = typeof content === 'string' ? content : JSON.stringify(content);
      for (const c of (text.match(/[\s\S]{1,3500}/g) || [text])) {
        await sock.sendMessage(jid, { text: c }, { quoted: m });
      }
    } catch (e) { await sock.sendMessage(jid, { text: `VorAI error: ${e.message}` }, { quoted: m }); }
  },
};
