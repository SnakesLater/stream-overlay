export const RADAR_SPEED = .8;
export const RADAR_PERIOD = Math.PI * 2 / RADAR_SPEED;
const SPAWN = .35, MORPH = .2, STEP = .12, END_STEP = 2;
const TRAIL_SWEEPS = 4, TRAIL_AGE = RADAR_PERIOD * TRAIL_SWEEPS;
const QUIET_MS = RADAR_PERIOD * 3000;
const ETA = 1e-8;
const clamp = value => Math.min(1, Math.max(0, value));
const angle = point => Math.atan2(point.y, point.x);
const position = (from, to, t) => ({x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t});

function crossing(after, point) {
  const first = angle(point) / RADAR_SPEED;
  return first + (Math.floor((after - first) / RADAR_PERIOD) + 1) * RADAR_PERIOD;
}

function clearance(point, from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  if (!dx && !dy) return Math.hypot(point.x - from.x, point.y - from.y);
  const f = clamp(((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy));
  return Math.hypot(point.x - from.x - f * dx, point.y - from.y - f * dy);
}

function pathsTooClose(a, b, c, d) {
  if (clearance(c,a,b) < .16 || clearance(d,a,b) < .16 ||
      clearance(a,c,d) < .16 || clearance(b,c,d) < .16) return true;
  const side = (u,v,w) => (v.x-u.x)*(w.y-u.y)-(v.y-u.y)*(w.x-u.x);
  return side(a,b,c)*side(a,b,d) < 0 && side(c,d,a)*side(c,d,b) < 0;
}

export function createRadarMotion() {
  const tracks = new Map();
  let stream, wasReduced = false;

  function update(contacts, time, now, reduced, startedAt, settled = []) {
    if (startedAt !== stream) {
      tracks.clear();
      stream = startedAt;
    }
    const keys = new Set();
    for (const [index, contact] of contacts.entries()) {
      const key = contact.key ?? index;
      keys.add(key);
      const track = tracks.get(key);
      if (track && contact.x === track.home.x && contact.y === track.home.y) {
        if (track.contact.tier !== contact.tier) {
          track.morphAt = reduced || settled.includes(key) ? -Infinity : time;
          track.oldRole = track.contact.tier;
        }
        track.contact = contact;
        continue;
      }
      const home = {x: contact.x, y: contact.y}, bearing = angle(home);
      const fresh = !reduced && !settled.includes(key) && now - contact.acquiredAt < 2200;
      tracks.set(key, {
        home, point: home, contact, tangent: {x: -Math.sin(bearing), y: Math.cos(bearing)},
        step: 0, direction: 1, trail: [], start: fresh ? time : -Infinity,
        morphAt: -Infinity, lastPing: -Infinity, nextPing: crossing(time + (fresh ? SPAWN : 0), home),
      });
    }
    for (const key of tracks.keys()) if (!keys.has(key)) tracks.delete(key);
  }

  function sample(time, now, reduced) {
    const output = [];
    for (const track of tracks.values()) {
      const {contact} = track;
      const quiet = now - (contact.lastSeen ?? now) >= QUIET_MS;
      if (reduced) {
        if (track.hop) track.point = track.hop.to;
        track.hop = null;
        track.trail.length = 0;
        track.start = track.morphAt = track.lastPing = -Infinity;
      } else {
        if (wasReduced) track.nextPing = crossing(time, track.point);
        if (track.hop && time >= track.hop.until) {
          track.point = track.hop.to;
          if (track.trail.length === TRAIL_SWEEPS) track.trail.shift();
          track.trail.push(track.hop);
          track.hop = null;
        }
        if (!track.hop && time + ETA >= track.nextPing) {
          track.lastPing = time;
          const step = track.step + track.direction;
          if (!quiet && Math.abs(step) > END_STEP) {
            // Stay here for a full sweep before moving in the new direction.
            track.direction *= -1;
            track.turning = true;
          } else if (!quiet) {
            const to = {x: track.home.x + track.tangent.x * STEP * step, y: track.home.y + track.tangent.y * STEP * step};
            let room = true;
            for (const other of tracks.values()) {
              if (other === track) continue;
              if (clearance(other.home, track.point, to) < .16 ||
                  clearance(other.point, track.point, to) < .16 ||
                  (other.hop && pathsTooClose(track.point, to, other.hop.from, other.hop.to))) {
                room = false;
                break;
              }
            }
            if (room) {
              if (track.turning) track.trail.length = 0;
              track.turning = false;
              track.step = step;
              track.hop = {from: track.point, to, at: time, until: crossing(time + RADAR_PERIOD / 2, to)};
            } else {
              // A blocked lane uses the same one-sweep hold as an end-of-track turn.
              track.direction *= -1;
              track.turning = true;
            }
          }
          track.nextPing = track.hop?.until ?? crossing(time + RADAR_PERIOD / 2, track.point);
        }
      }

      while (track.trail.length && time - track.trail[0].until >= TRAIL_AGE) track.trail.shift();
      const trail = track.trail.map(({from, to, until}) => ({from, to, alpha: 1 - (time - until) / TRAIL_AGE}));
      let point = track.point;
      if (track.hop) {
        const {from, to, at, until} = track.hop;
        point = position(from, to, clamp((time - at) / (until - at)));
        if (trail.length) trail.push({from, to: point, alpha: 1});
      }
      output.push({
        ...contact, ...point,
        ping: reduced ? 0 : clamp(1 - (time - track.lastPing) / 1.25),
        spawn: clamp((time - track.start) / SPAWN),
        morph: clamp((time - track.morphAt) / MORPH),
        oldRole: track.oldRole,
        trail,
        quietFor: Math.max(0, now - (contact.lastSeen ?? now) - QUIET_MS),
      });
    }
    wasReduced = reduced;
    return output;
  }

  return {update, sample};
}
