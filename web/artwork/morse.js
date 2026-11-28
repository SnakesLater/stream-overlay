// Morse timing adapted from ascii.rest 0.4.0. See LICENSE in this directory.
export const meta = {
  name: 'morse', cols: 240, rows: 26, cell: 240 / 260, fps: 12, fitText: true,
  options: { text: 'HELLO WORLD CHAT STAY CURIOUS' },
  ground: '#071318', palette: ['#a3e5ce', '#446e6b', '#e3b77d', '#f5e5b8'],
};

const CODE = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
  5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
};
const FONT = {
  A: ['01110','10001','11111','10001','10001'], B: ['11110','10001','11110','10001','11110'],
  C: ['01111','10000','10000','10000','01111'], D: ['11110','10001','10001','10001','11110'],
  E: ['11111','10000','11110','10000','11111'], F: ['11111','10000','11110','10000','10000'],
  G: ['01111','10000','10111','10001','01111'], H: ['10001','10001','11111','10001','10001'],
  I: ['11111','00100','00100','00100','11111'], J: ['00111','00010','00010','10010','01100'],
  K: ['10001','10010','11100','10010','10001'], L: ['10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10001','10001'], N: ['10001','11001','10101','10011','10001'],
  O: ['01110','10001','10001','10001','01110'], P: ['11110','10001','11110','10000','10000'],
  Q: ['01110','10001','10101','10010','01101'], R: ['11110','10001','11110','10010','10001'],
  S: ['01111','10000','01110','00001','11110'], T: ['11111','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','01110'], V: ['10001','10001','10001','01010','00100'],
  W: ['10001','10001','10101','11011','10001'], X: ['10001','01010','00100','01010','10001'],
  Y: ['10001','01010','00100','00100','00100'], Z: ['11111','00010','00100','01000','11111'],
  0: ['01110','10011','10101','11001','01110'], 1: ['00100','01100','00100','00100','01110'],
  2: ['01110','10001','00010','00100','11111'], 3: ['11110','00001','01110','00001','11110'],
  4: ['10010','10010','11111','00010','00010'], 5: ['11111','10000','11110','00001','11110'],
  6: ['01111','10000','11110','10001','01110'], 7: ['11111','00010','00100','01000','01000'],
  8: ['01110','10001','01110','10001','01110'], 9: ['01110','10001','01111','00001','11110'],
};
const UNIT = 0.16;

export default function morse({ text = meta.options.text } = {}) {
  const { cols, rows } = meta;
  const pulses = [], letters = [], words = [];
  let at = 0;
  for (const word of String(text).toUpperCase().match(/[A-Z0-9]+/g) || ['HELLO']) {
    const start = at;
    for (const ch of word) {
      const from = at;
      for (const mark of CODE[ch]) {
        const duration = mark === '.' ? 1 : 3;
        for (let i = 0; i < duration; i++) pulses[at + i] = true;
        at += duration + 1;
      }
      letters.push({ ch, start: from, end: at - 1 });
      at += 2; // one unit after the last mark plus two gives a three-unit letter gap
    }
    words.push({ word, start, end: at - 3 });
    at += 4; // the seven-unit word gap includes the letter gap
  }
  const period = at + 14;
  const warm = (words[Math.min(1, words.length - 1)].end + 7);
  const lit = unit => pulses[((unit % period) + period) % period] === true;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(' '));
  let ink;
  function put(x, y, text, color = 0) {
    if (y < 0 || y >= rows) return;
    for (let i = 0; i < text.length; i++) {
      if (x + i < 0 || x + i >= cols) continue;
      grid[y][x + i] = text[i];
      if (ink) ink[y * cols + x + i] = color;
    }
  }
  function large(word, center, y, color = 0) {
    const shown = word.slice(0, 12);
    const x = center - Math.floor((shown.length * 6 - 1) / 2);
    for (let i = 0; i < shown.length; i++) {
      FONT[shown[i]]?.forEach((row, r) => put(x + i * 6, y + r,
        row.replace(/0/g, ' ').replace(/1/g, '█'), color));
    }
  }
  function board(center, label, word) {
    const x = center - 38;
    put(x, 2, '╭' + '─'.repeat(74) + '╮', 1);
    for (let y = 3; y < 14; y++) { put(x, y, '│', 1); put(x + 75, y, '│', 1); }
    put(x, 14, '╰' + '─'.repeat(74) + '╯', 1);
    put(center - Math.floor(label.length / 2), 3, label, 2);
    large(word, center, 6);
    const code = [...word].map(ch => CODE[ch]).join('  ').replace(/\./g, '·').replace(/-/g, '━');
    put(center - Math.floor(code.length / 2), 12, code, 2);
    put(center, 15, '│', 1); put(center - 4, 16, '────┴────', 1);
  }
  return (time, { color } = {}) => {
    ink = color;
    ink?.fill(0);
    for (const row of grid) row.fill(' ');
    const now = warm + time / UNIT, unit = Math.floor(now), lap = Math.floor(unit / period);
    const phase = unit % period;
    const current = letters.find(letter => phase >= letter.start && phase < letter.end + 3);
    const sent = [];
    for (let k = lap - 1; k <= lap; k++) {
      for (const word of words) if (k * period + word.end <= unit) sent.push(word.word);
    }
    board(48, 'LAST SENT', sent.at(-1) || 'HELLO');
    board(192, 'BEFORE THAT', sent.at(-2) || 'WORLD');

    const glow = lit(unit);
    put(119, 0, glow ? ' \\|/ ' : '  |  ', glow ? 3 : 1);
    put(119, 1, '  o  ', 2); put(121, 2, '│', 1);
    put(103, 3, '╭' + '─'.repeat(34) + '╮', 1);
    for (let y = 4; y < 9; y++) { put(103, y, '│', 1); put(138, y, '│', 1); }
    const blink = time % 6.4 > 6.0;
    put(110, 5, blink ? ' ───             ─── ' : '( o )           ( o )', 3);
    put(116, 7, '\\_________/', 2);
    put(103, 9, '╰───────┬' + '─'.repeat(18) + '┬───────╯', 1);
    put(94, 10, 'o───────╮', 2); put(140, 10, '╭───────o', 2);
    for (let y = 11; y < 18; y++) {
      put(101, y, '│', 1); put(140, y, '│', 1);
      put(94, y, '│', 1); put(147, y, '│', 1);
    }
    put(92, 18, '(o)', 2); put(146, 18, '(o)', 2);
    for (let y = 10; y <= 17; y++) {
      const span = y === 10 || y === 17 ? 10 : 13;
      put(121 - span, y, y === 10 ? '╭' + '─'.repeat(span * 2 - 1) + '╮'
        : y === 17 ? '╰' + '─'.repeat(span * 2 - 1) + '╯'
        : '│' + (glow ? '░' : ' ').repeat(span * 2 - 1) + '│', glow ? 2 : 1);
    }
    if (current) large(current.ch, 121, 11, glow ? 3 : 0);
    const code = current ? CODE[current.ch].replace(/\./g, '● ').replace(/-/g, '━━ ') : ' / ';
    put(121 - Math.floor(code.length / 2), 19, code, 2);
    put(110, 20, '╭───╯             ╰───╮', 1);
    put(106, 21, '▄▄▄▄▄▄▄▄           ▄▄▄▄▄▄▄▄', 1);
    // A full-width paper tape, with decoded letters directly under their marks.
    put(0, 22, '─'.repeat(cols), 1); put(0, 24, '─'.repeat(cols), 1);
    const head = cols - 9;
    for (let x = 0; x <= head; x++) if (lit(unit - (head - x))) put(x, 23, '█', 2);
    put(head, 22, '┬', 3); put(head, 24, '┴', 3);
    for (let k = lap - 2; k <= lap; k++) {
      for (const { ch, start, end } of letters) {
        if (k * period + end > unit) continue;
        put(head - unit + Math.round(k * period + (start + end) / 2), 25, ch, 3);
      }
    }
    return grid.map(row => row.join('')).join('\n');
  };
}
