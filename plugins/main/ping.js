import { runtime } from '../../lib/util.js';
const startTime = Date.now();
export default {
  command: ['ping', 'runtime', 'uptime'],
  category: 'main',
  help: ['ping — cek kecepatan & uptime bot'],
  premium: false, limit: false, owner: false,
  async run({ sock, m, jid }) {
    const before = Date.now();
    const sent = await sock.sendMessage(jid, { text: 'Pong!' }, { quoted: m });
    const latency = Date.now() - before;
    const up = runtime(Math.floor((Date.now() - startTime) / 1000));
    const body = `🏓 *Pong!*\nLatency: ${latency} ms\nRuntime: ${up}`;
    try {
      await sock.sendMessage(jid, { text: body, edit: sent.key });
    } catch {
      await sock.sendMessage(jid, { text: body }, { quoted: m });
    }
  },
};
