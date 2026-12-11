import { reloadPlugins } from '../../lib/loader.js';
export default {
  command: ['reload', 'reloadplugin'],
  category: 'owner',
  help: ['reload — hot-reload semua plugin'],
  premium: false, limit: false, owner: true,
  async run({ sock, m, jid }) {
    await reloadPlugins();
    await sock.sendMessage(jid, { text: 'Plugin berhasil di-reload!' }, { quoted: m });
  },
};
