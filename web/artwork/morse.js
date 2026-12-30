// Morse timing adapted from ascii.rest 0.4.0. See LICENSE in this directory.
export const meta = {
  name: 'morse', cols: 1, rows: 1, fps: 12, halftone: true,
  options: { text: 'HELLO WORLD CHAT STAY CURIOUS' },
  ground: '#07141d', palette: ['#91e4d3'],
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

// One group per letter. Keep the standard 1/3/7 unit gaps, even at a loop.
export function morsePlan(text, seed = 0) {
  const words = String(text).toUpperCase().match(/[A-Z0-9]{1,12}/g) || ['HELLO'];
  const offset = (seed >>> 0) % words.length;
  const pages = [];
  let at = 0;
  for (const word of words.slice(offset).concat(words.slice(0, offset))) {
    const start = at;
    const letters = [...word].map(ch => {
      const from = at;
      const marks = [...CODE[ch]].map(symbol => {
        const mark = { symbol, start: at, end: at + (symbol === '.' ? 1 : 3) };
        at = mark.end + 1;
        return mark;
      });
      at += 2;
      return { ch, from, marks };
    });
    at += 4;
    pages.push({ word, letters, start, end: at });
  }
  // Two complete transmissions in an ordinary 15-second visit. A short
  // message can repeat, and a dit always lasts at least one rendered frame.
  const unit = Math.max(1/meta.fps, Math.min(.2, 15/(pages[1]?.end ?? at)));
  function sample(time) {
    const now = Math.floor(time/unit + 1e-8) % at;
    const page = pages.find(p => now < p.end);
    const current = page.letters.findLastIndex(letter => letter.from <= now);
    const pulse = page.letters[current].marks.findIndex(mark => now >= mark.start && now < mark.end);
    return { page, current, pulse };
  }
  return { pages, unit, sample };
}

const mint = '#8cead6', gold = '#ffbf63', white = '#f1f8ed';
function block(ctx, word, cx, cy, size, active = -1) {
  const left = Math.round(cx - (word.length*6-1)*size/2);
  const top = Math.round(cy - 2.5*size);
  for (let i=0; i<word.length; i++) {
    ctx.fillStyle = i === active ? gold : white;
    FONT[word[i]].forEach((row,y) => {
      for (let x=0;x<5;x++) if (row[x]==='1')
        ctx.fillRect(left+(i*6+x)*size, top+y*size, size, size);
    });
  }
}

function mark(ctx, symbol, x, y, diameter, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const width = symbol==='.' ? diameter : diameter*3;
  ctx.roundRect(x-width/2, y-diameter/2, width, diameter, diameter/2);
  ctx.fill();
}

export default function morse({ text = meta.options.text, seed = 0 } = {}) {
  const { sample } = morsePlan(text, seed);
  const frame = () => ' ';
  frame.paint = (ctx, w, h, time) => {
    const {page, current, pulse} = sample(time);
    ctx.save();
    ctx.scale(w/1854,h/206);
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 23px monospace';
    ctx.fillStyle = '#102938';
    ctx.fillRect(0,0,434,206);
    ctx.fillStyle = mint;
    ctx.fillText('MORSE CODE', 163, 35);
    mark(ctx,'.',137,34,15,pulse>=0 ? gold : '#557782');
    block(ctx,page.word,217,101,Math.min(14,Math.floor(390/(page.word.length*6-1))),current);

    ctx.fillStyle = mint;
    ctx.fillText('DOT', 124, 170);
    ctx.fillText('DASH', 273, 170);
    mark(ctx,'.',100,169,16,mint);
    mark(ctx,'-',229,169,16,mint);

    const lane = 1380/page.letters.length;
    page.letters.forEach(({ch,marks},i) => {
      const x = 454 + lane*(i+.5);
      const active = i===current;
      if (active) {
        ctx.fillStyle = '#2a2823';
        ctx.fillRect(x-lane/2+6,12,lane-12,182);
        ctx.fillStyle = gold;
        ctx.fillRect(x-lane/2+6,188,lane-12,6);
      } else if (i && i!==current+1) {
        ctx.fillStyle='#26424c';
        ctx.fillRect(Math.round(x-lane/2),39,2,128);
      }
      block(ctx,ch,x,66,11,active ? 0 : -1);
      const units = marks.reduce((n,m)=>n + m.end-m.start,0) + (marks.length-1)*.65;
      const size = Math.min(24,(lane-42)/units);
      let left = x-units*size/2;
      marks.forEach(({symbol,start,end},j) => {
        const width = size*(end-start);
        const center = left+width/2;
        mark(ctx,symbol,center,139,size,active ? (pulse===j ? white : gold) : mint);
        if (active && pulse===j) {
          ctx.fillStyle=white;
          ctx.fillRect(center-width/2,162,width,4);
        }
        left += width+.65*size;
      });
    });
    ctx.restore();
  };
  return frame;
}
