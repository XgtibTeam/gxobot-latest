/**
 * Banner besar berwarna RGB (gradasi pelangi) untuk terminal.
 * Font ASCII sudah di-hardcode — tidak butuh dependency tambahan.
 */
import chalk from 'chalk';
import fs from 'fs-extra';
import config from '../config.js';

const ART_BIG = [  " ██████╗ ██╗  ██╗ ██████╗ ██████╗  ██████╗ ████████╗",
  "██╔════╝ ╚██╗██╔╝██╔═══██╗██╔══██╗██╔═══██╗╚══██╔══╝",
  "██║  ███╗ ╚███╔╝ ██║   ██║██████╔╝██║   ██║   ██║",
  "██║   ██║ ██╔██╗ ██║   ██║██╔══██╗██║   ██║   ██║",
  "╚██████╔╝██╔╝ ██╗╚██████╔╝██████╔╝╚██████╔╝   ██║",
  " ╚═════╝ ╚═╝  ╚═╝ ╚═════╝ ╚═════╝  ╚═════╝    ╚═╝",
];

// dipakai kalau terminal sempit (mis. Termux layar kecil)
const ART_SMALL = [  "   ____           ____        _",
  "  / ___|_  _____ | __ )  ___ | |_",
  " | |  _\\ \\/ / _ \\|  _ \\ / _ \\| __|",
  " | |_| |>  < (_) | |_) | (_) | |_",
  "  \\____/_/\\_\\___/|____/ \\___/ \\__|",
];

function hsvToRgb(h, s, v) {
  const f = (n, k = (n + h / 60) % 6) => v - v * s * Math.max(Math.min(k, 4 - k, 1), 0);
  return [Math.round(f(5) * 255), Math.round(f(3) * 255), Math.round(f(1) * 255)];
}

function gradient(text, offset = 0) {
  const chars = [...text];
  const width = Math.max(chars.length, 1);
  return chars
    .map((ch, i) => {
      if (ch === ' ') return ch;
      const [r, g, b] = hsvToRgb(((i / width) * 300 + offset) % 360, 0.85, 1);
      return chalk.rgb(r, g, b)(ch);
    })
    .join('');
}

export function rgb(text, offset = 0) {
  return gradient(text, offset);
}

export function printBanner() {
  const cols = process.stdout.columns || 80;
  const art = cols >= 54 ? ART_BIG : ART_SMALL;

  let version = '1.0.0';
  try {
    version = fs.readJsonSync(new URL('../package.json', import.meta.url)).version || version;
  } catch { /* abaikan */ }

  console.log('');
  art.forEach((line, row) => console.log(gradient(line, row * 18)));
  console.log('');
  console.log(
    chalk.rgb(255, 255, 255).bold(`  ${config.botName || 'GxoBot'}`) +
      chalk.gray(`  v${version}  •  Node ${process.version}  •  by ${config.ownerName || 'Vorie'}`)
  );
  console.log(gradient('  ' + '━'.repeat(Math.min(cols - 4, art[0].length)), 120));
  console.log('');
}
