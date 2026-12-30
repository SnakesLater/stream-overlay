// The event supplies its own canvas and clock. No extra animation loop or DOM.
export const PROMO_MS = 5000;

const phrases = {
  support: ['Brought to you by', 'Powered by', 'Sponsored by', 'Keeping the lights on', 'Funding the chaos'],
  raid: ['Incoming raid from', 'Reinforcements from', 'The crowd goes wild for', 'Raid led by'],
  redemption: ['Activated by', 'Redeemed by', 'Requested by'],
};
const icons = {
  follow: ['0110110','1111111','1111111','1111111','0111110','0011100','0001000'],
  sub: ['0001000','0011100','1111111','0111110','0011100','0110110','0100010'],
  gift: ['0110110','0101010','1111111','1001001','1111111','1001001','1111111'],
  bits: ['0001000','0011100','0110110','1100011','0110110','0011100','0001000'],
  redemption: ['0001110','0011100','0111000','1111111','0001110','0011100','0111000'],
  raid: ['1001001','1101011','1111111','0111110','0011100','0101010','1001001'],
};

function nameColor(value) {
  if (!/^#[\da-f]{6}$/i.test(value)) return '#69f0dc';
  const rgb = value.slice(1).match(/../g).map(byte => parseInt(byte, 16));
  if (rgb[0]*.3 + rgb[1]*.6 + rgb[2]*.1 >= 140) return value;
  return '#' + rgb.map(n => Math.round(n*.45 + 140).toString(16)).join('');
}

export function createPromoRotation(random = Math.random) {
  const bags = new Map();
  function next(group) {
    const pool = phrases[group];
    let bag = bags.get(group);
    if (!bag) bags.set(group, bag = {left: []});
    if (!bag.left.length) bag.left = [...pool];
    const choices = bag.left.filter(item => item !== bag.last);
    bag.last = choices[Math.floor(random() * choices.length)];
    bag.left.splice(bag.left.indexOf(bag.last), 1);
    return bag.last;
  }
  return ({kind, channel, name_color, amount, viewers, reward}) => {
    const n = kind === 'raid' ? viewers : amount;
    const count = Number.isSafeInteger(n) && n > 0 ? n.toLocaleString('en-US') : '';
    const detail = {
      follow: 'Thanks for the follow!',
      sub: 'Welcome to the crew!',
      resub: count ? (n === 1 ? 'month of support!' : 'months of support!') : 'Welcome back!',
      gift: n === 1 ? 'gifted sub!' : 'gifted subs!',
      bits: n === 1 ? 'bit of pure energy!' : 'bits of pure energy!',
      raid: n === 1 ? 'spectator enters the arena!' : 'spectators enter the arena!',
      redemption: reward || 'Channel reward redeemed!',
    }[kind];
    const prefix = next(kind === 'raid' || kind === 'redemption' ? kind : 'support');
    return {
      prefix, name: channel || 'Anonymous', detail,
      count: ['gift','bits','resub','raid'].includes(kind) ? count : '',
      color: nameColor(name_color),
      icon: icons[kind === 'resub' ? 'sub' : kind] || icons.sub,
    };
  };
}

export function promoReveal(age, still) {
  return still ? 1 : 1 - (1 - Math.max(0, Math.min(1, age / 230, (PROMO_MS - age) / 210))) ** 3;
}

// Leave the middle clear for scores. Hosts can dock above the action and
// reserve the outside corners for their own nameplates.
export function paintPromo(ctx, promo, reveal, {top = false, inset = 0} = {}) {
  const {height} = ctx.canvas;
  const width = ctx.canvas.width - inset * 2;
  const w = inset ? 480 : 612, h = 35, gold = '#ffcc64', ivory = '#fff2da', ink = '#071522';
  ctx.save();
  ctx.translate(inset, top ? 0 : height - h);
  ctx.beginPath();
  ctx.rect(0, 0, width, h);
  ctx.clip();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '700 23px monospace';
  function plate(right) {
    ctx.save();
    if (right) { ctx.translate(width, 0); ctx.scale(-1, 1); }
    ctx.translate(Math.round((reveal - 1) * w), 0);
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = gold;
    ctx.fillRect(0, top ? h - 2 : 0, w, 2);
    ctx.fillRect(0, 0, 5, h);
    ctx.transform(1, 0, -.42, 1, 0, 0);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = [gold, '#ad854c', '#65533a'][i];
      ctx.fillRect(w - 9 - i * 10, 5, 6, 26);
    }
    ctx.restore();
  }
  plate(false);
  plate(true);
  ctx.save();
  ctx.translate(Math.round((reveal - 1) * w), 0);
  ctx.fillStyle = gold;
  promo.icon.forEach((row,y) => {
    for (let x=0; x<7; x++) if (row[x] === '1') ctx.fillRect(16 + x*3, 8 + y*3, 3, 3);
  });
  // Reserve space for a full Twitch display name before fitting the lead-in.
  const nameWidth = Math.min((w - 105) * .65, ctx.measureText(promo.name).width);
  const prefix = promo.prefix.toUpperCase();
  const leadWidth = Math.min(w - 105 - nameWidth, ctx.measureText(prefix).width);
  ctx.fillStyle = ivory;
  ctx.fillText(prefix, 49, 19, leadWidth);
  const x = 61 + leadWidth;
  ctx.fillStyle = promo.color;
  ctx.fillText(promo.name, x, 19, nameWidth);
  ctx.restore();
  ctx.translate(width - Math.round(reveal * w), 0);
  const detail = promo.detail.toUpperCase();
  const countWidth = promo.count ? Math.min(156, ctx.measureText(promo.count).width) + 12 : 0;
  const detailWidth = Math.min(w - 69 - countWidth, ctx.measureText(detail).width);
  const start = w - 19 - detailWidth - countWidth;
  if (promo.count) {
    ctx.fillStyle = gold;
    ctx.fillText(promo.count, start, 19, countWidth - 12);
  }
  ctx.fillStyle = ivory;
  ctx.fillText(detail, start + countWidth, 19, detailWidth);
  ctx.restore();
}
