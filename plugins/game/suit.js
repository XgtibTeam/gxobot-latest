import { addExp, addMoney } from '../../lib/rpg.js';
import { pick } from '../../lib/util.js';
const CHOICES = { batu: '✊', gunting: '✌️', kertas: '✋' };
const ALIAS = { rock: 'batu', r: 'batu', b: 'batu', scissors: 'gunting', g: 'gunting', s: 'gunting', paper: 'kertas', k: 'kertas', p: 'kertas' };
export default {
  command: ['suit', 'rps', 'janken'],
  category: 'game',
  help: ['suit batu/gunting/kertas'],
  premium: false, limit: true, cooldown: 3,
  async run({ sock, m, jid, sender, args }) {
    let pilih = ALIAS[(args[0] || '').toLowerCase()] || (args[0] || '').toLowerCase();
    if (!CHOICES[pilih]) { await sock.sendMessage(jid, { text: 'Pilih: *batu*, *gunting*, atau *kertas*' }, { quoted: m }); return; }
    const bot = pick(Object.keys(CHOICES));
    let hasil = 'Seri!', win = false;
    if ((pilih === 'batu' && bot === 'gunting') || (pilih === 'gunting' && bot === 'kertas') || (pilih === 'kertas' && bot === 'batu')) {
      hasil = 'Kamu menang!'; win = true; await addExp(sender, 15); await addMoney(sender, 200);
    } else if (pilih !== bot) hasil = 'Kamu kalah!';
    await sock.sendMessage(jid, { text: `*Suit!*\nKamu: ${CHOICES[pilih]} ${pilih}\nBot: ${CHOICES[bot]} ${bot}\n\n${hasil}${win ? '\n+15 EXP +Rp200' : ''}` }, { quoted: m });
  },
};
