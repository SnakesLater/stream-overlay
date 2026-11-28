// One demand-driven fetch loop; no requests on another card, behind an alert,
// or while OBS/document-hidden. Generation guards discard late responses.
export function createSystemMonitor(onSample, {
  fetchSample = signal => fetch('/api/system', { signal, cache: 'no-store' }).then(response => {
    if (!response.ok) throw new Error('Unavailable'); return response.json();
  }), now = () => performance.now(), schedule = setTimeout, cancel = clearTimeout,
} = {}) {
  let active = false, generation = 0, timer, controller, last, received = -Infinity;
  async function poll(epoch) {
    controller = new AbortController();
    try {
      const sample = await fetchSample(controller.signal);
      if (!active || epoch !== generation) return;
      if (!Array.isArray(sample?.readings) || !Number.isFinite(sample.sampled_at) || Date.now() - sample.sampled_at > 5000) throw new Error('Stale');
      last = sample; received = now(); onSample({ ...sample, status: 'ok' });
    } catch {
      if (!active || epoch !== generation) return;
      if (now() - received >= 5000) onSample({ ...last, status: last ? 'stale' : 'unavailable', readings: last?.readings || [] });
    }
    if (active && epoch === generation) timer = schedule(() => poll(epoch), 1000);
  }
  function setActive(value) {
    if (active === value) return;
    active = value; generation++; cancel(timer); controller?.abort();
    if (active) { onSample({ readings: [], status: 'warming' }); void poll(generation); }
  }
  return { setActive, destroy: () => setActive(false) };
}
