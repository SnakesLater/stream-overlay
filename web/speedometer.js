const KM_PER_MILE = 1.609344;
// Speed and limit waypoints one second apart, in mph.
const DEMO = [
  // Pull away, then reach and exceed the first road's limit.
  [12, 35], [23, 35], [30, 35], [35, 35], [38, 35], [37, 35],
  // Turn onto a slower road, then slow down for the delivery stop.
  [30, null], [28, null], [27, 25], [24, 25], [15, 25], [7, 25],
  [0, null], [0, null], [0, null],
  [0, null], [0, null], [0, null],
  // Leave the stop with no map limit, then enter a 45 mph road.
  [10, null], [18, null], [24, 45], [31, 45], [38, 45], [44, 45],
  // Lose GPS briefly, then recover before the demo loops.
  [null, null], [null, null], [26, 45], [30, 45], [33, 45], [22, 45], [12, 45],
];

export function demoSpeedometerSample(seconds) {
  const position = seconds % DEMO.length;
  const index = Math.floor(position);
  const [speed, limit] = DEMO[index];
  const [next] = DEMO[(index + 1) % DEMO.length];
  // Speed changes continuously between waypoints. Road limits and GPS
  // dropouts change at the waypoint itself.
  const mph = speed === null || next === null ? speed : speed + (next - speed) * (position - index);
  return {
    speed_mps: mph === null ? null : mph <= 1.7 ? 0 : mph * KM_PER_MILE / 3.6,
    limit_kmh: limit === null ? null : limit * KM_PER_MILE,
  };
}

export function speedometerReading(sample, metric, showIdle = false) {
  if (!Number.isFinite(sample?.speed_mps) || sample.speed_mps < 0 || (!showIdle && sample.speed_mps === 0)) return null;
  const divisor = metric ? 1 : KM_PER_MILE;
  const speed = Math.round(sample.speed_mps * 3.6 / divisor);
  const limit = Number.isFinite(sample.limit_kmh) && sample.limit_kmh > 0
    ? Math.round(sample.limit_kmh / divisor) : null;
  return {speed, limit, fill: limit ? Math.min(speed / limit, 1) : 0, atLimit: Boolean(limit && speed >= limit)};
}

export function createSpeedometerMotion() {
  const seconds = .24;
  let target = null, from = 0, started = 0;
  function fillAt(time) {
    if (!target) return 0;
    const progress = Math.max(0, Math.min(1, (time - started) / seconds));
    if (progress === 1) return target.fill;
    return from + (target.fill - from) * (1 - (1 - progress) ** 2);
  }
  return {
    update(reading, time, reduced) {
      if (!reading || !target || reading.limit !== target.limit || reduced) {
        from = reading?.fill ?? 0;
        started = time;
      } else if (reading.fill !== target.fill) {
        from = fillAt(time);
        started = time;
      }
      target = reading;
    },
    fillAt,
  };
}

export function mountSpeedometer(root, options) {
  const {demo, metric} = options;
  const speedText = root.querySelector('#vehicle-speed-value');
  const limitText = root.querySelector('#vehicle-speed-limit');
  root.querySelector('#vehicle-speed-unit').textContent = metric ? 'km/h' : 'mph';
  root.querySelector('.vehicle-speed-demo').hidden = !demo;

  return watchSpeedometer(options, reading => {
    root.hidden = !reading;
    if (!reading) return;
    const {speed, limit, fill, atLimit} = reading;
    speedText.textContent = speed;
    speedText.classList.toggle('three-digits', speed >= 100);
    limitText.textContent = limit ?? '—';
    limitText.setAttribute('aria-label', limit === null ? 'Unknown speed limit' : `Speed limit ${limit}`);
    root.style.setProperty('--speed-unfilled', `${91.7 - fill * 83.7}%`);
    root.classList.toggle('at-limit', atLimit);
  });
}

export function watchSpeedometer({demo, metric, showIdle}, onReading) {
  const render = sample => onReading(speedometerReading(sample, metric, showIdle));
  let session;
  let timer;
  let demoElapsed = 0, demoStarted = 0;
  let lastDemoReading = null;

  async function poll(active) {
    try {
      if (demo) {
        const sample = demoSpeedometerSample((demoElapsed + performance.now() - demoStarted) / 1000);
        const reading = speedometerReading(sample, metric, showIdle);
        if (reading?.speed !== lastDemoReading?.speed || reading?.limit !== lastDemoReading?.limit) {
          lastDemoReading = reading;
          onReading(reading);
        }
      } else {
        const signal = AbortSignal.any([active.signal, AbortSignal.timeout(1500)]);
        const response = await fetch('/api/vehicle-speed', {cache: 'no-store', signal});
        if (!response.ok) throw new Error('Vehicle speed unavailable');
        const sample = await response.json();
        if (session === active) render(sample);
      }
    } catch {
      if (session === active) render(null);
    }
    if (session === active) timer = setTimeout(() => poll(active), demo ? 80 : 1000);
  }

  return visible => {
    if (visible === Boolean(session)) return;
    if (visible) {
      session = new AbortController();
      if (demo) demoStarted = performance.now();
      poll(session);
    } else {
      if (demo) demoElapsed += performance.now() - demoStarted;
      lastDemoReading = null;
      session.abort();
      session = null;
      clearTimeout(timer);
      render(null);
    }
  };
}
