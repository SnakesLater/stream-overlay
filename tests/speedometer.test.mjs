import assert from 'node:assert/strict';
import test from 'node:test';
import {createSpeedometerMotion, demoSpeedometerSample, speedometerReading} from '../web/speedometer.js';
import {magiMemory, magiTheme, magiVehicleSpeed} from '../web/artwork/magi-instruments.js';

test('the limit sets the full scale without capping actual speed', () => {
  const sample = {speed_mps: 20, limit_kmh: 80};
  assert.deepEqual(speedometerReading(sample, false), {speed: 45, limit: 50, fill: 0.9, atLimit: false});
  assert.deepEqual(speedometerReading(sample, true), {speed: 72, limit: 80, fill: 0.9, atLimit: false});
  assert.deepEqual(speedometerReading({...sample, limit_kmh: 72}, true), {speed: 72, limit: 72, fill: 1, atLimit: true});
  assert.deepEqual(speedometerReading({...sample, limit_kmh: 64}, false), {speed: 45, limit: 40, fill: 1, atLimit: true});
});

test('a missing limit preserves speed and stopped or stale samples hide the instrument', () => {
  assert.deepEqual(speedometerReading({speed_mps: 15, limit_kmh: null}, true), {speed: 54, limit: null, fill: 0, atLimit: false});
  assert.equal(speedometerReading({speed_mps: null, limit_kmh: null}, true), null);
  assert.equal(speedometerReading({speed_mps: 0, limit_kmh: 40}, true), null);
  assert.equal(speedometerReading({speed_mps: 0}, true, true).speed, 0);
  assert.equal(speedometerReading({speed_mps: null}, true, true), null);
});

test('the cockpit honors theme roles and the readout follows the highest lit bar', () => {
  const palette = {blue: '#dc7580', 'ansi-2': '#8ac77a', 'ansi-6': '#ff7f41', orange: '#ad9cf6', red: '#d3ed75', cyan: '#04c5f0'};
  const foreground = '#84ebcd';
  const theme = magiTheme({ink: '#06090e', teal: foreground, palette});
  assert.deepEqual(theme.speedColors, [foreground, palette['ansi-6'], palette.blue]);
  for (const [fill, count] of [[.5, 1], [.875, 2], [1, 3]]) {
    const expected = theme.speedColors.slice(0, count);
    const labels = new Map(), barTips = [], tops = [], trail = [], halos = [], headlineGlow = [];
    const instrument = {
      ...theme, w: 304, h: 190, rect() {},
      circle(x, y, radius) { halos.push(radius); },
      glow(color, blur, draw) { headlineGlow.push([color, blur]); draw(); },
      label(value, x, y, size, color) { labels.set(value, color); },
      path(points, color, width, filled) {
        if (filled) tops.push(points.slice(0, 2));
        if (width === 2) barTips.push(color);
        if (width === 1.5) trail.push(color);
      },
    };
    magiVehicleSpeed(instrument, {speed: 35, unit: 'MPH', limit: 40, fill, atLimit: fill === 1});
    assert.equal(barTips.at(-1), palette['ansi-2']);
    assert.deepEqual([...new Set(barTips.slice(0, -1))], theme.speedColors.slice(0, Math.min(count, 2)));
    assert.equal(labels.get('35'), expected.at(-1));
    assert.equal(labels.get('MPH'), expected.at(-1));
    assert.equal(labels.get('TOTALLY NOT OVER'), fill === 1 ? palette.blue : undefined);
    assert.ok(trail.every(color => color.startsWith(expected.at(-1))));
    assert.ok(parseInt(trail[0].slice(-2), 16) < parseInt(trail.at(-1).slice(-2), 16));
    assert.equal(halos[0] > 7, fill === 1);
    assert.deepEqual(headlineGlow, fill === 1 ? [[palette.blue + 'b3', 9]] : []);
    assert.ok(tops.some(([start, end]) => end[1] < start[1]));
    assert.equal(tops.length, Math.floor(fill * 24));
    if (fill === 1) assert.equal(tops.at(-1)[1][1], 2);
    assert.equal(labels.has('NET'), false);
    assert.equal(labels.has('RAM'), false);
    assert.equal(labels.has('STORAGE'), false);
    if (fill === .5) {
      barTips.length = 0;
      magiVehicleSpeed(instrument, {speed: 35, unit: 'MPH', limit: 40, fill, atLimit: false}, 12.5 / 24);
      assert.deepEqual(barTips.slice(-2), [palette['ansi-2'], foreground]);
    }
    magiMemory(instrument, {netPing: 42}, 0);
    assert.ok(labels.has('NET'));
    assert.ok(labels.has('RAM'));
    assert.ok(labels.has('STORAGE'));
  }
});

test('the fill eases from the current position and snaps on a new limit or reduced motion', () => {
  const motion = createSpeedometerMotion();
  motion.update({limit: 35, fill: .4}, 0, false);
  motion.update({limit: 35, fill: .8}, 1, false);
  const midway = motion.fillAt(1.12);
  assert.ok(midway > .4 && midway < .8);
  motion.update({limit: 35, fill: .8}, 1.12, false);
  assert.equal(motion.fillAt(1.12), midway);
  motion.update({limit: 35, fill: .2}, 1.12, false);
  assert.equal(motion.fillAt(1.12), midway);
  assert.equal(motion.fillAt(1.5), .2);
  motion.update({limit: 25, fill: .5}, 1.6, false);
  assert.equal(motion.fillAt(1.6), .5);
  motion.update({limit: 25, fill: .9}, 1.7, true);
  assert.equal(motion.fillAt(1.7), .9);
  motion.update(null, 1.8, false);
  assert.equal(motion.fillAt(1.8), 0);
});

test('the demo ramps speed between waypoints and holds discrete road and fix changes', () => {
  const at = time => speedometerReading(demoSpeedometerSample(time), false);
  assert.deepEqual([0, .2, .4, .6, .8, 1].map(time => at(time).speed), [12, 14, 16, 19, 21, 23]);
  assert.ok(at(10.5).speed < at(10).speed);
  assert.equal(at(5.9).limit, 35);
  assert.equal(at(6).limit, null);
  assert.equal(at(12), null);
  assert.equal(at(24.9), null);
  assert.equal(at(26).speed, 26);
  assert.equal(at(31).speed, 12);
});

test('the parked sweep leaves the bar bodies empty and lets its trail finish before looping', () => {
  const theme = magiTheme({ink: '#06090e', palette: {'ansi-1': '#f34575'}});
  const order = [], dots = [];
  const instrument = {
    ...theme, w: 304, h: 190, label() {},
    circle(x, y, radius, color) { dots.push([x, color]); },
    path(points, color, width, filled) { order.push({points, filled}); },
  };
  const idle = {speed: 0, unit: 'MPH', limit: null, fill: 0, atLimit: false};
  magiVehicleSpeed(instrument, idle, 0, .8);
  assert.equal(dots.at(-1)[1], theme.speedIdle);
  assert.ok(order.some(({points}) => points[0][0] === points[1][0]));
  assert.ok(order.every(path => !path.filled));
  dots.length = order.length = 0;
  magiVehicleSpeed(instrument, idle, 0, 1.8);
  assert.equal(dots.length, 0);
  assert.ok(order.length > 0);
  order.length = 0;
  magiVehicleSpeed(instrument, idle, 0, 2.3);
  assert.equal(order.length, 0);
});
