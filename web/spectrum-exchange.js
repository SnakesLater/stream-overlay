import { graphemes, spectrumCreditFields } from './spectrum-text.js';

// Proposed defaults: readable rests and a terminal-grid step clock.
export const SPECTRUM_EXCHANGE = { columnsPerSecond: 12, minimumHold: 5, returnHold: 2 };

export function spectrumExchangePlan(track, columns) {
  if (track.status !== 'playing') return null;
  const fields = spectrumCreditFields(track);
  const artist = graphemes(fields.artist), title = graphemes(fields.title);
  if (!artist.length || !title.length || Math.max(artist.length, title.length) > columns) return null;
  const artistHold = Math.max(SPECTRUM_EXCHANGE.minimumHold, artist.length / 18 + 1.5);
  const titleHold = Math.max(SPECTRUM_EXCHANGE.minimumHold, title.length / 18 + 1.5);
  const steps = Math.max(artist.length, title.length);
  const travel = steps / SPECTRUM_EXCHANGE.columnsPerSecond;
  const cycleSeconds = artistHold + travel + titleHold + travel;
  return { artist, title, columns, artistHold, titleHold, steps, travel, cycleSeconds,
    seconds: cycleSeconds + SPECTRUM_EXCHANGE.returnHold };
}

export function spectrumExchangePage(plan) {
  return { rows: [plan.artist, plan.title],
    seconds: Math.max(5, (plan.artist.length + plan.title.length) / 18 + 1.5) };
}

export function spectrumExchangeFrame(plan, age) {
  age = Math.max(0, age);
  const cycle = Math.floor(age / plan.cycleSeconds), base = cycle * plan.cycleSeconds;
  const phase = age - base, a = plan.artist.length, t = plan.title.length, c = plan.columns;
  const speed = SPECTRUM_EXCHANGE.columnsPerSecond;
  let artist = 0, title = c, moving = false, name = 'artist', next = base + plan.artistHold;
  if (phase >= plan.artistHold && phase < plan.artistHold + plan.travel) {
    const k = Math.min(plan.steps, Math.floor((phase - plan.artistHold) * speed + 1e-7));
    artist = -Math.min(k, a); title = c - Math.min(k, t); moving = true; name = 'forward';
    next = base + plan.artistHold + (k + 1) / speed;
  } else if (phase >= plan.artistHold + plan.travel && phase < plan.artistHold + plan.travel + plan.titleHold) {
    artist = -a; title = c - t; name = 'title';
    next = base + plan.artistHold + plan.travel + plan.titleHold;
  } else if (phase >= plan.artistHold + plan.travel + plan.titleHold) {
    const start = plan.artistHold + plan.travel + plan.titleHold;
    const k = Math.min(plan.steps, Math.floor((phase - start) * speed + 1e-7));
    // The returning artist starts when the visible title has A slots left.
    // If T < A, that threshold has already passed, so start immediately.
    const gate = Math.max(0, t - a);
    artist = -a + Math.min(a, Math.max(0, k - gate));
    title = c - t + Math.min(k, t); moving = true; name = 'reverse';
    next = base + start + (k + 1) / speed;
  }
  return { artist, title, moving, phase: name, next,
    artistVisible: Math.max(0, Math.min(a, a + artist)), titleVisible: Math.max(0, Math.min(t, c - title)) };
}
