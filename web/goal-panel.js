// The artwork occupies the middle of the existing 1920px strip. Its local
// coordinates are the native dimensions of the three scenic plates.
const plates = Object.fromEntries(['snow-train', 'edge-orbit', 'earthrise'].map(name => {
  const image = new Image();
  image.src = 'artwork/' + name + '.png';
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'none';
  video.src = 'artwork/' + name + '.webm';
  return [name, { image, video, lastTime: -1 }];
}));

const clamp = n => Math.max(0, Math.min(1, n));
const number = n => n.toLocaleString('en-US');
let visible = true;
let orbitSurround;
let featherMask;

function orbitalSurround() {
  if (orbitSurround) return orbitSurround;
  const surface = document.createElement('canvas');
  surface.width = 1120; surface.height = 180;
  const ctx = surface.getContext('2d');
  ctx.translate(80, 0);
  // Match the globe in the 800px plate: source centre (100,244), radius
  // 196, cropped at row 36 and rendered in four-pixel cells. Continue the
  // same circle past both cut edges instead of ending it on a vertical seam.
  ctx.font = '7px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let x = -44; x < 844; x += 4) {
    if (x >= 0 && x < 800) continue;
    const limb = 832 - Math.sqrt(784 ** 2 - (x + 2 - 400) ** 2);
    for (let y = Math.ceil(limb / 4) * 4; y < 180; y += 4) {
      const bright = Math.max(0, 1 - (y - limb) / 35);
      ctx.fillStyle = x < 0 ? (bright > 0.5 ? '#40609c' : '#152142')
        : bright > 0.5 ? '#faae40' : '#a94f16';
      ctx.fillText((x + y) % 12 ? '·' : '•', x + 2, y + 2);
    }
  }
  // A soft continuation of the dawn spills into the right-hand star field.
  // Cache this once; no gradient construction or particle loop per frame.
  const dawn = ctx.createRadialGradient(790, 158, 4, 790, 158, 222);
  dawn.addColorStop(0, 'rgba(255, 220, 148, 0.45)');
  dawn.addColorStop(0.18, 'rgba(250, 174, 64, 0.27)');
  dawn.addColorStop(0.5, 'rgba(190, 91, 30, 0.10)');
  dawn.addColorStop(1, 'rgba(160, 71, 25, 0)');
  ctx.fillStyle = dawn; ctx.fillRect(568, 0, 444, 180);
  orbitSurround = surface;
  return surface;
}

function softenedPlate(scene, source, frameNumber) {
  if (!featherMask) {
    featherMask = document.createElement('canvas');
    featherMask.width = 800; featherMask.height = 180;
    const ctx = featherMask.getContext('2d');
    const fade = ctx.createLinearGradient(0, 0, 800, 0);
    fade.addColorStop(0, 'transparent'); fade.addColorStop(0.035, '#fff');
    fade.addColorStop(0.94, '#fff'); fade.addColorStop(1, 'transparent');
    ctx.fillStyle = fade; ctx.fillRect(0, 0, 800, 180);
  }
  if (!scene.blended) {
    scene.blended = document.createElement('canvas');
    scene.blended.width = 800; scene.blended.height = 180;
  }
  if (scene.blendedFrame !== frameNumber) {
    const ctx = scene.blended.getContext('2d');
    ctx.clearRect(0, 0, 800, 180);
    ctx.drawImage(source, 0, 0, 800, 180);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(featherMask, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    scene.blendedFrame = frameNumber;
  }
  return scene.blended;
}

export function setGoalArtVisible(value) {
  visible = value;
  if (!visible) for (const { video } of Object.values(plates)) video.pause();
}

function plate(ctx, name, time, reducedMotion, y = 0) {
  const scene = plates[name];
  const { image, video } = scene;
  if (reducedMotion) {
    video.pause();
    scene.lastTime = -1;
  } else {
    if (time < scene.lastTime || scene.lastTime < 0) {
      video.currentTime = 0;
    }
    if (visible && video.paused && !video.ended) video.play().catch(() => {});
    scene.lastTime = time;
  }
  const playing = !reducedMotion && video.readyState >= 2;
  const source = playing ? video : image;
  if (!playing && !image.naturalWidth) return;
  const frameNumber = playing ? (video.getVideoPlaybackQuality?.().totalVideoFrames ?? video.currentTime) : -1;
  ctx.drawImage(name === 'snow-train' ? source : softenedPlate(scene, source, frameNumber), 0, y, 800, 180);
}

export function pauseGoalArt() {
  for (const scene of Object.values(plates)) {
    if (scene.lastTime < 0) continue;
    scene.video.pause();
    scene.lastTime = -1;
  }
}

function fireworks(ctx, t) {
  const colors = ['#ffd36a', '#8de0d0', '#ff9387'];
  for (let burst = 0; burst < 3; burst++) {
    const age = (t + burst * 0.84) % 2.9;
    const x = 220 + burst * 204;
    const y = 34 + (burst % 2) * 17;
    ctx.fillStyle = colors[burst];
    if (age < 0.4) {
      ctx.fillRect(x, 125 - (125 - y) * age / 0.4, 2, 7);
      continue;
    }
    const phase = (age - 0.4) / 1.6;
    if (phase > 1) continue;
    ctx.globalAlpha = 1 - phase;
    for (let i = 0; i < 18; i++) {
      const angle = i * Math.PI / 9;
      const radius = Math.sqrt(phase) * (i % 2 ? 32 : 48);
      ctx.fillRect(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius + 14 * phase ** 2, 3, 3);
    }
    ctx.globalAlpha = 1;
  }
}

function train(ctx, t, cars, completed, arrival, reducedMotion) {
  plate(ctx, 'snow-train', t, reducedMotion);
  // The rail deck in the original scene is 36 cells below this crop's top.
  const rail = 144;
  const nose = arrival ? 84 + 132 * (1 - clamp(t / 4)) ** 2 : 182 - t * (completed ? 18 : 9);
  if (completed) {
    ctx.fillStyle = '#1f2938';
    ctx.fillRect(9, 95, 176, 43);
    ctx.fillStyle = '#a7c2d7';
    ctx.fillRect(2, 93, 190, 3);
    ctx.fillRect(14, 110, 3, 32);
    ctx.fillRect(180, 110, 3, 32);
    ctx.fillStyle = '#ffe5a4';
    ctx.font = 'bold 14px monospace';
    ctx.save();
    ctx.beginPath(); ctx.rect(16, 96, 161, 16); ctx.clip();
    const sign = 'THANKS FOR THE RIDE, CHAT   •   ';
    const period = ctx.measureText(sign).width;
    const x = 17 - (Math.max(0, t - 1) * 34) % period;
    ctx.fillText(sign, x, 109);
    ctx.fillText(sign, x + period, 109);
    ctx.restore();
    fireworks(ctx, t);
  }
  ctx.save();
  ctx.translate(nose, rail);
  ctx.fillStyle = '#fee5a0';
  ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(-48, -17); ctx.lineTo(-48, -5); ctx.closePath();
  ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#a3333e';
  ctx.beginPath();
  ctx.moveTo(0, -4); ctx.lineTo(11, -19); ctx.lineTo(31, -19);
  ctx.lineTo(31, -26); ctx.lineTo(53, -26); ctx.lineTo(53, -3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe7ac'; ctx.fillRect(3, -9, 5, 3); ctx.fillRect(35, -21, 12, 8);
  ctx.fillStyle = '#c0d0df'; ctx.fillRect(29, -28, 26, 3); ctx.fillRect(7, -4, 48, 3);
  for (let i = 0; i < Math.ceil(cars); i++) {
    const coupling = clamp(cars - i);
    const x = 58 + i * 57 + (1 - coupling) * 24;
    ctx.globalAlpha = coupling;
    ctx.fillStyle = '#8799ab'; ctx.fillRect(x - 6, -6, 8, 2);
    ctx.fillStyle = '#782e3c'; ctx.fillRect(x, -22, 53, 19);
    ctx.fillStyle = '#d8e7ed'; ctx.fillRect(x + 1, -24, 51, 3);
    ctx.fillStyle = '#ffcb75';
    for (let j = 0; j < 4; j++) ctx.fillRect(x + 5 + 12 * j, -18, 8, 7);
    ctx.fillStyle = '#17202b'; ctx.fillRect(x + 5, -4, 6, 4); ctx.fillRect(x + 43, -4, 6, 4);
  }
  ctx.restore();

}

function orbit(ctx, t, completed, arrival, reducedMotion) {
  const reveal = completed ? (arrival ? clamp(t / 3) : 1) : 0;
  if (reveal < 1) {
    ctx.globalAlpha = 1 - reveal;
    ctx.drawImage(orbitalSurround(), -80, 0);
    ctx.globalAlpha = 1;
  }
  if (reveal < 1) plate(ctx, 'edge-orbit', t, reducedMotion);
  else plates['edge-orbit'].video.pause();
  if (reveal > 0) {
    ctx.globalAlpha = reveal;
    plate(ctx, 'earthrise', t, reducedMotion, (1 - reveal) * 48);
    ctx.globalAlpha = 1;
    if (reveal < 1) {
      const dawn = ctx.createRadialGradient(593, 103, 0, 593, 103, 180);
      dawn.addColorStop(0, '#fff3be');
      dawn.addColorStop(0.2, '#ffb259');
      dawn.addColorStop(1, 'rgba(255, 139, 66, 0)');
      ctx.fillStyle = dawn;
      ctx.globalAlpha = Math.sin(Math.PI * reveal) * 0.8;
      ctx.fillRect(413, 0, 360, 180);
      ctx.globalAlpha = 1;
    }
  }
  // A small telemetry scope and a twin-array satellite in the foreground.
  ctx.strokeStyle = '#68c3b2'; ctx.lineWidth = 1;
  for (const radius of [13, 24]) {
    ctx.beginPath(); ctx.arc(42, 36, radius, 0, 2 * Math.PI); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(42, 36);
  ctx.lineTo(42 + 24 * Math.cos(t * 1.6), 36 + 24 * Math.sin(t * 1.6)); ctx.stroke();
  ctx.fillStyle = '#bbf2df'; ctx.fillRect(52, 23, 3, 3);
  ctx.save();
  ctx.translate(174 + 22 * t, 61 - 13 * Math.sin(t / 4)); ctx.rotate(-0.18);
  ctx.fillStyle = '#e2caa2'; ctx.fillRect(-29, -1, 58, 3);
  for (const x of [-30, 11]) {
    ctx.fillStyle = '#4977a6'; ctx.fillRect(x, -8, 20, 17);
    ctx.strokeStyle = '#a6c4df'; ctx.strokeRect(x, -8, 20, 17);
    ctx.fillStyle = '#b3c5d6'; ctx.fillRect(x + 9, -8, 1, 17); ctx.fillRect(x, 0, 20, 1);
  }
  ctx.fillStyle = '#ece5cb'; ctx.fillRect(-6, -6, 13, 13);
  ctx.restore();
}

function pep(kind, total, target) {
  const gift = kind === 'gift';
  if (total >= target) return gift ? 'Look at that train. You built that.' : 'There it is, chat. Enjoy the view.';
  if (total >= target * 0.9) {
    if (gift) return 'One more car. I can see the station.';
    const left = target - total;
    return number(left) + (left === 1 ? ' bit' : ' bits') + ' to sunrise.';
  }
  if (total >= target * 0.75) return gift ? 'Next stop is getting close.' : 'First light on the horizon.';
  if (total >= target * 0.5) return "Woah... We’re halfway there!";
  if (total > 0) return gift ? (total === 1 ? 'First car’s lit. Grab a window seat.' : 'More windows lighting up.') : 'We’ve got ignition.';
  return gift ? 'All aboard. Gift a sub to add a car.' : 'Cheer us into sunrise.';
}

// Fixed seeds keep the sky stable between frames and in reduced-motion mode.
function drawAtmosphere(ctx, snow, t, bounds = { x: 36, y: 13, width: 1851, height: 188 }) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(bounds.x, bounds.y, bounds.width, bounds.height);
  ctx.clip();
  ctx.fillStyle = snow ? '#d9e8f4' : '#c9dafa';
  for (let i = 0; i < (snow ? 138 : 96); i++) {
    const depth = (i % 7) / 6;
    const x = bounds.x + (i * 787 + (snow ? t * (6 + 9 * depth) : 0)) % bounds.width;
    const y = bounds.y + (i * 89 + i * i * 7 + (snow ? t * (12 + 18 * depth) : 0)) % bounds.height;
    const overArt = x >= 591 && x < 1391 && y >= 22 && y < 192;
    // Keep stars in the scene's sky, above its planetary horizon.
    if (!snow) {
      const localX = x - 591, localY = y - 22;
      const limb = Math.abs(localX - 400) < 784
        ? 832 - Math.sqrt(784 ** 2 - (localX - 400) ** 2) : Infinity;
      if ((overArt && y > 47) || localY > limb - 5) continue;
    }
    ctx.globalAlpha = snow ? (overArt ? 0.45 : 0.23) + depth * 0.27
      : 0.33 + 0.2 * Math.sin(i + t * 1.3) + depth * 0.18;
    const size = depth > 0.7 ? 2 : 1;
    ctx.fillRect(Math.round(x), Math.round(y), size, snow ? size + 1 : size);
  }
  ctx.restore();
}

export function drawGoal(ctx, colors, goals, kind, age, cars, arrival, reducedMotion, text, fitText, viewport) {
  const { total, target } = goals[kind];
  const gift = kind === 'gift', done = total >= target;
  const unit = gift ? 'GIFTED SUBS' : 'BITS';
  ctx.save();
  ctx.translate(591, 22);
  ctx.beginPath(); ctx.rect(gift ? 0 : -80, 0, gift ? 800 : 1120, 170); ctx.clip();
  const t = reducedMotion ? 3.5 : age;
  if (gift) train(ctx, t, reducedMotion ? Math.min(target, total) : cars, done, arrival, reducedMotion);
  else orbit(ctx, t, done, arrival, reducedMotion);
  ctx.restore();
  drawAtmosphere(ctx, gift, t, viewport);
  text((gift ? 'SNOW TRAIN' : 'EARTHRISE') + (done ? '  /  GOAL MET AT ' + number(target) : '  /  STREAM GOAL'), 60, 51, 22, colors.amber);
  const heading = done ? number(total) + ' ' + unit : number(total) + ' / ' + number(target) + ' ' + unit;
  fitText(heading, 58, 106, 512, heading.length > 19 ? 34 : 41, colors.white);
  ctx.fillStyle = colors.border; ctx.fillRect(60, 123, 502, 7);
  ctx.fillStyle = done ? colors.amber : colors.gameReply;
  ctx.fillRect(60, 123, Math.round(502 * clamp(total / target)), 7);
  text(pep(kind, total, target), 60, 169, 22, colors.teal);
  for (const [i, key] of ['bits', 'gift'].entries()) {
    const { leader } = goals[key];
    const y = 53 + 77 * i;
    text(key === 'bits' ? 'TOP CHEER' : 'TOP GIFTER', 1420, y, 20, colors.amber);
    const amount = leader ? number(leader.amount) : '—';
    ctx.font = '600 30px monospace';
    const width = ctx.measureText(amount).width;
    text(amount, 1860 - width, y + 34, 30, colors.white);
    const name = leader?.name ?? 'Open spot';
    ctx.font = '26px monospace';
    const space = 424 - width;
    const size = Math.max(18, Math.min(26, Math.floor(26 * space / ctx.measureText(name).width)));
    fitText(name, 1420, y + 34, space, size, colors.teal);
  }
}
