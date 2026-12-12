import Jimp from 'jimp';
import { imageToSticker } from '../../lib/sticker.js';
import config from '../../config.js';

/**
 * Quote Create — sticker bubble chat dari teks.
 * .qc <teks>
 * reply pesan + .qc
 */
export default {
  command: ['qc'],
  category: 'maker',
  help: ['qc <teks> — sticker quote bubble', 'reply pesan + .qc'],
  premium: false,
  limit: true,
  cooldown: 5,
  async run({ sock, m, jid, q }) {
    let text = (q || '').trim();
    let name = m.pushName || 'User';

    const ctx = m.message?.extendedTextMessage?.contextInfo;
    const quoted = ctx?.quotedMessage;
    if (!text && quoted) {
      text =
        quoted.conversation ||
        quoted.extendedTextMessage?.text ||
        quoted.imageMessage?.caption ||
        quoted.videoMessage?.caption ||
        '';
    }
    if (!text) {
      await sock.sendMessage(
        jid,
        { text: 'Contoh:\n*.qc pepek*\n*.qc halo dunia*\nAtau reply pesan + *.qc*' },
        { quoted: m }
      );
      return;
    }
    if (text.length > 200) text = text.slice(0, 200) + '…';

    await sock.sendMessage(jid, { text: '⏳ Bikin quote sticker...' }, { quoted: m });

    try {
      const W = 512;
      const pad = 28;
      const bubblePadX = 22;
      const bubblePadY = 18;
      const maxTextW = W - pad * 2 - bubblePadX * 2;

      const fontName = await Jimp.loadFont(Jimp.FONT_SANS_16_BLACK);
      const fontText = await Jimp.loadFont(Jimp.FONT_SANS_32_BLACK);

      const words = text.split(/\s+/);
      const lines = [];
      let line = '';
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (test.length * 14 > maxTextW && line) {
          lines.push(line);
          line = w;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);

      const lineH = 36;
      const nameH = 28;
      const bubbleH = bubblePadY * 2 + nameH + lines.length * lineH + 8;
      const H = Math.max(180, bubbleH + pad * 2 + 20);

      const img = new Jimp(W, H, 0x00000000);
      const bx = pad;
      const by = pad;
      const bw = W - pad * 2;
      const bh = bubbleH;

      const bubble = new Jimp(bw, bh, 0xffffffff);
      img.composite(bubble, bx, by);

      const bar = new Jimp(8, bh, 0x9b59b5ff);
      img.composite(bar, bx, by);

      img.print(
        fontName,
        bx + bubblePadX + 6,
        by + bubblePadY - 2,
        { text: String(name).slice(0, 24), alignmentX: Jimp.HORIZONTAL_ALIGN_LEFT },
        bw - bubblePadX * 2
      );

      let ty = by + bubblePadY + nameH;
      for (const ln of lines) {
        img.print(
          fontText,
          bx + bubblePadX + 6,
          ty,
          { text: ln, alignmentX: Jimp.HORIZONTAL_ALIGN_LEFT },
          bw - bubblePadX * 2 - 10
        );
        ty += lineH;
      }

      try {
        const fontSm = await Jimp.loadFont(Jimp.FONT_SANS_8_WHITE);
        img.print(fontSm, 8, H - 18, config.botName || 'Vorie');
      } catch {}

      const png = await img.getBufferAsync(Jimp.MIME_PNG);
      const webp = await imageToSticker(png);
      await sock.sendMessage(jid, { sticker: webp }, { quoted: m });
    } catch (e) {
      await sock.sendMessage(jid, { text: `Gagal QC: ${e.message}` }, { quoted: m });
    }
  },
};
