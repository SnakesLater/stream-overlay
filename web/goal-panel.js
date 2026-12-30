// Project the server snapshot onto a deterministic board. The scheduler owns the visible clock.
const pi = Math.PI, sin = Math.sin, cos = Math.cos;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b)), ease = (x) => 1 - (1 - clamp(x)) ** 3;
const rng = i => {
  const v = sin(i * 44.913 + 7.721) * 52937;
  return v - Math.floor(v);
};
const W = 1854, H = 206, cyan = '#69f1da', gold = '#ffd176', paper = '#fff2d5', red = '#ff846c',
      blue = '#74ccff', dim = '#8caac1';
const ally = [
  '      11         ', '    122211       ', '     132221  1   ', '  1   133221111  ', '12211113344422311',
  ' 1332222233331111', '12211113344422311', '  1   133221111  ', '     132221  1   ', '    122211       ',
  '      11         '
];
const rival = [
  ' 11       11   ', '  22     2221  ', '   33111331    ', ' 111233332111  ', '12221444412221 ',
  ' 111233332111  ', '   33111331    ', '  22     2221  ', ' 11       11   '
];

export function brickWall(target) {
  const step = Math.ceil(target / 250), count = Math.ceil(target / step),
        cols = Math.min(count, Math.ceil(Math.sqrt(10 * count))), rows = Math.ceil(count / cols);
  const pitch = Math.min(58, 1468 / cols), h = Math.min(22, 85 / rows);
  const cells = Array.from({length: count}, (_, i) => ({
    x: 770 + (i % cols - (cols - 1) / 2) * pitch,
    y: 13 + Math.floor(i / cols) * h,
    w: pitch - 3,
    h: h - (h < 10 ? 1.5 : 3),
    i
  }));
  // Break exposed bricks in clusters. Replaying this order restores the same holes after a reload.
  const order = [], heads = Array.from({length: cols}, (_, i) => cells.filter((a) => a.i % cols === i));
  let center = 0;
  for (let i = 0; i < count; i++) {
    const open = heads.filter((a) => a.length);
    if (i % 7 === 0) center = open[Math.floor(rng(900 + i) * open.length)].at(-1).x;
    const d = (a) => Math.abs(a.at(-1).x - center) - a.at(-1).y * pitch * 2 / h;
    const col = open.reduce((a, b) => d(a) < d(b) ? a : b);
    order.push(col.pop());
  }
  return {order, step};
}

let cachedWall;

export function drawGoal(c, kind, goal, clock, arrival, reduced, viewport) {
  c.save();
  c.translate(viewport.x, viewport.y);
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  if (reduced) {
    clock = 0;
    arrival = null;
  }
  const {target, leader} = goal;
  const amount = arrival ? arrival.total - arrival.before : 0;
  const total = arrival?.total ?? goal.total;
  const ship = kind === 'gift' && arrival && clock < 3.7 ? {before: arrival.before, pilot: arrival.name, amount} : null;
  const ball = kind === 'bits' && arrival && arrival.before < target ? {from: arrival.before, amount, name: arrival.name} : null;
  if (kind === 'gift')
    fleetFrame();
  else
    ballFrame();
  c.restore();
  function box(x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function text(s, x, y, size, col = paper, align = 'left', max = 1854) {
    c.fillStyle = col;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.font = 'bold ' + size + 'px monospace';
    c.fillText(s, x, y, max);
  }
  function line(x, y, a, b, col, w = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  function dot(x, y, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, pi * 2);
    c.fill();
  }
  function halo(x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + '00');
    box(x - r, y - r, 2 * r, 2 * r, g);
  }
  function background(second) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, second ? '#081626' : '#081122');
    g.addColorStop(1, second ? '#08111c' : '#102539');
    box(0, 0, W, H, g);
    for (let i = 0; i < 210; i++) {
      let x = (rng(i) * 1560 - clock * (i % 3 + 1) * 1.5 % 1560 + 1560) % 1560, y = rng(i + 400) * 206;
      box(x | 0, y | 0, i % 8 ? 2 : 3, 2, i % 8 ? '#36516a' : '#8bbdd6');
    }
    for (let x = 31; x < 1536; x += 47)
      for (let y = 10; y < 206; y += 47) box(x, y, 2, 2, '#54748b');
  }
  function hud(progress, limit, label, person, color, unit) {
    box(1540, 0, 314, H, '#071823');
    box(1540, 0, 2, H, '#406674');
    const n = Math.max(0, limit - progress);
    text(label, 1564, 23, 18, color);
    text(n ? n.toLocaleString() : 'CLEAR', 1562, 72, 53, n ? paper : color, 'left', 161);
    if (n) text('TO GO', 1827, 83, 22, dim, 'right');
    for (let i = 0; i < 24; i++)
      box(1564 + 11 * i, 108, 8, 11, (i + 1) / 24 <= progress / limit ? color : '#244557');
    text(
        progress.toLocaleString() + ' / ' + limit.toLocaleString() + ' ' + unit, 1564, 143, 21, paper, 'left',
        267);
    text(
        person     ? 'LAST  ' + person :
            leader ? 'TOP  ' + leader.name + '  ' + leader.amount.toLocaleString() :
                     'AWAITING SIGNAL',
        1564, 180, 18, dim, 'left', 265);
  }
  function craft(x, y, k, friendly, i, tilt = 0) {
    const art = friendly ? ally : rival,
          colors = friendly ? ['', '#19617d', '#32becc', cyan, paper] : ['', '#793e52', '#d45056', red, gold];
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(tilt);
    c.scale(friendly ? -k : k, k);
    c.translate(-art[0].length / 2, -art.length / 2);
    if (friendly) {
      box(-3, 4, 5, 3, '#2aa0d6');
      box(-6 - 2 * sin(i + clock * 9), 5, 9, 1, paper);
    }
    for (let r = 0; r < art.length; r++)
      for (let j = 0; j < art[r].length; j++)
        if (+art[r][j]) box(j, r, 1.03, 1.03, colors[+art[r][j]]);
    c.restore();
  }
  function place(i, side) {
    const rows = target <= 3 ? target : target <= 18 ? 3 : 5, col = Math.floor(i / rows), row = i % rows;
    let x = side ? 1028 + col * Math.min(120, 425 / Math.max(1, Math.ceil(target / rows) - 1)) :
                   470 - col * Math.min(118, 410 / Math.max(1, Math.ceil(target / rows) - 1));
    const y = (row + 0.5) * (151 / rows) + 22;
    return [
      x + (side ? 1 : -1) * Math.abs(row - (rows - 1) / 2) * 13 + 4 * sin(i + clock * 1.4),
      y + sin(i * 7 + clock * 2) * (side ? 7 : 3)
    ];
  }
  function fleetFrame() {
    background(false);
    const age = ship ? clock : 0;
    const progress = ship ? clamp(age / 3.7) : 1;
    const joined = Math.min(total, target), from = ship ? Math.min(ship.before, target) : joined;
    // A batch arrives in a staggered wave. The HUD advances on impact.
    const approach = i => i < from ? 1 : clamp((age - (i - from) * .8 / Math.max(1, joined - from - 1)) / 2.8);
    let defeated = from;
    while (defeated < joined && approach(defeated) >= .57) defeated++;
    const size = target > 36 ? 1.75 : target > 18 ? 2.1 : 3.45;
    halo(755, 200, 288, '#315986a0');
    for (let y = 133; y < 206; y += 3) {
      let r = Math.sqrt(Math.max(0, 450 ** 2 - (583 - y) ** 2));
      box(752 - r, y, r * 2, 3, y < 138 ? '#418397' : y < 146 ? '#1b4761' : '#102539');
      for (let i = 0; i < r * 2; i += 5)
        if (rng(Math.floor(y / 7) * 190 + Math.floor((i - r) / 14)) > 0.47)
          box(752 - r + i, y, 5, 2, y < 149 ? '#386183' : '#21455e');
    }
    text('HOSTILES  /  ' + String(target - defeated).padStart(2, '0'), 26, 15, 17, red);
    text('DEFENDERS  /  ' + String(defeated).padStart(2, '0'), 1516, 15, 17, cyan, 'right');
    text('M A G I   / /   O R B I T A L   G U A R D', 760, 16, 16, dim, 'center');
    const first = joined < target ? joined : -1;
    for (let i = 0; i < target; i++) {
      const [x, y] = place(i, false), [dx, dy] = place(i, true);
      const a = approach(i);
      if (i >= joined || a < 0.57) craft(x, y, size, false, i);
      if (i >= joined) continue;
      const t = ease(a / 0.58), u = dx + (1570 - dx) * (1 - t) - 115 * sin(pi * t);
      let v = dy + (190 - dy) * (1 - t) - 45 * sin(pi * t);
      if (a > 0.42 && a < 0.6) {
        let p = clamp((a - 0.42) / 0.15);
        line(u, v, u + (x - u) * p, v + (y - v) * p, '#28d8c460', 8);
        line(u, v, u + (x - u) * p, v + (y - v) * p, paper, 2);
      }
      if (a >= 0.57 && a < 0.96) {
        let z = (a - 0.57) / 0.39;
        halo(x, y, 65 * (1 - z) + 15, '#ff985cbd');
        for (let j = 0; j < 24; j++) {
          const r = (12 + rng(i * 34 + j) * 52) * z;
          box(x + cos(j * 2.4) * r, y + sin(j * 2.4) * r, 6 * (1 - z), 5 * (1 - z), j % 2 ? gold : red);
        }
      }
      if (a === 1 && first >= 0 && i === Math.floor(clock / 2) % joined) {
        const f = clock / 2 % 1, [ox, oy] = place(first, false);
        v -= sin(pi * clamp((f - 0.46) * 2)) * Math.min(24, dy - 32);
        if (f < 0.86) {
          let q = f / 0.86;
          line(ox + (dx - ox) * q, oy + (dy - oy) * q, ox + (dx - ox) * q + 32, oy + (dy - oy) * q, red, 3);
        }
      }
      if (a < 0.55) {
        line(u, v, u + 85 * (1 - a), v + 12, '#58ecff65', 4);
        halo(u, v, 49, '#5cbfff9a');
      }
      craft(u, v, size, true, i, a < 0.56 ? 0.4 * sin(a * 11) : 0);
    }
    const pilot = arrival?.name;
    text(
        ship              ? ship.pilot + '  //  +' + ship.amount :
            joined === target ? 'ORBIT SECURED' :
            joined        ? 'HOLD THE LINE' :
                            'AWAITING REINFORCEMENTS',
        762, 89, ship ? 29 : 25, ship ? gold : paper, 'center', 410);
    text(
        ship              ? progress < 0.35  ? 'INBOUND' :
                             progress < 0.73 ? 'TARGET LOCK' :
     'IN FORMATION' :
            joined === target ? 'ALL SECTORS CLEAR' :
                            'SECTOR  03',
        762, 118, 16, cyan, 'center');
    hud(defeated === joined ? total : defeated, target, '01   /   SUB GOAL', pilot, cyan, 'SUBS');
  }
  function paddle(x, dir, lift) {
    c.save();
    c.translate(x, 177);
    c.scale(dir, 1);
    c.rotate(0.21 - 0.58 * lift);
    c.lineCap = 'round';
    line(0, 0, 90, 0, '#1c636b', 19);
    line(0, -2, 90, -2, cyan, 13);
    line(9, -4, 83, -4, paper, 3);
    dot(0, 0, 6, '#0a3444');
    dot(0, 0, 3, gold);
    c.restore();
  }
  function ballFrame() {
    background(true);
    if (cachedWall?.target !== target) cachedWall = {...brickWall(target), target: target};
    const {order, step} = cachedWall;
    // Bound visible play time while crediting all Bits, including overflow.
    const damage = ball ? Math.min(total, target) - ball.from : 0;
    const n = Math.min(7, Math.ceil(damage / step));
    const age = ball ? clock : 0, fly = ball ? clamp((age - 1.6) / (0.73 * n)) * n : 0;
    const hit = ball ? Math.min(n, Math.floor(fly + 0.5)) : 0;
    const impact = i => i === n ? total : Math.round(ball.from + damage * i / n);
    const popped = ball ? impact(hit) : total;
    const palette = ['#ff8863', '#ffc66a', '#ffdf91', '#73d6ed', '#3cc7bd'];
    for (let i = 0; i < order.length; i++) {
      const {x, y, w, h} = order[i], fraction = clamp((popped - i * step) / Math.min(step, target - i * step));
      if (fraction === 1) continue;
      const ink = palette[Math.floor((y - 13) / 17) % 5], x0 = x - w / 2;
      box(x0, y, w, h, ink + '54');
      box(x0, y, w * (1 - fraction), h - (h < 8 ? 1 : 3), ink);
      box(x0 + 2, y + 1, w * (1 - fraction) * 0.46, h < 8 ? 1 : 2, '#ffffff76');
      if (fraction > 0) line(x0 + w * 0.3, y, x0 + w * 0.65, y + h, paper, 1.5);
    }
    for (let j = 0; j < 2; j++) {
      let x = j ? 1385 : 148;
      dot(x, 127, 22, '#142d46');
      dot(x, 127, 16, j ? cyan : gold);
      dot(x, 127, 13, '#173345');
      text('✦', x, 128, 19, paper, 'center');
      line(j ? 1508 : 32, 125, j ? 1450 : 90, 153, '#59718b', 4);
    }
    const power = ball ? clamp(age / 0.57) * (1 - clamp((age - 0.57) * 9)) : 0;
    const end = 239 - power * 92;
    for (let i = 0; i < 20; i++)
      line(
          35 + i * (end - 35) / 20, 177 + (i % 2 ? 9 : -9), 35 + (i + 1) * (end - 35) / 20,
          177 + (i % 2 ? -9 : 9), gold, 3);
    box(end, 160, 10, 34, gold);
    box(21, 157, 9, 40, red);
    line(22, 200, 568, 200, '#325367', 3);
    line(568, 200, 611, 174, '#6491a3', 3);
    line(926, 173, 976, 200, '#6491a3', 3);
    line(976, 200, 1512, 200, '#325367', 3);
    const frac = fly % 1, which = Math.floor(fly) % 2;
    const lift = (q) => ball && fly < n && age > 1.47 && q === which ? clamp(1 - frac * 3.6) : 0;
    paddle(643, 1, lift(0));
    paddle(895, -1, lift(1));
    if (ball && fly < n) {
      let x, y, r;
      if (age < 1.6) {
        const f = clamp((age - 0.57) / 1.03);
        r = 45 - 32 * f;
        x = end + 62 + 413 * f;
        y = 150 - 23 * sin(pi * f) - 6 * f;
        if (f > 0.01) line(x - 92, y, x, y, cyan + '99', 3);
      } else {
        const i = Math.floor(fly), f = frac;
        const index = Math.min(order.length - 1, Math.floor(impact(i) / step)), m = order[index];
        const x0 = i % 2 ? 824 : 714, x1 = i % 2 ? 714 : 824;
        const u = f < 0.5 ? f * 2 : (f - 0.5) * 2, ty = m.y + m.h + 11;
        x = f < 0.5 ? x0 + (m.x - x0) * u : m.x + (x1 - m.x) * u;
        y = f < 0.5 ? ty + (144 - ty) * (1 - u) ** 1.55 : ty + (144 - ty) * u ** 1.55;
        r = 12;
        line(x - (f < 0.5 ? m.x - x0 : x1 - m.x) * 0.11, y + (f < 0.5 ? 9 : -9), x, y, '#a0eaff88', 5);
        if (f >= 0.5) {
          const t = (f - 0.5) * 2;
          halo(m.x, m.y + 6, 48 * (1 - t) + 4, '#ffe6a790');
          for (let j = 0; j < 24; j++) {
            let a = j * 2.4;
            box(m.x + t * cos(a) * 70, m.y + sin(a) * 30 * t + 54 * t * t, 6 - 5 * t, 4, j % 2 ? red : gold);
          }
          text('+' + (popped - impact(i)), m.x, m.y + 27 + t * 25, 19, paper, 'center');
        }
      }
      halo(x, y, 2 * r, '#63e8ed85');
      const shine = c.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r);
      ['#fffce8', '#68d9e4', '#28738d', '#0b213b', '#aef5ef'].forEach((a, i) => shine.addColorStop(i / 4, a));
      dot(x, y, r, shine);
      if (age < 1.45) {
        box(x - r * 1.15, y - 11, r * 2.3, 22, '#061727da');
        text(ball.name, x, y + 1, 17, paper, 'center', r * 2.2);
      }
      text(ball.name + '   +' + ball.amount.toLocaleString() + ' BITS', 1228, 168, 25, gold, 'center', 415);
    } else {
      text(
          arrival && arrival.before >= target ? 'BONUS  +' + amount :
              total >= target                      ? 'WALL CLEARED' :
      'READY  /  LAUNCH',
          1220, 166, 24, total >= target ? gold : cyan, 'center');
      dot(273, 179, 15, blue);
      dot(268, 173, 5, paper);
    }
    hud(popped, target, '02   /   BITS GOAL', arrival?.name, gold, 'BITS');
  }
}
