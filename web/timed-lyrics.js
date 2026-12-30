const OMITTED = /^\[(?:…|\.{3})\]$/u;
const OMISSION_HOLD = 0.65;
const MAX_HOP_SECONDS = 0.65;
const PICKUP_SECONDS = 0.18;
const LINE_PREVIEW_SECONDS = 0.55;
const ARC_HEADROOM = 10;
const TRAIL_SECONDS = 0.4;
const TRAIL_WIDTHS = 8;
const TRAIL_LINGER_SECONDS = 0.24;
const TRAIL_SAMPLES = 16;
const MARKER_POINT_SCALE = 5;
const RING_RADIUS = 4;
const MARKER_STROKE = 2;
const LEFT = 100, WIDTH = 1722, TOP = 12, HEIGHT = 163;
export const LYRIC_CREDIT_Y = 193;

const shapes = {
  diamond: [[0, -1], [1, 0], [0, 1], [-1, 0]],
  star: [[0, -1.3], [.35, -.35], [1.3, 0], [.35, .35], [0, 1.3], [-.35, .35], [-1.3, 0], [-.35, -.35]],
  ring: null,
  heart: [[-1, -.6], [-.35, -.9], [0, -.55], [.35, -.9], [1, -.6], [1, 0], [0, 1], [-1, 0]],
};
const shapeNames = Object.keys(shapes);
const markerWidths = Object.fromEntries(Object.entries(shapes).map(([shape, points]) => {
  if (!points) return [shape, 2 * RING_RADIUS + MARKER_STROKE];
  const xs = points.map(([x]) => x);
  return [shape, (Math.max(...xs) - Math.min(...xs)) * MARKER_POINT_SCALE];
}));

export function timedLyric(quote) {
  let removed = 0;
  let index = 0;
  const cue = (text, column) => {
    const sourceStart = quote.wordStarts[index];
    const sourceRelease = quote.wordReleases?.[index];
    const start = sourceStart - removed;
    const omission = OMITTED.test(text);
    const nextStart = quote.wordStarts[index + 1] ?? quote.songSeconds;
    const release = !omission && sourceRelease > sourceStart && sourceRelease <= nextStart
      ? sourceRelease - removed : undefined;
    if (omission && index + 1 < quote.wordStarts.length) {
      removed += Math.max(0, quote.wordStarts[index + 1] - quote.wordStarts[index] - OMISSION_HOLD);
    }
    index++;
    return { text, start, release, omission, newLine: column === 0 };
  };
  // Blank lines are authored card breaks. Single line breaks are preferred wraps.
  const cards = quote.text.trim().split(/\n(?:[^\S\n]*\n)+/u).map(card => card.split('\n')
    .flatMap(line => (line.match(/\S+/gu) ?? []).map(cue))).filter(words => words.length > 0);
  return { cards, seconds: quote.songSeconds - removed };
}

export function layoutTimedLyric(lyric, measureLine) {
  function fit(words, size) {
    const markerScale = Math.max(1.65, Math.min(2.5, size / 30));
    const markerOffset = size * 0.78 + 7 * markerScale;
    const headroom = markerOffset + 8 * markerScale + ARC_HEADROOM;
    const pitch = Math.ceil(size * 1.02 + 10 * markerScale);
    const rowLimit = 1 + Math.floor((HEIGHT - headroom - size * 0.24) / pitch);
    const choices = Array(words.length + 1);
    choices[words.length] = { count: 0, breaks: 0, raggedness: 0 };
    for (let start = words.length - 1; start >= 0; start--) {
      let line = '';
      for (let end = start + 1; end <= words.length; end++) {
        line += (line ? ' ' : '') + words[end - 1].text;
        const width = measureLine(line, size);
        if (width > WIDTH) break;
        const tail = choices[end];
        if (!tail || tail.count >= rowLimit) continue;
        const count = 1 + tail.count;
        const breaks = tail.breaks + (words[end] && !words[end].newLine ? 1 : 0);
        const raggedness = tail.raggedness + (WIDTH - width) ** 2;
        const best = choices[start];
        if (!best || count < best.count || (count === best.count
          && (breaks < best.breaks || (breaks === best.breaks && raggedness < best.raggedness)))) {
          choices[start] = { end, line, count, breaks, raggedness };
        }
      }
    }
    if (!choices[0]) return null;
    const height = headroom + (choices[0].count - 1) * pitch + size * 0.24;
    return { size, pitch, baseline: TOP + (HEIGHT - height) / 2 + headroom, markerScale, markerOffset, choices };
  }
  return { cards: lyric.cards.flatMap(words => {
    let low = 1, high = HEIGHT, best;
    while (low <= high) {
      const size = Math.floor((low + high) / 2);
      const fitted = fit(words, size);
      if (fitted) { best = fitted; low = size + 1; }
      else high = size - 1;
    }
    if (!best) return [];
    // A small reduction in type size can preserve the original phrasing on the same number of rows.
    const smallestPreferredSize = Math.floor(best.size * 0.94);
    for (let size = best.size - 1; size >= smallestPreferredSize && size >= 1 && best.choices[0].breaks; size--) {
      const preferred = fit(words, size);
      if (preferred?.choices[0].count === best.choices[0].count && preferred.choices[0].breaks < best.choices[0].breaks) {
        best = preferred;
      }
    }
    const { choices, ...metrics } = best;
    const lines = [], arranged = [];
    for (let start = 0; start < words.length;) {
      const { end, line } = choices[start];
      let prefix = '';
      for (const word of words.slice(start, end)) {
        const before = prefix ? prefix + ' ' : '';
        prefix = before + word.text;
        const right = LEFT + measureLine(prefix, best.size);
        const x = (LEFT + measureLine(before, best.size) + right) / 2;
        arranged.push({ ...word, line: lines.length, end: prefix.length, right, x });
      }
      lines.push(line);
      start = end;
    }
    const hops = arranged.map((word, i) => planHop(metrics, word, arranged[i + 1]));
    return [{ ...metrics, start: words[0].start, lines, words: arranged, hops }];
  }) };
}

function markerY(card, line) {
  return card.baseline + line * card.pitch - card.markerOffset;
}

function hopPosition(hop, progress) {
  const forward = progress * (0.75 + 0.25 * progress * (3 - 2 * progress));
  return [hop.x + hop.dx * forward, hop.y - 4 * hop.height * progress * (1 - progress)];
}

function planHop(card, current, upcoming) {
  if (!upcoming || current.omission || upcoming.omission || upcoming.start <= current.start) return null;
  const pickup = upcoming.line !== current.line;
  const x = pickup ? Math.max(LEFT, upcoming.x - 16 * card.markerScale) : current.x;
  const y = markerY(card, upcoming.line);
  const dx = upcoming.x - x;
  const interval = upcoming.start - current.start;
  const maximum = Math.min(pickup ? PICKUP_SECONDS : MAX_HOP_SECONDS, interval * 0.85);
  const minimum = Math.min(maximum, 0.12 + Math.min(0.18, Math.abs(dx) / 3500));
  const start = Math.max(upcoming.start - maximum, Math.min(current.release ?? -Infinity, upcoming.start - minimum));
  const duration = upcoming.start - start;
  const preferredHeight = Math.sqrt(card.markerScale) * (3 + 8 * Math.min(1, duration / MAX_HOP_SECONDS));
  const height = Math.min(preferredHeight, y - TOP - 8 * card.markerScale);
  const hop = { x, y, dx, height, start, duration, pickup, release: current.release };
  // Measure the full curve once so trimming stays stable across frame rates.
  let previous = hopPosition(hop, 0);
  hop.distance = [0];
  for (let i = 1; i <= TRAIL_SAMPLES; i++) {
    const point = hopPosition(hop, i / TRAIL_SAMPLES);
    hop.distance.push(hop.distance[i - 1] + Math.hypot(point[0] - previous[0], point[1] - previous[1]));
    previous = point;
  }
  return hop;
}

function paintMarker(ctx, shape, x, y, scale, colors) {
  const markerColor = colors.palette?.['ansi-5'] || colors.amber;
  ctx.beginPath();
  const points = shapes[shape];
  if (points) {
    points.forEach(([dx, dy], i) => ctx[i ? 'lineTo' : 'moveTo'](x + dx * MARKER_POINT_SCALE * scale, y + dy * MARKER_POINT_SCALE * scale));
    ctx.closePath();
  } else {
    ctx.arc(x, y, RING_RADIUS * scale, 0, 2 * Math.PI);
  }
  ctx.strokeStyle = colors.ink || '#101019';
  ctx.lineWidth = (points ? MARKER_STROKE : 5) * scale;
  ctx.stroke();
  if (points) {
    ctx.fillStyle = markerColor;
    ctx.fill();
  } else {
    ctx.strokeStyle = markerColor;
    ctx.lineWidth = MARKER_STROKE * scale;
    ctx.stroke();
  }
}

function distanceAt(hop, progress) {
  const sample = progress * TRAIL_SAMPLES;
  const start = Math.min(Math.floor(sample), TRAIL_SAMPLES - 1);
  return hop.distance[start] + (hop.distance[start + 1] - hop.distance[start]) * (sample - start);
}

function paintTrail(ctx, hop, end, shape, scale, colors) {
  const width = markerWidths[shape] * scale;
  const minimumDistance = Math.max(0, distanceAt(hop, end) - TRAIL_WIDTHS * width);
  const sample = hop.distance.findIndex(distance => distance >= minimumDistance);
  const distanceStart = sample > 0 ? (sample - 1 + (minimumDistance - hop.distance[sample - 1])
    / (hop.distance[sample] - hop.distance[sample - 1])) / TRAIL_SAMPLES : 0;
  const start = Math.max(distanceStart, end - TRAIL_SECONDS / hop.duration);
  if (start >= end) return;

  const tail = hopPosition(hop, start);
  const head = hopPosition(hop, end);
  ctx.save();
  if (shape === 'ring') {
    const [x, y] = head;
    const radius = RING_RADIUS * scale;
    ctx.beginPath();
    ctx.rect(LEFT - 12, TOP, WIDTH + 24, HEIGHT);
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.clip('evenodd');
  }
  ctx.lineWidth = width;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  const opacity = ctx.globalAlpha;
  const release = hop.release === undefined ? undefined : Math.max(0, (hop.release - hop.start) / hop.duration);

  function stroke(from, to, color, dashed = false) {
    if (to <= from) return;
    const gradient = ctx.createLinearGradient(...tail, ...head);
    gradient.addColorStop(0, 'transparent');
    gradient.addColorStop(0.28, color);
    gradient.addColorStop(1, color);
    ctx.strokeStyle = gradient;
    ctx.globalAlpha = opacity;
    ctx.setLineDash(dashed ? [width * 0.65, width * 0.4] : []);
    ctx.lineDashOffset = dashed ? distanceAt(hop, from) - distanceAt(hop, release) : 0;
    ctx.beginPath();
    ctx.moveTo(...hopPosition(hop, from));
    for (let i = 1; i <= 8; i++) ctx.lineTo(...hopPosition(hop, from + (to - from) * i / 8));
    ctx.stroke();
  }

  const solid = colors.palette?.['ansi-14'] || colors.amber;
  stroke(start, Math.min(end, release ?? end), solid);
  if (release !== undefined) {
    stroke(Math.max(start, release), end, colors.palette?.['ansi-2'] || colors.amber, true);
  }
  ctx.restore();
}

export function drawTimedLyric(ctx, layout, elapsed, reduced, visit, pinnedShape, colors, text, quoteLine) {
  const nextCard = layout.cards.findIndex(card => card.start > elapsed);
  const cardIndex = nextCard < 0 ? layout.cards.length - 1 : nextCard - 1;
  const card = layout.cards[cardIndex];
  if (!card) return layout.cards[0]?.start ?? Infinity;
  const { lines, words, size, pitch, baseline, markerScale } = card;
  const nextIndex = words.findIndex(word => word.start > elapsed);
  const index = nextIndex < 0 ? words.length - 1 : nextIndex - 1;
  const upcoming = words[nextIndex];
  let next = upcoming?.start ?? layout.cards[nextCard]?.start ?? Infinity;
  const current = words[index];
  if (!current) return next;
  const shape = Object.hasOwn(shapes, pinnedShape) ? pinnedShape : shapeNames[visit % shapeNames.length];

  const hop = reduced ? null : card.hops[index];
  const previewAt = upcoming && !upcoming.omission && upcoming.line !== current.line
    ? Math.max(current.start, upcoming.start - LINE_PREVIEW_SECONDS) : Infinity;
  ctx.save();
  ctx.beginPath();
  ctx.rect(LEFT - 12, TOP, WIDTH + 24, HEIGHT);
  ctx.clip();
  const opacity = ctx.globalAlpha;
  let x = current.x, y = markerY(card, current.line), markerOpacity = 1;
  if (hop && elapsed >= hop.start) {
    const progress = Math.min(1, (elapsed - hop.start) / hop.duration);
    [x, y] = hopPosition(hop, progress);
    if (hop.pickup) markerOpacity = Math.min(1, 4 * progress);
    paintTrail(ctx, hop, progress, shape, markerScale, colors);
    next = 0;
  } else {
    if (hop) next = Math.min(next, hop.start);
    const landed = !reduced && card.hops[index - 1];
    const age = (elapsed - current.start) / TRAIL_LINGER_SECONDS;
    if (landed && age < 1) {
      ctx.globalAlpha = opacity * (1 - age * age);
      paintTrail(ctx, landed, 1, shape, markerScale, colors);
      next = 0;
    }
  }

  // Keep pending words readable, then replace their subdued ink at the cue.
  ctx.globalAlpha = opacity * 0.58;
  const pending = lines[current.line].slice(current.end);
  if (pending) text(pending, current.right, baseline + current.line * pitch, size, colors.white);
  if (elapsed < previewAt) next = Math.min(next, previewAt);
  else text(lines[upcoming.line], LEFT, baseline + upcoming.line * pitch, size, colors.white);
  ctx.globalAlpha = opacity;

  for (let line = 0; line <= current.line; line++) {
    const y = baseline + line * pitch;
    if (line < current.line) text(lines[line], LEFT, y, size, colors.white);
    else {
      const visible = lines[line].slice(0, current.end);
      if (current.omission) text(visible, LEFT, y, size, colors.white);
      else quoteLine(visible, LEFT, y, size, colors.white, [{ start: current.end - current.text.length, end: current.end, color: 'amber' }]);
    }
  }
  if (!current.omission && markerOpacity > 0) {
    ctx.globalAlpha = opacity * markerOpacity;
    paintMarker(ctx, shape, x, y, markerScale, colors);
  }
  ctx.restore();
  return next;
}
