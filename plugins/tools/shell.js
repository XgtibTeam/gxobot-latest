import { exec } from 'child_process';
import { promisify } from 'util';
const execAsync = promisify(exec);
export default {
  command: ['$', 'shell', 'sh'],
  category: 'tools',
  help: ['$ <cmd> — shell owner (bisa tanpa prefix: $ ls)'],
  premium: false,
  limit: false,
  owner: true,
  async run({ sock, m, jid, q }) {
    if (!q) {
      await sock.sendMessage(
        jid,
        {
          text:
            'Shell owner:\n• *.$ ls -la*\n• atau tanpa prefix: *$ ls -la*\n\nEval JS tanpa prefix:\n• *> m.reply(\'anjay\')*\n• *> 1+1*',
        },
        { quoted: m }
      );
      return;
    }
    const banned = ['rm -rf /', 'mkfs', 'dd if=', 'shutdown', 'reboot', ':(){'];
    if (banned.some((b) => q.includes(b))) {
      await sock.sendMessage(jid, { text: 'Diblokir.' }, { quoted: m });
      return;
    }
    try {
      const { stdout, stderr } = await execAsync(q, {
        timeout: 30000,
        maxBuffer: 1024 * 1024,
      });
      await sock.sendMessage(
        jid,
        { text: '```\n' + (stdout || stderr || '(kosong)').slice(0, 3500) + '\n```' },
        { quoted: m }
      );
    } catch (e) {
      await sock.sendMessage(
        jid,
        { text: '```\n' + (e.stderr || e.message).slice(0, 2000) + '\n```' },
        { quoted: m }
      );
    }
  },
};
