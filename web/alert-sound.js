// Notes are [offset, frequency, length, peak gain, optional glide destination].
// Rhythm, register and waveform distinguish the alerts even over music.
const cues = new Map(Object.entries({
  follow: ['sine', [[0, 740, .095, .16], [.115, 1109, .17, .17]]],
  sub: ['triangle', [[0, 262, .16, .17], [.14, 330, .16, .15], [.28, 392, .34, .16], [.28, 523, .31, .075]]],
  resub: ['sine', [[0, 622, .15, .16], [.105, 466, .24, .15], [.345, 622, .15, .16], [.45, 466, .31, .17]]],
  gift: ['sine', [[0, 1319, .21, .135], [.063, 1109, .20, .12], [.126, 880, .19, .12], [.189, 740, .23, .12], [.252, 554, .28, .15]]],
  bits: ['square', [[0, 1480, .056, .078], [.08, 1480, .048, .085], [.16, 1760, .11, .087, 2093]]],
  redemption: ['sawtooth', [[0, 196, .10, .086, 147], [.16, 196, .10, .086, 147], [.32, 110, .19, .10]]],
  raid: ['triangle', [[0, 110, .39, .17, 220], [.34, 247, .24, .17], [.54, 370, .44, .17], [.54, 185, .42, .075]]],
  'radar-follow': ['sine', [[0, 520, .135, .12, 985], [.153, 1260, .08, .125]]],
  'radar-sub': ['triangle', [[0, 620, .115, .11], [.102, 465, .21, .145], [.102, 930, .19, .062]]],
  'radar-cheer': ['sine', [[0, 1350, .16, .124, 1830], [.075, 2150, .155, .11, 2680]]],
  'radar-gift': ['square', [[0, 320, .065, .069], [.13, 660, .06, .075], [.20, 990, .10, .063]]],
  'radar-gift-done': ['triangle', [[0, 587, .12, .11], [.095, 784, .24, .12], [.095, 1175, .22, .066]]],
  lounge: ['square', [[0, 740, .24, .065], [.065, 1175, .24, .065]]],
}));

export function alertSound() {
  const enabled = new URLSearchParams(location.search).get('sound') !== 'off';
  const voices = new Set();
  let audio, pending, resuming = false, destroyed = false;

  function schedule(ctx, [wave, notes], compact) {
    const onset = ctx.currentTime + .015;
    const scale = compact ? .55 : 1;
    for (const [offset, frequency, duration, peak, endFrequency] of notes) {
      const start = onset + offset * scale, stop = start + duration * scale;
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(frequency, start);
      if (endFrequency) osc.frequency.exponentialRampToValueAtTime(endFrequency, stop);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(peak, start + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, stop - .01);
      osc.connect(gain).connect(ctx.destination);
      voices.add(osc);
      osc.onended = () => {
        voices.delete(osc);
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(start);
      osc.stop(stop);
    }
  }

  function flush() {
    if (destroyed || audio?.state !== 'running' || !pending) return;
    const {cue, deadline, isCurrent, compact} = pending;
    pending = null;
    if (performance.now() <= deadline && isCurrent()) schedule(audio, cue, compact);
  }

  function context() {
    if (!enabled || destroyed) return;
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) return;
    if (audio?.state === 'closed') {
      audio.removeEventListener('statechange', flush);
      audio = undefined;
      resuming = false;
    }
    if (!audio) {
      try { audio = new Audio(); } catch { return; }
      audio.addEventListener('statechange', flush);
    }
    return audio;
  }

  function resume(ctx, gesture = false) {
    if (ctx.state === 'running') {
      flush();
    } else if (!resuming || gesture) {
      resuming = true;
      ctx.resume().then(() => {
        if (ctx !== audio) return;
        resuming = false;
        flush();
      }, () => {
        if (ctx === audio) resuming = false;
      });
    }
  }

  function unlock() {
    const ctx = context();
    if (ctx) resume(ctx, true);
  }

  function stop() {
    pending = null;
    for (const voice of voices) voice.stop();
    voices.clear();
  }

  const gestures = ['pointerdown', 'pointerup', 'keydown'];
  if (enabled) for (const event of gestures) window.addEventListener(event, unlock);
  return {
    play(kind, {isCurrent = () => true, maxDelayMs = 250, compact = false} = {}) {
      const cue = cues.get(kind);
      if (!cue || !isCurrent()) return;
      const ctx = context();
      if (!ctx) return;
      if (ctx.state === 'running') {
        pending = null;
        schedule(ctx, cue, compact);
        return;
      }
      pending = {cue, isCurrent, compact, deadline: performance.now() + Math.max(0, maxDelayMs)};
      resume(ctx);
    },
    stop,
    destroy() {
      destroyed = true;
      stop();
      for (const event of gestures) window.removeEventListener(event, unlock);
      audio?.removeEventListener('statechange', flush);
      if (audio && audio.state !== 'closed') audio.close().catch(() => {});
    },
  };
}
