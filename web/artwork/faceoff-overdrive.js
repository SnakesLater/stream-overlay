import {replayState} from '../faceoff-replay.js';

const W = 1854, H = 206, M = W / 2, D = '#06121e', iv = '#fff0d3', A = '#ff965e', B = '#63eee7';
const clamp = x => Math.max(0, Math.min(1, x)), ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));

export function updatedRecords(records, [a, b]) {
  if (!records || !a && !b) return records;
  // W/L/D for each player. The pair is stored from the left player's perspective.
  const result = a === b ? [2, 2] : a > b ? [0, 1] : [1, 0];
  const plus = (row, side) => row.map((n, j) => n + Number(j === result[side]));
  return {pair: plus(records.pair, 0), lifetime: records.lifetime.map(plus)};
}

// Pick once per challenge. The chat message ID keeps all live viewers in sync.
// Each of the 12 ordered pairs has eight looks: six plain, one tail per side.
export function fighterBodies(messageId, preview = '', previous) {
  if (preview === 'armor') return [{build:'standard'}, {build:'heavy'}];
  if (preview === 'tail') return [{build:'agile', tail:true}, {build:'compact'}];
  let seed = 2166136261;
  for (const ch of messageId || '') seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  const roll = messageId ? (seed >>> 0) % 96 : Math.floor(Math.random() * 96);
  const builds = ['standard', 'heavy', 'agile', 'compact'];
  if (previous) {
    // Change both silhouettes without alternating between two fixed pairs.
    const pairs = builds.flatMap(left=>builds.map(right=>[left,right]))
      .filter(([a,b])=>a!==b && a!==previous[0].build && b!==previous[1].build
        && !(a===previous[1].build && b===previous[0].build));
    const choices = pairs[roll % pairs.length];
    return choices.map((build,i)=>({build,tail:Math.floor(roll/12)===6+i}));
  }
  const left = builds.splice(roll % 4, 1)[0];
  const right = builds[Math.floor(roll / 4) % 3];
  const accessory = Math.floor(roll / 12);
  return [{build:left, tail:accessory === 6}, {build:right, tail:accessory === 7}];
}

export function paintOverdrive(c, round, images, ms, clock, still, promo = 0) {
  const t = still ? 0 : ms / 1000, state = replayState(round, ms, clock);
  const users = round.fighters.map(f => f.name), names = round.fighters.map(f => f.code);
  const sides = round.fighters.map((f, i) => {
    const fallback = i ? B : A;
    if (round.demo || !/^#[0-9a-f]{6}$/i.test(f.color)) return fallback;
    // Preserve the hue of dark chat colors while keeping text readable on navy.
    const rgb = f.color.slice(1).match(/../g).map(n => parseInt(n, 16));
    if (rgb[0]*.3 + rgb[1]*.6 + rgb[2]*.1 >= 140) return f.color;
    return '#' + rgb.map(n => Math.round(n*.45 + 140).toString(16)).join('');
  });
  const winner = state.lead === 0 ? -1 : state.lead > 0 ? 0 : 1;
  let phase, score, hit = M;
  function r(x, y, w, h, f) {
    c.fillStyle = f;
    c.fillRect(x, y, w, h)
  }
  function p(f, ...a) {
    c.fillStyle = f;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    for (let j = 2; j < a.length; j += 2) c.lineTo(a[j], a[j + 1]);
    c.closePath();
    c.fill()
  }
  function line(f, w, ...a) {
    c.strokeStyle = f;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    for (let j = 2; j < a.length; j += 2) c.lineTo(a[j], a[j + 1]);
    c.stroke()
  }
  function circle(x, y, R, f, w = 0, a = 0, b = 7) {
    c.beginPath();
    c.arc(x, y, R, a, b);
    if (w) {
      c.strokeStyle = f;
      c.lineWidth = w;
      c.stroke()
    } else {
      c.fillStyle = f;
      c.fill()
    }
  }
  function glow(x, y, R, f) {
    let g = c.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, f);
    g.addColorStop(1, f.slice(0, 7) + '00');
    r(x - R, y - R, 2 * R, 2 * R, g)
  }
  function txt(str, x, y, size, f = iv, align = 'center', big = false, max = W) {
    c.fillStyle = f;
    c.textAlign = align;
    c.font = (big ? 'italic 1000 ' : 'bold ') + size + 'px ' + (big ? 'system-ui' : 'monospace');
    c.fillText(str, x, y, max)
  }
  function both(fn) {
    for (let i = 0; i < 2; i++) {
      c.save();
      if (i) {
        c.translate(W, 0);
        c.scale(-1, 1)
      }
      fn(i, sides[i], i ? W - hit : hit);
      c.restore()
    }
  }
  const noise = i => {
    let a = Math.sin(i * 267.13 + 64) * 7813;
    return a - Math.floor(a)
  };
  function face(i, x, y, size) {
    if (!round.demo) {
      const image = images[i];
      c.save();
      c.translate(x, y);
      if (i) c.scale(-1, 1);
      if (image?.naturalWidth) {
        const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
        const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
        c.drawImage(image, -w / 2, -h / 2, w, h);
      } else {
        circle(0, 0, size * .45, D);
        txt(names[i].slice(0, 2), 0, size * .14, size * .4, sides[i]);
      }
      c.restore();
      return;
    }
    c.save();
    c.translate(x, y);
    c.scale(size / 100, size / 100);
    const col = sides[i], dark = '#121529', shadow = i ? '#287790' : '#bc4132',
          light = i ? '#bdfffa' : '#ffce83';
    // Exhibition emotes use the same palette at portrait and fighter scale.
    if (names[i] === 'Bolt') {
      line(dark,7,-22,-27,-31,-48);circle(-31,-48,8,dark);circle(-31,-48,5,iv);
      p(dark,-49,-22,-33,-37,32,-37,48,-20,48,22,28,40,-29,40,-49,19);
      r(-55,-9,9,25,shadow);r(-43,-20,84,39,col);r(-32,-31,62,16,col);
      r(-30,15,60,18,shadow);r(-32,-17,70,33,dark);
      r(-20,-9,10,18,light);r(16,-9,10,18,light);
      for(let x=-14;x<=14;x+=7)r(x,21,4,8,dark);
      r(-29,-29,25,4,iv);
    } else if (names[i] === 'Hoot') {
      p(dark,-54,-49,0,-30,54,-49,47,13,23,40,0,47,-27,38,-46,15);
      p(col,-44,-38,0,-21,44,-38,37,15,0,39,-37,15);
      for(const x of [-20,20]){
        circle(x,0,23,dark);circle(x,0,18,iv);circle(x+4,-2,11,dark);circle(x+7,-6,4,iv);
      }
      p(shadow,-43,-32,0,-17,43,-32,0,-4);
      p('#ffc55e',-10,13,0,7,10,13,0,30);
    } else if (names[i] === 'Shade') {
      circle(0,-4,43,dark);
      p(dark,-43,-4,43,-4,54,45,26,35,10,48,-9,35,-27,46,-54,38);
      circle(0,-4,36,col);
      p(col,-36,-4,36,-4,44,33,24,24,10,37,-9,25,-28,36,-44,31);
      p(light,-33,-13,-18,-32,11,-36,-11,-27);
      for(const x of [-12,21]){circle(x,-3,10,dark);circle(x+3,-6,3,iv)}
      p(dark,-9,13,24,12,14,25,1,26);
      p(iv,-3,13,5,13,1,20);
    } else if (names[i] === 'Drift') {
      circle(0,6,43,dark);circle(0,6,36,shadow);
      for(const x of [-26,26]){
        circle(x,-21,24,dark);circle(x,-21,18,col);
        circle(x,-21,13,iv);circle(x+5,-21,8,dark);
      }
      p(dark,-53,3,-37,-12,37,-12,53,3,49,24,24,40,-24,40,-49,24);
      p(col,-46,5,-31,-12,31,-12,46,5,41,20,20,34,-20,34,-41,20);
      line(dark,5,-34,9,-12,18,20,18,38,8);
      r(-3,-3,4,5,dark);r(10,-3,4,5,dark);
    } else {
      // Nova, a fox, and Comet, a lynx.
      p(dark, -55, -53, -19, -39, 2, -43, 23, -36, 49, -56, 44, -12, 57, 4, 43, 7, 52, 20, 16, 46, -9, 45, -51,
        25, -41, 13, -60, 8, -48, -8);
      p(col, -49, -46, -17, -31, 6, -37, 24, -29, 43, -46, 37, -10, 49, 0, 34, 6, 43, 18, 16, 37, -9, 39, -40, 23,
        -30, 12, -51, 5, -40, -6);
      p(shadow, -42, -36, -19, -25, -36, -13);
      p(shadow, 37, -35, 33, -14, 23, -23);
      p(shadow, -40, -5, -14, 4, -22, 14, -43, 4, -30, 5);
      p(light, -34, 18, -8, 10, 6, 16, 25, 7, 40, 13, 17, 34, -7, 33);
      p(dark, -26, -15, 5, -3, 2, 9, -9, 10, -20, 3);
      p(dark, 19, -4, 36, -17, 32, 1, 23, 7, 19, 6);
      p('#ffffff', -16, -5, -4, 0, -6, 6, -12, 4);
      p('#ffffff', 24, -1, 31, -7, 27, 1, 24, 3);
      p(dark, 4, 14, 21, 13, 15, 20, 10, 20);
      line(dark, 2, 13, 19, 12, 24, 6, 26);
      if (names[i] === 'Comet') {
        p(dark, -27, -31, -13, -61, -13, -32, 3, -47, 1, -34, 24, -50, 15, -29, 4, -18, -7, -25, -6, -16);
        line(iv, 4, -34, 10, -18, 15);
        line(iv, 3, -33, 16, -21, 20)
      } else {
        p(light, -19, -30, -6, -22, 1, -33, 15, -27, 10, -10);
        p(iv, -49, -45, -31, -38, -44, -28)
      }
    }
    c.restore()
  }
  function burst(x, y, col) {
    glow(x, y, 108, col + 'b0');
    for (let j = 0; j < 36; j++) {
      let a = j * 2.4 + t * .4, L = 19 + noise(j) * 64 + 8 * Math.sin(j + t * 8);
      let dx = Math.cos(a), dy = Math.sin(a);
      line(j % 3 ? col : iv, j % 3 ? 2 : 4, x + dx * 14, y + dy * 14, x + dx * L, y + dy * L * .77)
    }
    p(iv, x - 60, y, x - 9, y - 7, x, y - 64, x + 8, y - 8, x + 54, y, x + 8, y + 7, x, y + 62, x - 9, y + 6);
    circle(x, y, 15, 'white')
  }
  function beam(x, y, end, col, ascii) {
    if (!phase) {
      glow(x, y, 55, col);
      circle(x, y, 16 + Math.sin(t * 6) * 3, iv);
      return
    }
    const len = end - x;
    r(x, y - 17, len, 34, col + '34');
    r(x, y - 6, len, 12, col);
    r(x, y - 2, len, 4, iv);
    for (let j = 0; j < 38; j++) {
      let dx = (noise(j) + t * (.4 + noise(j + 30) * .5)) % 1 * len, dy = (noise(j + 13) - .5) * 49;
      if (ascii)
        txt(j % 3 ? '›' : '»', x + dx, y + dy + 6, 21, j % 3 ? col : iv);
      else
        r(x + dx, y + dy, Math.min(len - dx, 7 + noise(j + 21) * 63), 2, col)
    }
    for (let d of [-1, 1]) {
      let last = y;
      for (let k = 16; k < len; k += 16) {
        let z = y + d * (6 + noise(k + Math.floor(t * 12)) * 16);
        line(col, 2, x + k - 16, last, x + k, z);
        last = z
      }
    }
  }

  const gold = '#ffcd57';
  function crown(x, y) {
    c.save();
    c.translate(x, y);
    p(gold,-15,-8,-7,-2,0,-12,7,-2,15,-8,11,6,-11,6);
    r(-11,8,22,3,gold);
    p('#ba591b',-11,3,0,-1,11,3,11,6,-11,6);
    p(iv,0,-6,3,0,0,4,-3,0);
    c.restore();
  }
  function titlePlate(title) {
    // Centered on each nameplate, clear of the record bar and score.
    for (let side=0;side<2;side++) {
      const x = side ? W-526 : 526;
      c.save();
      c.translate(x,17);
      if (side !== title.holder) {
        p(D,-140,-17,140,-17,121,16,-121,16);
        txt('CHALLENGER',0,8,22,sides[side]);
      } else {
        p(D,-215,-17,215,-17,195,17,-195,17);
        p(gold,-208,-15,208,-15,191,14,-191,14);
        p('#392713',-199,-13,197,-13,182,11,-184,11);
        p(gold,-130,-13,3,-13,-10,11,-142,11);
        for (const dx of [-178,-146]) r(dx,-2,4,4,iv);
        circle(-160,0,17,gold);
        circle(-160,0,15,D);
        crown(-160,0);
        txt('CHAMPION',-69,7,22,D);
        const run = title.streak===1 ? '1 WIN' : title.streak+'-WIN STREAK';
        txt(run,89,7,21,iv,'center',false,166);
      }
      c.restore();
    }
  }
  function countdown() { return ms < clock.spam ? 'READY' : Math.max(1, Math.ceil((clock.close - ms) / 1000)) }
  function message() {
    if (state.replay - state.reversal < 1300) return 'LEAD REVERSAL';
    return ms > clock.end - 320 ? 'FINAL HIT' : 'BEAM CLASH';
  }
  function scope() {
    r(0, 0, W, H, D);
    for (let j = 0; j < W; j += 24) r(j, 0, 1, H, '#112c38');
    for (let j = 6; j < H; j += 24) r(0, j, W, 1, '#112c38');
    both((i, f, end) => {
      glow(111, 103, 170, f + '35');
      circle(111, 103, 86, f + '88', 1);
      for (let j = 0; j < 80; j++) {
        let a = j * Math.PI / 40;
        line(
            f, j % 5 ? 1 : 3, 111 + Math.cos(a) * 88, 103 + Math.sin(a) * 88,
            111 + Math.cos(a) * (j % 5 ? 91 : 97), 103 + Math.sin(a) * (j % 5 ? 91 : 97))
      }
      for (let j = 0; j < 3; j++) circle(111, 103, 77, f, 4, t * .32 + j * 2.095, t * .32 + j * 2.095 + 1.4);
      face(i, 111, 109, 110 + (still ? 0 : Math.min(20, state.heat[i] * 10)));
      for (let j = 0; j < 26; j++) r(225 + j * 16, 154, 12, 17, j < score[i] * 5 + 1 ? f : f + '29');
      for (let j = 0; j < 46; j++) r(226 + j * 12, 23, j % 5 ? 4 : 8, 3, f);
      if (phase !== 2) {
        for (let j = 0; j < 16; j++) {
          let h = (2 + noise(j) * 22) * (.72 + .28 * Math.sin(t * 7 + j));
          r(587 + j * 4, 104 - h, 2, 2 * h, f + '99')
        }
      }
      beam(739, 104, end, f, true);
    });

    if (!phase) {
      circle(M, 101, 51, '#245162', 5);
      circle(
          M, 101, 51, B, 5, -1.57,
          -1.57 + Math.PI * 2 * Math.max(0, Math.min(1, (clock.close - ms) / (clock.close - clock.spam))));
      txt(countdown(), M, ms < clock.spam ? 110 : 125, ms < clock.spam ? 28 : 66);
    }
    for (let i = 0; i < 2; i++) {
      const f = sides[i], x = i ? W - 225 : 225, align = i ? 'right' : 'left';
      txt(users[i], x, 60, 25, f, align, false, 414);
      if (round.title?.holder === i) {
        const streak = round.title.streak;
        crown(i ? W-405 : 405,51);
        txt(streak === 1 ? '1 WIN' : streak+'-WIN STREAK',i ? W-518 : 518,60,23,gold);
      }
      txt(names[i], x, 127, 60, iv, align, false, 354);
      txt(i ? '‹‹‹' : '›››', i ? W - 675 : 675, 116, 37, f)
    }
    r(M - 179, 0, 358, 40, '#184147');
    txt('MAGI // OVERDRIVE', M, 29, 24, '#b0fff4');

    txt('SEND  ' + names.join('  OR  '), M, 187, 24, iv, 'center', false, 530);
  }
  // Local sprite coordinates: feet at y=19, beam hand at (27,-4).
  // Keep those anchors fixed across stances, including reflected right fighters.
  function fighterBody(i, f) {
    const {build, tail} = round.bodies?.[i] ?? {};
    const k = '#131527', metal = i ? '#3c7580' : '#943e38';
    if (tail) {
      p(k, -6, 3, -15, 9, -27, 10, -36, 6, -43, -4, -44, -13, -34, -8, -26, 0, -11, -3);
      p(f, -8, 3, -17, 7, -27, 8, -35, 4, -40, -4, -41, -10, -35, -6, -27, 2, -13, 0);
      p(iv, -41, -10, -34, -5, -31, -1, -35, -2, -34, 2, -39, -3);
    }
    if (build === 'heavy') {
      // Wide boots, plated shoulders and a braced cannon.
      p(k, -14, 1, 8, 1, 16, 13, 21, 14, 21, 19, 5, 19, -2, 10, -8, 19, -27, 19, -27, 13, -21, 12);
      p(metal, -13, 6, -4, 8, -10, 16, -22, 16, -20, 12);
      p(f, 1, 7, 9, 6, 16, 16, 8, 16);
      p(k, -24, -9, -17, -14, 5, -13, 12, -7, 9, 6, -14, 8, -18, 1, -25, 1);
      p(metal, -22, -8, -16, -12, -9, -10, -13, -1, -22, -2);
      r(-21, -8, 10, 3, f);
      r(-13, 1, 17, 4, metal);
      r(-12, 2, 3, 2, iv);
      face(i, -4, -14, 22);
      p(k, -8, -7, 2, -10, 10, -8, 24, -11, 27, -8, 27, 2, 6, 3, -8, 0);
      r(-5, -6, 9, 5, metal);
      r(8, -7, 16, 7, metal);
      r(9, -7, 14, 2, f);
      for (let x = 10; x <= 18; x += 4) r(x, -4, 2, 3, k);
      r(23, -8, 2, 8, iv);
    } else if (build === 'agile') {
      // Low lunge with a long trailing leg and a raised forward knee.
      p(k, -12, 1, 2, 1, 14, 5, 18, 15, 23, 16, 23, 19, 11, 19, 9, 10, 1, 9,
        -21, 19, -32, 19, -30, 15, -24, 14);
      p(metal, -10, 5, -3, 7, -22, 17, -26, 16);
      p(f, 3, 4, 12, 6, 15, 14, 12, 14, 10, 8, 4, 7);
      p(k, -17, 4, -6, -10, 5, -10, 8, -4, -5, 9);
      p(metal, -13, 4, -5, -6, 1, -5, -5, 6);
      p(f, -15, 3, -13, 1, -4, 6, -6, 8);
      face(i, 1, -13, 21);
      p(k, -7, -6, 1, -8, 10, -5, 24, -8, 27, -4, 24, -1, 8, 1, -5, -1);
      p(f, -4, -5, 8, -3, 21, -6, 21, -3, 8, -1);
      r(21, -6, 2, 4, iv);
    } else if (build === 'compact') {
      // Oversized head, short jacket and paired gauntlets.
      p(k, -11, 7, 7, 7, 12, 15, 16, 15, 16, 19, 3, 19, -2, 14, -6, 19, -19, 19, -18, 15, -14, 14);
      r(-14, 13, 7, 3, metal);
      r(5, 13, 6, 3, f);
      p(k, -15, -5, 9, -5, 13, 12, -17, 12);
      r(-13, 3, 20, 6, metal);
      r(-13, 8, 21, 2, f);
      face(i, -6, -9, 27);
      p(k, 2, 2, 13, -7, 22, -10, 27, -6, 27, 1, 17, 5, 6, 7);
      p(metal, 6, 2, 14, -4, 20, 1, 9, 5);
      r(16, -6, 9, 6, f);
      r(20, -5, 4, 2, iv);
    } else {
      p(k, -9, 0, 5, 0, 14, 15, 18, 15, 18, 19, 5, 19, 0, 9, -9, 19, -23, 19, -21, 14, -17, 13);
      p(metal, -7, 4, 2, 5, -10, 16, -18, 15);
      p(f, 2, 5, 6, 6, 13, 16, 7, 16);
      p(k, -12, -10, 6, -11, 8, 1, 2, 7, -10, 4, -15, -4);
      r(-9, -5, 13, 7, metal);
      r(-8, 2, 11, 2, f);
      p(k, -9, -6, 1, -7, 9, -4, 24, -8, 27, 0, 6, 4, -8, 1);
      r(9, -5, 14, 6, metal);
      r(9, -5, 14, 2, f);
      r(19, -6, 3, 8, iv);
      face(i, -4, -14, 23);
    }
  }

  function sunsetCanyon() {
    let g = c.createLinearGradient(0, 0, 0, H);
    ['#251945', '#a44573', '#fa875b', '#ffce86'].forEach((v, i) => g.addColorStop(i / 3, v));
    r(0, 0, W, H, g);
    for (let j = 0; j < 180; j++) r(noise(j) * W, noise(j + 1) * 80, 3, 2, '#fff6e290');
    glow(M, 113, 171, '#ffb448');
    circle(M, 113, 78, '#ffe6a0');
    for (let j = 0; j < 8; j++) r(M - 79, 74 + j * 10, 158, 1 + j * .7, '#fa945f');
    for (let j = 0; j < 3; j++)
      for (let x = 0; x < W; x += 5) {
        let z = x / 5,
            y = Math.round(
                    (101 + j * 27 + Math.sin(z * .08 + j * 3) * 19 + Math.sin(z * .24) * 7 -
                     32 * Math.max(0, Math.sin(z * .18 + 2 * j)) ** .15 + noise(z) * 6) /
                    4) *
            4;
        r(x, y, 5, H - y, ['#a9435e', '#582c54', '#271f3e'][j])
      }
    r(0, 169, W, 37, '#171628');
    for (let j = 0; j < 150; j++)
      r(Math.floor(noise(j) * W), 171 + noise(j + 8) * 34, noise(j + 3) * 49, 2, '#56314e');
  }

  function battlefield() {
    if (round.landscape) {
      try {
        round.landscape(c, (ms - clock.close + 420) / 1000, still);
      } catch {
        // A scenic canvas failure should not interrupt the match or its score.
        round.landscape = null;
        console.warn('Faceoff landscape unavailable, using Sunset Canyon');
      }
    }
    if (!round.landscape) sunsetCanyon();
    both((i, f, end) => {
      p(D, 0, 0, 706, 0, 659, 43, 0, 43);
      p(f, 0, 43, 659, 43, 651, 49, 0, 49);
      for (let j = 0; j < 20; j++)
        p(j < score[i] * 2 + 2 ? f : '#473548', 290 + j * 18, 12, 304 + j * 18, 12, 296 + j * 18, 32,
          282 + j * 18, 32);
      let x = 408 -
          (still ? 0 : 24 * (1 - ease((ms - (clock.close - 300)) / 650)) - 7 * Math.min(3, state.heat[i])),
          y = 123;
      if (!still && ms > clock.end && winner === 1 - i) x -= ease((ms - clock.end) / 300) * 74;
      glow(x, y, 120, f + 'b8');
      for (let j = 0; j < 40; j++) {
        let z = (noise(j) + t * .8) % 1;
        r(x + noise(j + 42) * 176 - 88, 171 - 113 * z, 3, 7, f)
      }
      c.save();
      c.translate(x, y);
      c.scale(3, 3);
      if (promo) {
        // Keep the beam hand fixed while lifting both boots above the banner.
        const scale = 1 - .17 * promo;
        c.translate(27, -4);
        c.scale(scale, scale);
        c.translate(-27, 4);
      }
      fighterBody(i, f);
      c.restore();
      let reach = still ? Number(ms >= clock.contact) : ease((ms - (clock.contact - 400)) / 400);
      if (reach === 0)
        beam(x + 82, 112, end, f, false);
      else {
        const z = x + 82 + (end - x - 82) * reach;
        beam(x + 82, 112, z, f, false);
        if (reach < 1) glow(z, 112, 46, f);
        if (!still)
          for (const q of state.pulses[i]) {
            let px = x + 82 + q * (end - x - 82);
            glow(px, 112, 41, f);
            circle(px, 112, 10, iv)
          }
      }
    });
    if (ms >= clock.contact) {
      burst(hit, 112, '#fff4ac');
      for (let i = 0; i < 2; i++)
        circle(hit, 112, 42 + 6 * Math.sin(6 * t), sides[i], 3, i * Math.PI + t, i * Math.PI + t + 2.3);
    }
    if (ms < (clock.contact - 400)) {
      glow(M, 106, 134, '#260d2b');
      txt('NOW KITH!', M, 126, 51, iv, 'center', true)
    }
    for (let i = 0; i < 2; i++) {
      let x = i ? W - 26 : 26;
      const defending = round.title?.holder === i;
      if (defending) crown(i ? W-33 : 33,21);
      txt(users[i] + ' / ' + names[i], defending ? (i ? W-59 : 59) : x, 31, 25,
          defending ? gold : iv, i ? 'right' : 'left', false, defending ? 212 : 249);
      if (ms >= clock.contact) txt(score[i], i ? W - 713 : 713, 43, 43, iv)
    }
    if (round.landscape) {
      p(D, M-145,0, M+145,0, M+124,39, M-124,39);
      txt(round.arenaName.replaceAll('-', ' ').toUpperCase(), M, 28, 24, iv, 'center', false, 237);
    } else txt('OVERDRIVE', M, 33, 29, iv, 'center', true);
    p(D, M - 280, 166, M + 280, 166, M + 252, 206, M - 252, 206);
    txt(ms < clock.contact ? 'CHARGE LOCKED' : message(), M, 195, 25, iv);
  }
  function impact() {
    r(0, 0, W, H, '#151120');
    both((i, f, end) => {
      p(f, 0, 0, 707, 0, 572, 206, 0, 206);
      for (let x = 0; x < 620; x += 12)
        for (let y = 0; y < 210; y += 12) circle(x, y, 1 + 3 * (x / 620), '#1b11294d');
      for (let j = 0; j < 60; j++) {
        let y = noise(j) * 210;
        let x = noise(j + 8) * 390;
        p('#130b254d', x, y, x + 180, y + (102 - y) * .36, x, y + 5)
      }
      c.save();
      c.translate(238 - (still ? 0 : 205 * (1 - ease(ms / 480))), 110);
      c.rotate(-.15);
      face(i, 0, 0, 254);
      c.restore();

      p('#131528', 300, 154, 381, 34, 680, 34, 601, 154);
      for (let j = 0; j < 3; j++)
        p(f, 622 + j * 17, 155, 634 + j * 17, 155, 719 + j * 17, 34, 707 + j * 17, 34);
      if (phase === 2 && winner === i) {
        glow(202, 100, 156, f + '60');
        for (let j = 0; j < 36; j++)
          r(noise(j) * 300, (noise(j + 59) * 206 + t * 110) % 206, 5, 9, j % 2 ? f : iv);
      } else if (phase === 2 && winner !== -1)
        r(0, 0, 601, 155, '#07101c65');
    });
    const records = phase === 2 ? updatedRecords(round.records, state.score) : round.records;
    for (let i = 0; i < 2; i++) {
      const x = i ? W - 497 : 497;
      txt(users[i], x, 79, 33, iv, 'center', false, 231);
      txt(names[i], x, 126, 33, sides[i], 'center', true, 201);
      if (phase === 2) txt(score[i], i ? W - 793 : 793, 124, 83, sides[i], 'center', true, 114);
    }
    const title = phase === 2 ? round.resultTitle : round.title;
    if (title) titlePlate(title);
    if (title && phase === 2) {
      txt(title.holder === round.title.holder ? 'TITLE DEFENDED' : 'NEW CHAMPION', M, 29, 25, gold);
    } else txt('MAGI // OVERDRIVE', M, 29, 23, iv);
    if (phase !== 2)
      txt('VS', M, 124, 93, iv, 'center', true);
    else
      txt(state.quiet ? 'VOID' : winner === -1 ? 'DRAW' : '–', M, 108, 39, iv);
    const verdict = state.quiet ? 'NO VOTES' :
        winner === -1           ? 'DRAW' :
                        users[winner] + ' WINS' + (Number.isFinite(state.reversal) ? ' // COMEBACK' : '');
    txt(phase === 2 ? verdict : 'CHALLENGE ACCEPTED', M, 154, 23,
        winner < 0 || phase === 1 ? iv : sides[winner], 'center', false, 502);
    recordBar(records);
  }
  function recordBar(data) {
    r(0, 163, W, 43, D);
    if (!data) {
      txt('RECORDS UNAVAILABLE', M, 193, 23);
      return
    }
    const [left, right, draws] = data.pair;
    for (let i = 0; i < 2; i++) {
      const [w, l, d] = data.lifetime[i], x = i ? W - 301 : 301;
      txt('LIFETIME   ' + w + 'W  ' + l + 'L  ' + d + 'D', x, 194, 26, sides[i], 'center', false, 570);
      r(i ? W - 615 : 613, 170, 2, 29, sides[i]);
    }
    if (left + right + draws === 0)
      txt('FIRST MEETING', M, 194, 25);
    else {
      txt(left + 'W', M - 238, 194, 27, A, 'center', false, 124);
      txt('HEAD TO HEAD  /  ' + draws + (draws === 1 ? ' DRAW' : ' DRAWS'), M, 193, 22, iv, 'center', false,
          355);
      txt(right + 'W', M + 238, 194, 27, B, 'center', false, 124);
    }
  }
  function wipe(a, b, u, kind) {
    if (still) return u < .5 ? a() : b();
    if (u <= 0) return a();
    if (u >= 1) return b();
    a();
    let q = ease(u);
    if (kind === 1) {
      const h = 124 * q;
      c.save();
      c.beginPath();
      c.rect(0, H / 2 - h, W, 2 * h);
      c.clip();
      b();
      c.restore();
      for (const d of [-1, 1]) {
        let y = H / 2 + h * d;
        r(0, y - 2, W, 4, iv);
        r(0, y + 4 * d, W, 4, B);
      }
      return
    }
    const x = kind === 2 ? W + 160 - (W + 320) * q : -132 + (M + 270) * q;
    c.save();
    c.beginPath();
    if (kind === 2) {
      c.moveTo(x, 0);
      c.lineTo(W + 200, 0);
      c.lineTo(W + 200, H);
      c.lineTo(x - 100, H)
    } else {
      c.moveTo(0, 0);
      c.lineTo(x, 0);
      c.lineTo(x + 98, H);
      c.lineTo(0, H);
      c.moveTo(W, 0);
      c.lineTo(W - x, 0);
      c.lineTo(W - x - 98, H);
      c.lineTo(W, H)
    }
    c.clip();
    b();
    c.restore();
    if (kind === 2) {
      for (let j = 0; j < 5; j++) line(j === 1 ? iv : B, 13 - j * 2, x - j * 18, 0, x - 100 - j * 18, H)
    } else
      both((i, f) => {
        for (let j = 0; j < 3; j++) line(j === 0 ? iv : f, 10 - j * 2, x + j * 17, 0, x + 98 + j * 17, H)
      })
  }

  function intro() {
    phase = 1;
    impact()
  }
  function charge() {
    phase = 0;
    score = [0, 0];
    for (const v of round.votes)
      if (ms >= clock.ready + v.time) score[v.side]++;
    scope();
  }
  function arena() {
    phase = ms < clock.contact - 400 ? 0 : 1;
    score = state.score;
    hit = M + 346 * Math.tanh(state.lead / 5) + 6 * Math.sin(t * 14);
    if (!still && winner >= 0) hit += ((winner ? 479 : W - 479) - hit) * ease((ms - clock.end) / 300);
    battlefield();
  }
  function result() {
    phase = 2;
    score = state.score;
    impact()
  }
  c.save();
  if (ms < 3100)
    wipe(intro, charge, (ms - 2280) / 760, 0);
  else if (ms < clock.close - 420)
    charge();
  else if (ms < clock.close + 200)
    wipe(charge, arena, (ms - clock.close + 420) / 620, 1);
  else if (ms < clock.end)
    arena();
  else
    wipe(arena, result, (ms - clock.end) / 520, 2);
  c.restore();
}
