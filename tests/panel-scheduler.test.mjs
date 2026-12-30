import { sceneForVisit } from '../web/artwork/scene-ink.js';
import { createPromoRotation, PROMO_MS } from '../web/promo-banners.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEMO_QUOTE } from '../web/quote-catalog.js';
import vm from 'node:vm';
import test from 'node:test';
import { CTAS, marqueeForVisit, dashboardForVisit, HARDWARE_SKINS, isConsoleSkin, isHardwareSkin } from '../web/panel-content.js';
import { PANEL_CADENCE } from '../web/panel-cadence.js';
import { messageColumns } from '../web/artwork/marquee.js';
import { ART_VIEW, PANEL_FRAME, PANEL_EXTRA, spectrumGrid } from '../web/panel-layout.js';
import { createSpectrum, spectrumTrackKey } from '../web/spectrum.js';
import { spectrumOptions } from '../web/spectrum-options.js';
import { createSystemMonitor } from '../web/system-monitor.js';
import { viewerSnapshot } from '../web/ally-radar.js';
import { createRadarContacts, radarRole } from '../web/radar-contacts.js';
import { radarPulsePlan, giftTunnelPlan, giftTunnelProgress, RADAR_ROLE_BEAT_MS, RADAR_CHEER_FADE_MS } from '../web/artwork/magi-instruments.js';
import { createActivityFeed } from '../web/activity-feed.js';
import { normalizeConsoleTelemetry, localConsoleActivity } from '../web/console-adapters.js';
import { drawTimedLyric, layoutTimedLyric, LYRIC_CREDIT_Y, timedLyric } from '../web/timed-lyrics.js';

const source = readFileSync(new URL('../web/ascii-panel-entry.js', import.meta.url), 'utf8');
const mountSource = source.slice(source.indexOf('export function mountPanel')).replace('export ', '');
function panel(mode, quote = { text: 'Hello world.', author: 'Test', source: 'Fixture' }, cadence = PANEL_CADENCE, fallback = false, sceneSeconds = 15, hardware = false) {
  let now = 0, nextId = 0, frameMs = 1000 / 60;
  const jobs = new Map(), calls = [], changes = new Set();
  const queue = (fn, at) => { const id = ++nextId; jobs.set(id, { fn, at }); return id; };
  const ctx = new Proxy({ font: '', globalAlpha: 1, createLinearGradient() { return { addColorStop() {} }; },
    measureText(value) { return {width: String(value).length * parseFloat(this.font.replace(/^600 |^400 /, '')) * 0.6}; },
    getImageData(_x, _y, width, height) {
      const data = new Uint8ClampedArray(width * height * 4);
      for (let y = 20; y < 26; y++) for (let x = 7; x < 14; x++) data[(y * width + x) * 4 + 3] = 255;
      return { data };
    },
  }, {
    get(target, name) {
      if (name === 'fillText') return (...args) => {
        calls.push(['ink', args[0], target.fillStyle]);
        calls.push(['fillText', ...args]);
      };
      if (name === 'fillRect') return (...args) => {
        if (args[2] === ART_VIEW.width && args[3] === ART_VIEW.height) calls.push(['backing', target.fillStyle]);
        calls.push([name, ...args]);
      };
      return name in target ? target[name] : (...args) => calls.push([name, ...args]); },
  });
  const style = new Proxy({}, {set(target,key,value) {calls.push(['style',key,value]);target[key]=value;return true;}});
  const classes = new Set();
  const canvas = { style, getContext: () => ctx, parentElement: {classList: {
    add: name => classes.add(name), remove: name => classes.delete(name),
    toggle: (name, on) => on ? classes.add(name) : classes.delete(name), contains: name => classes.has(name),
  }}, after(art) {art.isConnected = true;} };
  const reduced = { matches: false, addEventListener(_, fn) {changes.add(fn);}, removeEventListener(_, fn) {changes.delete(fn);} };
  const EpochDate = Date;
  class ClockDate extends EpochDate {
    constructor(...args) { super(...(args.length ? args : [Date.UTC(2026, 10, 17) + now])); }
    static now() { return Date.UTC(2026, 10, 17) + now; }
  }
  const css = new Map();
  const context = vm.createContext({
    URLSearchParams, Float32Array, Float64Array, WeakMap, Map, Array, Math, Date: ClockDate,
    performance: {now: () => now}, location: {search: mode.startsWith('?') ? mode : '?panel=' + mode},
    MODES: vm.runInNewContext(source.match(/const MODES = (\[[^;]+\]);/)[1]), PANEL_CADENCE: cadence,
    quoteRotation: () => [quote], QUOTES: [quote], DEMO_QUOTE, shuffled: items=>items,
    scenes: [{meta:{name:mode.includes('scene=tokyo-rain')?'tokyo rain':'fixture',seconds:sceneSeconds}},{meta:{name:'spare',seconds:sceneSeconds,loop:12}},{meta:{name:'marquee',cols:161,rows:10,cell:1.61}},...(hardware?[{meta:{name:'gauge',telemetry:true,halftone:true,static:true}}]:[])].map(scene=>({...scene,default:()=>{
      calls.push(['simulation']);
      return time=>{calls.push(['artFrame',time]);return '';};
    }})), marqueeForVisit, dashboardForVisit, messageColumns, HARDWARE_SKINS, isConsoleSkin, isHardwareSkin, createRadarContacts, radarRole, createActivityFeed, normalizeConsoleTelemetry, localConsoleActivity,
    createPromoRotation, PROMO_MS, radarPulsePlan, giftTunnelPlan, RADAR_ROLE_BEAT_MS, RADAR_CHEER_FADE_MS, magiTheme: colors => colors, magiInstrument: () => ({}),
    radarMark: (_instrument, role, x, y, size) => calls.push(['radarMark', now, role, x, y, size]),
    magiRadarCloseup: (_instrument, page, age, reduced) => calls.push(['radarCloseup', page, age, reduced]),
    sceneForVisit, ART_VIEW, PANEL_FRAME, PANEL_EXTRA, spectrumGrid, createSpectrum, spectrumTrackKey, spectrumOptions, viewerSnapshot,
    drawTimedLyric, layoutTimedLyric, LYRIC_CREDIT_Y, timedLyric,
    createSystemMonitor:notify=>{let active=false;return{setActive(value){if(value===active)return;active=value;calls.push(['monitor',value]);if(value)notify({status:'warming',readings:[]});},destroy(){active=false;}};},
    requestAnimationFrame: fn => queue(() => fn(now), (Math.floor(now / frameMs) + 1) * frameMs + 0.001),
    cancelAnimationFrame: id => jobs.delete(id), setTimeout: (fn, delay) => queue(fn, now + Math.max(0, delay)), clearTimeout: id => jobs.delete(id),
    matchMedia: () => reduced, getComputedStyle: () => ({getPropertyValue: key => css.has(key) ? css.get(key) : key === '--bg-darker' ? '#000000' : key.startsWith('--ansi-') ? '#' + (100000 + Number(key.slice(7))) : '#ffffff'}),
    window: {Worker:!fallback}, devicePixelRatio: 1,
    mount(element,scene,options) {
      const render = scene.default(options), start = now;
      let timer;
      const draw = () => {render((now-start)/1000,{});if(options.fps)timer=queue(draw,now+1000/options.fps);};
      draw();
      return ()=>jobs.delete(timer);
    },
    Worker: class {
      postMessage(data) {calls.push(['worker', data]);}
      terminate() {calls.push(['terminate']);}
    },
    document: {documentElement: {}, createElement: () => ({style: {},getContext:()=>ctx,transferControlToOffscreen:()=>({}),remove() {this.isConnected=false;}})},
    drawGoal: (_ctx, ...args) => calls.push(['goal', ...args]),
    alertSound: () => ({play: kind => calls.push(['cue',kind,now]),stop:()=>calls.push(['stopCue']),destroy() {}}),
  });
  const api = vm.runInContext('(' + mountSource + ')', context)(canvas);
  api.updateSpectrumGrid({left:-38,width:1995,cols:95});
  function advance(milliseconds) {
    const end = now + milliseconds;
    for (let safety = 0; ; safety++) {
      const due = [...jobs].filter(([, job]) => job.at <= end).sort((a,b) => a[1].at-b[1].at)[0];
      if (!due) break;
      assert.ok(safety < 100000, 'scheduler must not spin');
      const [id, job] = due;
      jobs.delete(id); now = job.at; job.fn();
    }
    now = end;
  }
  return { api, canvas, calls, advance, reduced, changes, jobs, css, frameInterval:ms=>{frameMs=ms;}, now:()=>now, paints: () => calls.filter(c => c[0] === 'clearRect').length };
}

test('clock wakes once per second and invalidates immediately for an alert', () => {
  const p = panel('clock');
  p.advance(10000);
  assert.ok(p.paints() >= 10 && p.paints() <= 11);
  p.api.showAlert({kind:'follow',channel:'Fixture'});
  const before = p.paints();
  p.advance(100);
  assert.ok(p.paints() > before + 3, 'takeover still animates at frame rate');
  p.api.destroy();
  const stopped = p.paints();
  p.advance(10000);
  assert.equal(p.paints(), stopped);
});

function reachClear(p) {
  for(let i=0;i<2000 && p.canvas.style.visibility!=='hidden';i++) p.advance(100);
  assert.equal(p.canvas.style.visibility,'hidden','regular rotation must include a clear turn');
}

test('every regular rotation has a full quiet background turn with no panel work', () => {
  const p = panel('');
  reachClear(p);
  assert.ok(p.calls.some(c=>c[0]==='terminate'),'art worker was stopped');

  const before = p.paints();
  const workerBefore = p.calls.filter(c=>c[0]==='worker').length;
  for(let i=0;i<140;i++) {
    p.api.updateAudio({bands:Array(48).fill(0.75)});
    p.api.updateInfo({status:'ok',title:'Update '+i,category:'Game'});
    p.api.updateNowPlaying({status:'playing',title:'Track '+i});
    p.api.updateGoals({revision:i,bits:{total:0,target:1000},gift:{total:0,target:10}});
    p.api.updateTheme();
    p.advance(100);
  }
  assert.equal(p.canvas.style.visibility,'hidden');
  assert.equal(p.paints(),before,'clear interval does not repaint for incoming data');
  assert.equal(p.calls.filter(c=>c[0]==='worker').length,workerBefore,'no worker during clear interval');
  p.advance(500);
  assert.equal(p.canvas.style.visibility,'hidden');
  p.advance(1000);
  assert.equal(p.canvas.style.visibility,'');
  assert.equal(p.canvas.style.clipPath,'','entry treatment finishes');
  reachClear(p);
});

test('alerts and goal payoffs interrupt a gap and preserve its remaining clear time', () => {
  const p = panel('');
  p.api.updateGoals({revision:1,bits:{total:0,target:1000},gift:{total:10,target:10}});
  reachClear(p);
  p.advance(5000);
  p.api.showAlert({kind:'gift',channel:'Fixture',amount:1,goalReached:true});
  assert.equal(p.canvas.style.visibility,'','takeover becomes visible immediately');
  assert.equal(p.canvas.style.clipPath,'');
  p.advance(8100);
  assert.ok(p.calls.some(c=>c[0]==='goal'),'goal payoff appears');
  p.api.setVisible(false);
  const before = p.paints();
  p.advance(60000);
  assert.equal(p.paints(),before);
  p.api.setVisible(true);
  p.advance(15000);
  assert.equal(p.canvas.style.visibility,'hidden','gap returns after the payoff');
  p.advance(9000);
  assert.equal(p.canvas.style.visibility,'hidden','takeovers and hiding did not consume the gap');
  p.advance(1500);
  assert.equal(p.canvas.style.visibility,'');
});

test('an alert during the exit restores the frozen image, then completes the gap', () => {
  const p = panel('');
  for(let i=0;i<2000 && !p.canvas.style.clipPath;i++)p.advance(50);
  assert.ok(p.canvas.style.clipPath);
  p.api.showAlert({kind:'follow',channel:'Fixture'});
  p.calls.length=0;
  p.advance(8150);
  assert.ok(p.calls.some(c=>c[0]==='drawImage'),'exit snapshot is restored after the alert');
  p.advance(500);
  assert.equal(p.canvas.style.visibility,'hidden');
  p.advance(14000);
  assert.equal(p.canvas.style.visibility,'hidden');
  p.advance(1500);
  assert.equal(p.canvas.style.visibility,'');
});

test('reduced motion clears and restores instantly, while art pins remain visible', () => {
  const p = panel('');
  p.reduced.matches=true;
  reachClear(p);
  assert.ok(!p.calls.some(c=>c[0]==='style' && c[1]==='clipPath' && c[2]));
  p.advance(15500);
  assert.equal(p.canvas.style.visibility,'');
  assert.equal(p.canvas.style.clipPath,'');
  const art=panel('art&scene=fixture');
  art.advance(180000);
  assert.ok(!art.calls.some(c=>c[0]==='style' && c[1]==='visibility' && c[2]==='hidden'));
});

test('pinned background sleeps indefinitely and resumes alerts without a timer loop', () => {
  const p=panel('background');
  p.advance(100);
  assert.equal(p.canvas.style.visibility,'hidden');
  const before=p.paints();
  p.advance(60*60*1000);
  assert.equal(p.paints(),before);
  assert.equal(p.jobs.size,0);
  p.api.showAlert({kind:'follow',channel:'Fixture'});
  p.advance(8500);
  assert.equal(p.canvas.style.visibility,'hidden');
  assert.equal(p.jobs.size,0);
});

test('ASCII fallback pauses for OBS hiding, takeover and reduced motion without rerolling', () => {
  const p=panel('marquee',undefined,undefined,true);
  p.advance(1000);
  const frames=()=>p.calls.filter(c=>c[0]==='artFrame');
  const first=frames().at(-1)[1];
  p.api.setVisible(false);
  const before=frames().length;
  p.advance(30000);
  assert.equal(frames().length,before);
  p.api.setVisible(true);
  p.advance(200);
  assert.ok(frames().at(-1)[1]>=first);
  p.api.showAlert({kind:'follow',channel:'Fixture'});
  const covered=frames().length;
  p.advance(7000);
  assert.equal(frames().length,covered);
  p.advance(1500);
  p.reduced.matches=true;
  for(const change of p.changes)change();
  const still=frames().length;
  p.advance(1000);
  assert.equal(frames().length,still);
  assert.equal(p.calls.filter(c=>c[0]==='simulation').length,1);
});

test('reduced-motion words and their settled marker repaint at cue deadlines', () => {
  const p = panel('quote', {text:'One two\nThree four',author:'Test',source:'Fixture',wordStarts:[0,0.2,1,2],songSeconds:4});
  p.reduced.matches = true;
  p.advance(190);
  assert.equal(p.paints(), 1);
  p.advance(100);
  assert.equal(p.paints(), 2);
  p.advance(1000);
  assert.equal(p.paints(), 3);
  p.advance(1000);
  assert.equal(p.paints(), 4);
  p.advance(500);
  assert.equal(p.paints(), 4);
});

test('lyric excerpts grow to fill a card and only advance at authored thought boundaries', () => {
  const first = 'The tide settles at dawn.';
  const second = 'The harbor keeps a light for every boat that has yet to return.';
  const quote = {text:first + '\n\n' + second, author:'Test', source:'Fixture',
    wordStarts:[0,0.2,0.4,0.6,0.8,3,3.2,3.4,3.6,3.8,4,4.2,4.4,4.6,4.8,5,5.2,5.4], songSeconds:7};
  const {cards} = layoutTimedLyric(timedLyric(quote), (value, size) => value.length * size * 0.6);
  assert.equal(cards.length, 2);
  assert.equal(cards[0].lines.join(' '), first);
  assert.equal(cards[1].lines.join(' '), second);
  assert.ok(cards[0].size > cards[1].size && cards[0].markerScale > cards[1].markerScale);

  const p = panel('quote&lyricMarker=ring', quote);
  const lastFrame = () => p.calls.slice(p.calls.findLastIndex(call => call[0] === 'clearRect'));
  p.advance(1000);
  assert.ok(lastFrame().some(call => call[0] === 'fillText' && call[1] === 'dawn.'));
  assert.ok(lastFrame().some(call => call[0] === 'arc' && call[3] > 4));
  p.advance(100);
  const atRest = p.paints();
  p.advance(1800);
  assert.equal(p.paints(), atRest, 'the completed thought holds until the next card');
  p.advance(350);
  assert.ok(lastFrame().some(call => call[0] === 'fillText' && call[1] === 'harbor'));
  assert.ok(!lastFrame().some(call => call[0] === 'fillText' && call[1].includes('dawn')));
  assert.ok(lastFrame().some(call => call[0] === 'fillText' && call[3] === LYRIC_CREDIT_Y));
});

test('lyric omissions bridge promptly, then preserve the remaining word intervals', () => {
  const quote = {text:'One two\n[…] Three four\nFive\nSix', author:'Test', source:'Fixture',
    wordStarts:[0,0.25,1,11,12,13,14], songSeconds:16};
  const p = panel('quote&lyricMarker=ring', quote);
  const lastFrame = () => p.calls.slice(p.calls.findLastIndex(call => call[0] === 'clearRect'));
  p.advance(300);
  assert.ok(lastFrame().some(call => call[0] === 'arc'), 'the ring follows the active word');
  p.advance(220);
  const atRest = p.paints();
  p.advance(140);
  assert.equal(p.paints(), atRest, 'the marker holds before an omitted passage');
  p.advance(450);
  assert.ok(lastFrame().some(call => call[0] === 'fillText' && call[1].includes('[…]')));
  assert.ok(!lastFrame().some(call => call[0] === 'arc'));
  p.advance(600);
  assert.ok(lastFrame().some(call => call[0] === 'fillText' && call[1] === 'Three'));
  const reading = p.paints();
  p.api.setVisible(false);
  p.advance(8000);
  assert.equal(p.paints(), reading);
  p.api.setVisible(true);
  p.advance(1000);
  assert.ok(lastFrame().some(call => call[0] === 'fillText' && call[1] === 'four'));
  p.advance(2000);
  const frame = lastFrame().filter(call => call[0] === 'fillText');
  assert.ok(frame.some(call => call[1] === 'Six'));
  assert.ok(frame.some(call => call[1].includes('Five')));
  for (const part of ['— Test', '   ·   Fixture']) assert.ok(frame.some(call => call[1] === part && call[3] === LYRIC_CREDIT_Y));
  assert.ok(frame.some(call => call[1].startsWith('One two')), 'the opening words stay on the same card');
});

test('lyric marker lands at each word cue and holds through long notes', () => {
  const lyric = timedLyric({ text:'One two\nThree', wordStarts:[0,0.25,2], songSeconds:3 });
  const layout = layoutTimedLyric(lyric, (value, size) => value.length * size * 0.6);
  const positions = [];
  const ctx = { globalAlpha:1, save() {}, restore() {}, beginPath() {}, rect() {}, clip() {},
    createLinearGradient() { return {addColorStop() {}}; },
    moveTo() {}, lineTo() {}, setLineDash() {}, arc(x,y) { positions.push([x,y]); }, stroke() {} };
  const draw = (time, reduced = false) => {
    positions.length = 0;
    const next = drawTimedLyric(ctx, layout, time, reduced, 0, 'ring',
      { ink:'#000', amber:'#fff', white:'#fff' }, () => {}, () => {});
    return { position: positions[0], next };
  };
  const first = draw(0).position;
  const fastHop = draw(0.15);
  const second = draw(0.25).position;
  assert.ok(fastHop.position[0] > first[0] && fastHop.position[0] < second[0]);
  assert.ok(fastHop.position[1] < first[1]);
  assert.ok(draw(0.08).position[1] > draw(0.14).position[1] && draw(0.2).position[1] > draw(0.14).position[1],
    'the marker rises and falls without a flat apex');
  assert.deepEqual(draw(1).position, second);
  assert.ok(draw(1).next > 1, 'the long note sleeps until the next launch');
  const lineHop = draw(1.85);
  const third = draw(2).position;
  assert.ok(lineHop.position[0] > Math.min(second[0], third[0]) && lineHop.position[0] < Math.max(second[0], third[0]));
  assert.deepEqual(draw(1.85, true).position, second);
  assert.deepEqual(draw(2, true).position, third);
});

test('the next lyric line previews before a pickup with a local trail', () => {
  const lyric = timedLyric({text:'Fast words\nSlow\nAnExtraordinarilyLongSustainedWord\nFinal', wordStarts:[0,0.2,1,3,5],
    wordReleases:{3:4.65}, songSeconds:6});
  const layout = layoutTimedLyric(lyric, (value, size) => value.length * size * 0.6);
  const positions = [];
  const pending = [];
  const trails = [];
  const ctx = {globalAlpha:1, save() {}, restore() {}, beginPath() {}, rect() {}, clip() {},
    createLinearGradient(x, y, endX, endY) {
      trails.push({x, y, endX, endY});
      return {addColorStop() {}};
    },
    moveTo() {}, lineTo() {}, setLineDash() {}, arc(x,y) {positions.push([x,y]);}, stroke() {}};
  const draw = (time, reduced = false) => {
    positions.length = 0;
    pending.length = 0;
    trails.length = 0;
    const next = drawTimedLyric(ctx, layout, time, reduced, 0, 'ring',
      {ink:'#000', amber:'#fff', white:'#fff'}, (text, x, y) => {
        if (ctx.globalAlpha < 1) pending.push({text, x, y});
      }, () => {});
    return {point:positions.at(-1), next, trails:[...trails], pending:[...pending]};
  };
  assert.ok(draw(0).next < 0.1, 'quick words begin their hop shortly after the cue');
  assert.deepEqual(draw(0.3).point, draw(0.2).point, 'the marker rests before the longer hop');
  const atRest = draw(2);
  assert.equal(atRest.next, 2.45, 'wake just in time to preview the next line');
  const preview = draw(2.7);
  assert.deepEqual(preview.point, atRest.point);
  assert.ok(preview.pending.some(line => line.text === 'AnExtraordinarilyLongSustainedWord Final'));
  const pickup = draw(2.93), firstWord = draw(3);
  assert.ok(Math.abs(pickup.point[0] - firstWord.point[0]) < 30);
  assert.ok(Math.abs(pickup.point[1] - firstWord.point[1]) < 15);
  assert.equal(preview.trails.length, 0);
  assert.ok(pickup.trails.length > 0);
  for (const {x, y, endX, endY} of pickup.trails) {
    assert.deepEqual([endX,endY], pickup.point);
    assert.ok(Math.abs(x - firstWord.point[0]) <= 30 && Math.abs(y - firstWord.point[1]) <= 15);
  }
  assert.deepEqual(draw(2.93, true).point, atRest.point);
  assert.equal(draw(2.93, true).trails.length, 0);
  assert.deepEqual(draw(3, true).point, firstWord.point);

  const prior = draw(3).point;
  assert.equal(draw(3.25).next, 4.65, 'the held note keeps the marker parked until the vocal release');
  assert.deepEqual(draw(4.64).point, prior);
  const inFlight = draw(4.8).point, arrived = draw(4.9999).point, landed = draw(5).point;
  assert.notDeepEqual(inFlight, prior);
  assert.ok(inFlight[1] >= 12 && inFlight[1] <= 175);
  assert.ok(Math.abs(arrived[0] - landed[0]) < 1 && Math.abs(arrived[1] - landed[1]) < 1,
    'the marker arrives continuously at the next word cue');
  assert.deepEqual(draw(4.8, true).point, draw(3, true).point);
  assert.deepEqual(draw(5, true).point, landed);
});

test('lyric trails draw one continuous stroke per vocal state and respect reduced motion', () => {
  const render = (time, release, reduced = false) => {
    const lyric = timedLyric({text:'Hold then', wordStarts:[0,1], wordReleases:{0:release}, songSeconds:2});
    const layout = layoutTimedLyric(lyric, (value, size) => value.length * size * 0.6);
    const segments = [];
    const ctx = {globalAlpha:1, save() {}, restore() {}, beginPath() {this.points = [];}, rect() {}, clip() {},
      createLinearGradient() {
        const stops = [];
        return {stops, addColorStop(offset, color) {stops.push([offset, color]);}};
      },
      moveTo(x,y) {this.points.push([x,y]);}, lineTo(x,y) {this.points.push([x,y]);},
      setLineDash(dash) {this.dash = dash;}, arc() {}, stroke() {
        if (this.points.length > 1) segments.push({dash:this.dash, stops:this.strokeStyle.stops,
          width:this.lineWidth, points:this.points, offset:this.lineDashOffset, opacity:this.globalAlpha});
        else this.markerColor = this.strokeStyle;
      }};
    drawTimedLyric(ctx, layout, time, reduced, 0, 'ring',
      {ink:'#000', amber:'#fa4', white:'#fff', palette:{'ansi-5':'#b7d','ansi-14':'#4dc','ansi-2':'#393'}}, () => {}, () => {});
    return {segments, markerColor:ctx.markerColor, markerWidth:10 * layout.cards[0].markerScale};
  };
  const {segments:trail, markerColor, markerWidth} = render(0.96, 0.93);
  assert.equal(markerColor, '#b7d');
  assert.equal(trail.length, 2);
  assert.ok(trail.some(segment => segment.dash.length === 0 && segment.stops.at(-1)[1] === '#4dc'));
  assert.ok(trail.some(segment => segment.dash.length > 0 && segment.stops.at(-1)[1] === '#393'));
  assert.deepEqual(trail[0].points.at(-1), trail[1].points[0], 'both styles meet at the release');
  assert.ok(trail.every(segment => segment.width === markerWidth && segment.points.length > 2));
  const length = trail.reduce((sum, {points}) => sum + points.slice(1)
    .reduce((distance, point, i) => distance + Math.hypot(point[0] - points[i][0], point[1] - points[i][1]), 0), 0);
  assert.ok(length > 3 * markerWidth && length <= 8 * markerWidth + 1,
    `the sampled arc has an extended but bounded trail (measured ${length}px)`);
  assert.ok(trail.every(segment => segment.opacity === 1 && segment.stops[1][0] < 0.3),
    'the majority of the trail uses full color');
  const {segments:dashed} = render(0.991, 0.85);
  assert.equal(dashed.length, 1);
  assert.ok(dashed[0].dash.length > 0 && dashed[0].offset > 0, 'trimming advances the dash phase from the release');
  const {segments:unknown} = render(0.8, undefined);
  assert.ok(unknown.length > 0 && unknown.every(segment => segment.dash.length === 0 && segment.stops.at(-1)[1] === '#4dc'));
  const afterLanding = render(1.12, 0.93).segments;
  assert.ok(afterLanding.length > 0 && afterLanding.every(segment => segment.opacity > 0.5 && segment.opacity < 1));
  assert.deepEqual(render(1.25, 0.93).segments, []);
  assert.deepEqual(render(0.7, 0.9).segments, []);
  const reduced = render(0.96, 0.9, true);
  assert.deepEqual(reduced.segments, []);
  assert.equal(reduced.markerColor, '#b7d');
});

test('completed prose sleeps until its next page or panel transition', () => {
  const p = panel('quote');
  p.advance(1000);
  const finished = p.paints();
  p.advance(10000);
  assert.equal(p.paints(), finished);
  p.advance(4100);
  assert.ok(p.paints() > finished, 'pinned quote starts its next visit');
});

test('audio does not wake clock painting and spectrum keeps its animation cadence', () => {
  const p = panel('clock');
  for (let i = 0; i < 470; i++) {
    p.api.updateAudio({bands:Array(48).fill(i % 2 ? 0.25 : 0.75)});
    p.advance(1000 / 47);
  }
  assert.ok(p.paints() <= 11);
  const spectrum = panel('spectrum');
  spectrum.api.updateAudio({bands:Array(48).fill(0.75)});
  spectrum.advance(1000);
  assert.ok(spectrum.paints() >= 59);
});

test('track changes stay idle on clocks and appear on the spectrum', () => {
  const track = {status:'playing',title:'A Song',artist:'An Artist'};
  const clock = panel('clock');
  clock.advance(1100);
  const before = clock.paints();
  clock.api.updateNowPlaying(track);
  clock.advance(200);
  assert.equal(clock.paints(), before);
  const spectrum = panel('spectrum');
  spectrum.api.updateNowPlaying(track);
  spectrum.advance(100);
  const text = spectrum.calls.filter(call=>call[0]==='fillText').map(call=>call[1]).join('');
  assert.ok(text.includes('ASong') && text.includes('AnArtist'), 'either compatible text format includes both fields');
});

test('reduced-motion letters sleep between instant page updates; stream info does not restart reading', () => {
  for (const variant of ['letters', 'thick-mirror&palette=random']) {
    const p=panel('spectrum&variant='+variant);
    p.reduced.matches=true;
    p.api.updateNowPlaying({status:'playing',title:'A long title that stays readable at word boundaries. '.repeat(8)});
    p.advance(100);
    const before=p.paints();
    for(let i=0;i<20;i++){p.api.updateAudio({bands:Array(48).fill(0.75)});p.advance(100);}
    assert.equal(p.paints(),before);
    p.advance(2000); // Inspect before either width's first page deadline.
    p.api.updateInfo({status:'ok',title:'A changed Twitch title',category:'A game'});
    p.advance(200);
    const first=p.calls.filter(c=>c[0]==='fillText').length;
    p.advance(10000);
    assert.ok(p.calls.filter(c=>c[0]==='fillText').length>first,'next page is baked on the track deadline');
    p.api.setVisible(false);
    const hidden=p.paints();
    p.advance(60000);
    assert.equal(p.paints(),hidden);
    p.api.setVisible(true);
    p.advance(100);
    assert.equal(p.paints(),hidden+1,'hidden time did not rush to a new visit');
    p.api.destroy();
  }
});

test('retired classic bookmarks use the unified transparent spectrum and truthful text', () => {
  for (const variant of ['classic', 'classic-mirror', 'classic-peaks']) {
    const p = panel('spectrum&variant=' + variant);
    p.reduced.matches = true;
    p.api.updateNowPlaying({ status: 'playing', title: 'A Song', artist: 'An Artist' });
    p.advance(100);
    const text = p.calls.filter(c => c[0] === 'fillText').map(c => c[1]).join('');
    assert.ok(text.includes('ASong') && text.includes('AnArtist'));
    assert.ok(!p.calls.some(c => c[0] === 'strokeRect'), 'no framed classic renderer remains');
    const before = p.paints();
    p.advance(1000);
    assert.equal(p.paints(), before);
    p.api.destroy();
  }
});

test('exchange visits finish the return while reduced motion keeps the ordinary static dwell', () => {
  const mode = 'spectrum&bars=thick&textMotion=exchange&layout=normal&fill=solid&frequency=linear&caps=line';
  const track = { status: 'playing', artist: 'Artist Name', title: 'A longer song title with many letters' };
  const p = panel(mode);
  p.api.updateNowPlaying(track);
  const fields = () => p.calls.slice(p.calls.findLastIndex(c => c[0] === 'clearRect'))
    .filter(c => c[0] === 'drawImage' && c[3] === 127).map(c => [c[1].width, c[2]]);
  p.advance(15000);
  assert.equal(fields()[0][0], (track.title.length + 2) * 42, 'the title is still returning, rather than a prematurely restarted artist');
  p.advance(2000);
  assert.deepEqual(fields(), [[track.artist.length * 42, 46]], 'the returned artist is visible before the visit ends');
  p.api.destroy();
  const reduced = panel(mode);
  reduced.reduced.matches = true;
  reduced.api.updateNowPlaying(track);
  reduced.advance(14900);
  const paints = reduced.paints();
  reduced.advance(200);
  assert.ok(reduced.paints() > paints, 'the static fallback advances at the ordinary 15-second boundary');
  reduced.api.destroy();
});

test('pinned CTAs ignore track changes, keep their deadline and advance one message', () => {
  const p = panel('marquee');
  p.advance(1000);
  const signs = () => p.calls.filter(c=>c[0]==='worker' && c[1].options?.text).map(c=>c[1].options.text);
  assert.deepEqual(signs(),[CTAS[0]]);
  for (let i=0;i<20;i++) {
    p.api.updateNowPlaying({status:'playing',title:'Track '+i});
    p.api.updateInfo({status:'ok',category:'Category '+i,title:'Title '+i});
    p.advance(100);
  }
  assert.deepEqual(signs(),[CTAS[0]]);
  p.advance(13000);
  assert.deepEqual(signs(),[CTAS[0],CTAS[1]]);
});

test('legacy marquee URLs show spectrum or the selected dashboard sign', () => {
  const listening = panel('marquee&message=listening');
  listening.api.updateNowPlaying({status:'paused',title:'A Song'});
  listening.advance(100);
  assert.ok(listening.calls.filter(c=>c[0]==='fillText').map(c=>c[1]).join('').includes('PAUSED'));
  assert.ok(!listening.calls.some(c=>c[0]==='worker'));
  for (const message of ['category','title']) {
    const p = panel('art&scene=marquee&message='+message);
    p.api.updateInfo({status:'ok',channel:'Example Channel',category:'A Game',title:'A Stream'});
    p.advance(100);
    assert.ok(p.calls.some(c=>c[0]==='worker' && c[1].options?.text===
      (message==='category'?'NOW SHOWING · A Game · FEATURING EXAMPLE CHANNEL':'NOW SHOWING · A Stream · STARRING EXAMPLE CHANNEL')));
  }
});

test('independent CTA deadlines pause while hidden or covered and do not catch up', () => {
  assert.deepEqual(PANEL_CADENCE,{cta:1200000,dashboard:1740000,hardware:900000,legacyDashboard:1740000,clock:2700000});
  const p = panel('',undefined,{cta:60000,dashboard:180000,clock:270000});
  const signs = () => p.calls.filter(c=>c[0]==='worker' && CTAS.includes(c[1].options?.text)).map(c=>c[1].options.text);
  p.advance(59000);
  assert.deepEqual(signs(),[]);
  p.api.setVisible(false);
  p.advance(60*60*1000);
  p.api.showAlert({kind:'follow',channel:'Fixture'});
  p.api.setVisible(true);
  p.advance(8000);
  assert.deepEqual(signs(),[],'an alert cannot consume the remaining CTA delay');
  p.advance(25000);
  assert.deepEqual(signs(),[CTAS[0]]);
  p.advance(20000);
  assert.deepEqual(signs(),[CTAS[0]],'no catch-up visits after hiding');
  p.advance(120000);
  assert.deepEqual(signs(),[CTAS[0],CTAS[1],CTAS[2]]);
});

test('MAGI alternates transports and preserves the category and title signs',()=>{
 const p=panel('',undefined,{cta:Infinity,dashboard:120000,hardware:60000,legacyDashboard:180000,clock:Infinity},false,15,true);
 const info={status:'ok',live:true,started_at:'2026-11-17T00:00:00Z',title:'Legacy fixture stream',category:'Legacy fixture game',viewer_count:0};
 p.api.updateInfo(info);p.advance(100);
 const starts=()=>p.calls.filter(c=>c[0]==='worker'&&c[1].surface&&c[1].options?.skin).map(c=>c[1].options.skin);
 assert.deepEqual(starts(),['cockpit']);
 for(let i=0;i<5;i++){p.advance(30000);p.api.updateInfo(info);}
 assert.ok(!p.calls.some(c=>c[0]==='fillText'&&String(c[1]).includes('Legacy fixture')),'hardware resets the earlier regular Twitch deadline');
 for(let i=0;i<19;i++){p.advance(30000);p.api.updateInfo(info);}
 const skins=starts();assert.ok(skins.length>=8,skins.join(','));assert.ok(skins.every((skin,i)=>skin===HARDWARE_SKINS[i%HARDWARE_SKINS.length]));
 const decks=p.calls.filter(c=>c[0]==='worker'&&c[1].surface&&c[1].options?.skin==='cockpit')
  .map(c=>c[1].options.transport);
 assert.ok(decks.length>=3);
 assert.deepEqual(decks,decks.map((_,i)=>i%2?'tape':'disc'),'only visible MAGI visits advance the transport cycle');
 assert.ok(p.calls.some(c=>c[0]==='worker'&&c[1].options?.text?.startsWith('NOW SHOWING')),'legacy signs still advance fairly');
 const art=p.calls.filter(c=>c[0]==='worker'&&c[1].surface&&!c[1].options?.skin);assert.ok(art.every(c=>c[1].index!==3),'telemetry is not consumed from the random art bag');
 p.api.destroy();
});

test('hardware deadlines pause behind hiding and queued alerts without a catch-up burst',()=>{
 const p=panel('',undefined,{cta:Infinity,dashboard:1800000,hardware:60000,legacyDashboard:180000,clock:Infinity},false,15,true);
 const starts=()=>p.calls.filter(c=>c[0]==='worker'&&c[1].surface&&c[1].options?.skin).length;
 p.advance(59000);assert.equal(starts(),1);p.api.setVisible(false);p.advance(3600000);
 p.api.showAlert({kind:'follow',channel:'Fixture'});p.api.setVisible(true);p.advance(8000);assert.equal(starts(),1);
 p.advance(12000);assert.equal(starts(),2);p.advance(20000);assert.equal(starts(),2);p.api.destroy();
});

test('legacy hardware pins now follow MAGI live radar updates',()=>{
 const p=panel('dashboard&message=hardware',undefined,PANEL_CADENCE,false,15,true);
 const info={status:'ok',live:true,started_at:'2026-11-17T00:00:00Z',viewer_count:0};p.api.updateInfo(info);p.advance(100);
 const snapshots=()=>p.calls.filter(c=>c[0]==='worker'&&c[1].state?.stream?.radar?.status==='ok').map(c=>c[1].state.stream.radar.count);
 assert.equal(snapshots().at(-1),0);p.api.updateInfo({...info,viewer_count:1});p.advance(100);assert.equal(snapshots().at(-1),1);
 p.advance(21000);assert.equal(snapshots().at(-1),1,'next appearance takes a fresh aggregate');p.api.destroy();
});
test('MAGI refreshes observed contacts with stable anonymous positions; moderation clears remove them',()=>{
 const p=panel('dashboard&message=cockpit',undefined,PANEL_CADENCE,false,15,true);
 p.api.observeChat({user_id:'private-mod',badges:[{set_id:'moderator'}]});
 const info={status:'ok',live:true,started_at:'2026-11-17T00:00:00Z',viewer_count:1};
 p.api.updateInfo(info);p.advance(100);
 const contacts=()=>p.calls.filter(c=>c[0]==='worker'&&c[1].state?.stream).at(-1)[1].state.stream.contacts;
 assert.equal(contacts().length,1);assert.ok(!JSON.stringify(contacts()).includes('private-mod'));
 const [first]=contacts();
 p.api.observeChat({user_id:'another',badges:[{set_id:'subscriber'}]});p.api.updateInfo({...info,viewer_count:2});p.advance(100);
 assert.equal(contacts().length,2);
 assert.deepEqual(contacts().find(c=>c.key===first.key),first);
 const radar=p.calls.filter(c=>c[0]==='worker'&&c[1].state?.stream).at(-1)[1].state.stream.radar;
 assert.equal(radar.count,2,'MAGI applies the latest measured audience count');
 p.api.removeContact('private-mod');assert.equal(contacts().length,1);
 const [second]=contacts();p.advance(21000);
 assert.equal(contacts().length,1);assert.equal(contacts()[0].x,second.x);assert.equal(contacts()[0].y,second.y);
 p.api.clearContacts();assert.equal(contacts().length,0);p.api.destroy();
});
test('pinned MAGI rotates the transport in place and honors a fixed deck',()=>{
 for(const fixed of [false,true]) {
  const pin='dashboard&message=cockpit'+(fixed?'&deck=tape':'');
  const p=panel(pin,undefined,PANEL_CADENCE,false,15,true);
  p.advance(41000);
  const messages=p.calls.filter(c=>c[0]==='worker').map(c=>c[1]);
  const mounts=messages.filter(message=>message.surface);
  assert.deepEqual(mounts.map(message=>message.options.transport),[fixed?'tape':'disc']);
  assert.ok(!p.calls.some(c=>c[0]==='terminate'));
  const decks=[mounts[0].options.transport];
  for(const {state} of messages) {
   const transport=state?.deck?.transport;
   if(transport&&transport!==decks.at(-1))decks.push(transport);
  }
  assert.deepEqual(decks,fixed?['tape']:['disc','tape','disc']);
  p.api.destroy();
 }
});
test('following the regular alerts, radar uses the event delta and a late matched gift recipient',()=>{
 const p=panel('dashboard&message=cockpit',undefined,PANEL_CADENCE,false,15,true);
 const delta={corner:'subs',before:[5,11,23],after:[6,12,23]};
 p.api.observeChat({user_id:'gifter',badges:[{set_id:'moderator'}]});
 p.api.observeContact({contact:{id:'recipient',role:'follower'}});
 p.advance(100);
 p.api.showAlert({kind:'gift',channel:'Gifter',contact:{id:'gifter',role:'gifter'},amount:1,radar_gift:'gift-a',radar_delta:delta});
 p.advance(4500);
 p.api.updateGiftRecipient({id:'gift-a',recipients:[{id:'recipient',name:'NeonFern',color:'#67ecac'}]});
 p.api.showAlert({kind:'resub',channel:'Subscriber',amount:6,contact:{id:'subscriber',role:'subscriber'}});
 const pages=()=>p.calls.filter(call=>call[0]==='radarCloseup');
 assert.equal(pages().length,0);
 p.advance(3550);
 assert.equal(pages()[0][1].target.before,'follow');
 assert.equal(pages()[0][1].target.after,'sub');
 assert.equal(pages()[0][1].person.name,'NeonFern');
 assert.equal(pages()[0][1].person.color,'#67ecac');
 assert.equal(pages()[0][1].sender.name,'Gifter');
 assert.deepEqual(pages()[0][1].delta,delta);
 p.api.setVisible(false);
 const before=pages().length;
 p.advance(30000);
 assert.equal(pages().length,before);
 p.api.setVisible(true);
 p.advance(100);
 assert.ok(pages().at(-1)[2]<200);
 p.advance(10000);
 const resub=pages().find(call=>call[1].kind==='resub');
 assert.equal(resub[1].pulse.pulses,6);
 assert.equal(resub[1].detail,'6 months');
 assert.equal(resub[1].delta,undefined);
 p.api.destroy();
});
test('a single gift without a recipient uses only its own counter in reduced motion',()=>{
 const p=panel('clock');
 p.reduced.matches=true;
 const radar_delta={corner:'subs',before:[1,4,14],after:[2,5,14]};
 p.api.showAlert({kind:'gift',channel:'Gift',amount:1,contact:{id:'gifter',role:'gifter'},radar_gift:'unknown',radar_delta});
 p.advance(9400);
 const pages=p.calls.filter(call=>call[0]==='radarCloseup');
 assert.equal(pages.length,1);
 assert.equal(pages[0][1].target,undefined);
 assert.deepEqual(pages[0][1].delta,radar_delta);
 assert.equal(pages[0][3],true);
 p.api.destroy();
});
test('radar cues fire once on the visible glyph change and play separately from the takeover',()=>{
 const events=[
  ['follow','follower','radar-follow',RADAR_ROLE_BEAT_MS],
  ['sub','subscriber','radar-sub',RADAR_ROLE_BEAT_MS],
  ['bits','cheerer','radar-cheer',RADAR_CHEER_FADE_MS],
  ['gift','gifter','radar-gift',RADAR_ROLE_BEAT_MS],
 ];
 for(const [kind,role,cue,beat] of events){
  const p=panel('clock');
  if(kind==='sub')p.api.observeContact({contact:{id:'viewer',role:'follower'}});
  if(kind==='gift')p.api.updateGiftRecipient({id:'single',recipients:[{id:'gifted',name:'Gifted'}]});
  p.api.showAlert({kind,channel:'Viewer',amount:kind==='gift'?1:5,radar_gift:kind==='gift'?'single':undefined,contact:{id:'viewer',role}});
  const played=()=>p.calls.filter(call=>call[0]==='cue').map(call=>call[1]);
  p.advance(8000+beat-70);
  assert.deepEqual(played(),[kind]);
  p.api.setVisible(false);
  p.advance(3000);
  assert.deepEqual(played(),[kind]);
  p.api.setVisible(true);
  p.advance(110);
  assert.deepEqual(played(),[kind,cue]);
  p.advance(3000);
  assert.deepEqual(played(),[kind,cue]);
  p.api.destroy();
 }
});
test('a gift tunnel reveals each gift, keeps confirmed names and cues only entry and completion',()=>{
 const p=panel('clock');
 p.api.updateGiftRecipient({id:'batch',recipients:[
  {id:'one',name:'Recipient One'},{id:'one',name:'Duplicate'},{id:'two',name:'Recipient Two'},
 ]});
 p.api.showAlert({kind:'gift',channel:'Donor',amount:4,radar_gift:'batch',
  radar_delta:{corner:'subs',before:[1,5,9],after:[5,9,9]}});
 p.advance(8070);
 const frames=()=>p.calls.filter(call=>call[0]==='radarCloseup');
 const {batch,person}=frames()[0][1];
 assert.equal(person.name,'Donor');
 assert.equal(batch.recipients.length,2);
 assert.equal(batch.recipients[0].name,'Recipient One');
 assert.equal(batch.recipients[1].name,'Recipient Two');
 p.frameInterval(405);
 p.advance(batch.duration*9);
 const landed=new Set(frames().map(call=>giftTunnelProgress(batch,call[2],call[3]).count));
 assert.deepEqual([...landed],[0,1,2,3,4]);
 assert.equal(giftTunnelProgress(batch,0,true).count,4);
 assert.deepEqual(p.calls.filter(call=>call[0]==='cue').map(call=>call[1]),['gift','radar-gift','radar-gift-done']);
 p.api.destroy();
});
test('the original gift alert uses subscriber stars and the completed roster holds for four visible seconds',()=>{
 for(const reduced of [false,true]){
  const p=panel('clock');
  p.reduced.matches=reduced;
  p.api.showAlert({kind:'gift',channel:'Gifter',amount:3});
  p.advance(2500);
  const stars=p.calls.filter(call=>call[0]==='radarMark');
  assert.deepEqual(stars.filter(call=>call[1]===stars.at(-1)[1]).map(call=>call[2]),['sub','sub','sub']);
  p.advance(6000+(reduced?0:1200));
  const frames=()=>p.calls.filter(call=>call[0]==='radarCloseup');
  const [,page,age]=frames().at(-1);
  assert.equal(age,page.batch.finish);
  assert.equal(page.duration-age,4000);
  const before=frames().length;
  p.advance(2500);
  assert.equal(frames().length,before,'the completed roster does not need animation frames');
  p.api.setVisible(false);
  p.advance(3000);
  p.api.setVisible(true);
  p.advance(200);
  assert.ok(frames().length>before,'returning from hidden restores the remaining hold');
  p.api.destroy();
 }
});
test('reduced-motion radar cues play with the final glyph and never repeat on a redraw',()=>{
 const p=panel('clock');
 p.reduced.matches=true;
 p.api.showAlert({kind:'bits',channel:'Viewer',amount:50,contact:{id:'viewer',role:'cheerer'}});
 p.advance(8050);
 p.api.updateTheme();
 p.advance(50);
 assert.deepEqual(p.calls.filter(call=>call[0]==='cue').map(call=>call[1]),['bits','radar-cheer']);
 p.api.destroy();
});
test('COMM consumes session events without polling or painting off-card, and resumes with recent activity',()=>{
 const p=panel('dashboard&message=cockpit',undefined,PANEL_CADENCE,false,15,true);p.advance(100);
 const event={id:'received-1',sequence:1,received_at:Date.now(),kind:'gift',actor:'TheNightShift',amount:5};
 const states=()=>p.calls.filter(c=>c[0]==='worker'&&c[1].state);
 p.api.updateActivity({entries:[event]});assert.equal(states().at(-1)[1].state.activity.rows[0].tag,'GIFT');assert.equal(states().at(-1)[1].state.activity.received,false);
 const active=states().length;p.api.updateActivity({event});assert.equal(states().length,active,'replay is inert');
 p.api.setVisible(false);const hidden=states().length;p.api.updateActivity({event:{...event,id:'received-2',sequence:2,kind:'follow'}});assert.equal(states().length,hidden);
 p.api.setVisible(true);p.advance(100);assert.equal(states().at(-1)[1].state.activity.rows[0].tag,'FOLLOW');assert.equal(states().at(-1)[1].state.activity.received,false);
 p.api.updateActivity({event:{...event,id:'received-3',sequence:3,kind:'follow'}});assert.equal(states().at(-1)[1].state.activity.received,true);p.api.destroy();
 const clock=panel('clock');clock.advance(100);const before=clock.paints();clock.api.updateActivity({event});clock.advance(100);assert.equal(clock.paints(),before);clock.api.destroy();
});
test('console media shares the visible renderer, pauses under visibility/reduced controls, and public display overrides remain page-local',()=>{
 const p=panel('dashboard&message=cockpit',undefined,PANEL_CADENCE,false,15,true);p.advance(100);
 const media=()=>p.calls.filter(c=>c[0]==='worker'&&c[1].media);
 p.api.updateNowPlaying({status:'playing',title:'Track'});p.api.updateAudio({bands:Array(48).fill(.5)});assert.equal(media().length,2);
 p.api.setVisible(false);const count=media().length;p.api.updateNowPlaying({status:'paused',title:'Track'});p.api.updateAudio({bands:Array(48).fill(.6)});assert.equal(media().length,count);
 p.api.setVisible(true);p.advance(100);p.reduced.matches=true;p.changes.forEach(fn=>fn());p.api.updateAudio({bands:Array(48).fill(.7)});assert.equal(media().length,count);
 assert.equal(p.api.updateTelemetry({readings:[{key:'cpu',status:'ok',value:61}],deck:{track:{status:'stopped',title:'External'},bands:Array(48).fill(0)}}),true);assert.equal(p.calls.filter(c=>c[0]==='monitor').at(-1)[1],false);
 const manualMedia=media().length;p.api.updateNowPlaying({status:'playing',title:'Live track'});p.api.updateAudio({bands:Array(48).fill(.7)});assert.equal(media().length,manualMedia);
 assert.equal(p.api.pushTwitchEvent({kind:'sub',actor:'Local fixture'}),true);
 const states=()=>p.calls.filter(c=>c[0]==='worker'&&c[1].state);assert.match(states().at(-1)[1].state.activity.rows[0].text,/Local fixture/);
 p.api.updateActivity({entries:[]});assert.match(states().at(-1)[1].state.activity.rows[0].text,/Local fixture/);
 p.api.pushTwitchEvent(null);p.api.updateTelemetry(null);assert.equal(p.calls.filter(c=>c[0]==='monitor').at(-1)[1],true);p.api.destroy();
 const clock=panel('clock');clock.advance(100);const before=clock.paints();clock.api.updateTelemetry({readings:[]});clock.api.pushTwitchEvent({kind:'follow',actor:'Local'});clock.api.updateAudio({bands:Array(48).fill(.7)});clock.advance(100);assert.equal(clock.paints(),before);assert.equal(clock.calls.filter(c=>c[0]==='worker'&&c[1].media).length,0);clock.api.destroy();
});

test('a CTA before the art turn preserves the card already prepared offscreen', () => {
  const p=panel('',undefined,{cta:45000,dashboard:Infinity,clock:Infinity},false,15,true);
  p.advance(70000);
  const prepared=p.calls.filter(c=>c[0]==='worker' && c[1].index!==undefined).map(c=>c[1].index);
  assert.deepEqual(prepared,[3,1,2,1],'prewarmed art, occasional CTA, then the same art card');
});

test('a longer art visit finishes after its full visible time, excluding a takeover', () => {
  const p=panel('art&scene=fixture',undefined,undefined,false,40);
  p.advance(16000);
  assert.equal(p.calls.filter(c=>c[0]==='terminate').length,0,'not cut off at the ordinary 15 seconds');
  p.api.showAlert({kind:'follow',channel:'Fixture'});
  p.advance(9000);
  p.advance(22000);
  assert.equal(p.calls.filter(c=>c[0]==='terminate').length,0);
  p.advance(2000);
  assert.equal(p.calls.filter(c=>c[0]==='terminate').length,1);
});

test('dialogue pauses and page boundaries wake without an incoming event', () => {
  const p = panel('quote', {pages:[{seconds:2,lines:['A','B'],replyFrom:1},{seconds:2,lines:['C']}]});
  p.advance(500);
  assert.ok(p.calls.some(c => c[0] === 'fillText' && c[1] === 'A'));
  assert.ok(!p.calls.some(c => c[0] === 'fillText' && c[1] === 'B'));
  p.advance(1000);
  assert.ok(p.calls.some(c => c[0] === 'fillText' && c[1] === 'B'));
  p.advance(1000);
  assert.ok(p.calls.some(c => c[0] === 'fillText' && c[1] === 'C'));
});

test('duels suspend MAGI until both the source and the strip are visible, preserving the visit', () => {
  const p = panel('', undefined, PANEL_CADENCE, false, 15, true);
  const monitor = () => p.calls.filter(c => c[0] === 'monitor').map(c => c[1]);
  const playing = () => p.calls.filter(c => c[0] === 'worker' && 'play' in c[1]).at(-1)[1].play;
  p.advance(18000);
  p.api.setRealtime(true);
  const paints = p.paints();
  p.advance(12000);
  p.api.setVisible(false);
  p.api.setRealtime(false);
  p.advance(12000);
  assert.deepEqual(monitor(), [true, false]);
  assert.equal(playing(), false);
  assert.equal(p.paints(), paints);
  p.api.setVisible(true);
  p.advance(1600);
  assert.equal(playing(), true);
  assert.deepEqual(monitor(), [true, false, true]);
  p.advance(600);
  assert.deepEqual(monitor(), [true, false, true, false]);
});

test('promos use visible event time and never spend or restart the underlying visit', () => {
  const p = panel('', undefined, PANEL_CADENCE, false, 15, true);
  const monitor = () => p.calls.filter(c => c[0] === 'monitor').map(c => c[1]);
  p.advance(19000);
  p.api.setRealtime(true);
  p.advance(3000);
  p.api.setVisible(false);
  p.api.showAlert({kind:'follow', channel:'Fixture'});
  p.advance(10000);
  assert.equal(p.api.promoFrame(), undefined);
  p.api.setVisible(true);
  const first = p.api.promoFrame();
  assert.equal(first.name, 'Fixture');
  assert.ok(!p.canvas.parentElement.classList.contains('raiding'));
  p.advance(3500);
  p.api.setVisible(false);
  p.advance(9000);
  p.api.setVisible(true);
  p.advance(1400);
  assert.equal(p.api.promoFrame(true), first);
  p.advance(100);
  assert.equal(p.api.promoFrame(true), undefined);
  assert.deepEqual(monitor(), [true, false]);
  assert.equal(p.jobs.size, 0);
  p.api.setRealtime(false);
  p.advance(800);
  assert.deepEqual(monitor(), [true, false, true]);
  assert.equal(p.calls.filter(c=>c[0]==='cue' && c[1]==='follow').length,1);
  p.advance(400);
  assert.deepEqual(monitor(), [true, false, true, false]);
});

test('promoted gifts retain late rosters and goal payoffs without replaying the full gift', () => {
  const p = panel('clock');
  p.api.updateGoals({revision:1,gift:{total:1,target:1},bits:{total:0,target:10}});
  p.api.setRealtime(true);
  p.api.showAlert({kind:'gift',channel:'Giver',amount:1,radar_gift:'id',goalReached:true});
  p.api.showAlert({kind:'raid',channel:'Raid',viewers:42});
  assert.equal(p.api.promoFrame().name,'Giver');
  p.advance(4500);
  p.api.updateGiftRecipient({id:'id',recipients:[{id:'1',name:'Recipient',color:'#aaaaaa'}]});
  p.advance(510);
  assert.equal(p.api.promoFrame().count,'42');
  p.advance(5010);
  assert.equal(p.api.promoFrame(),undefined);
  assert.ok(!p.calls.some(c=>c[0]==='radarCloseup'||c[0]==='goal'));
  p.api.setRealtime(false);
  p.advance(100);
  assert.equal(p.calls.find(c=>c[0]==='radarCloseup')[1].person.name,'Recipient');
  p.advance(8000);
  assert.ok(p.calls.some(c=>c[0]==='goal'));
  assert.deepEqual(p.calls.filter(c=>c[0]==='cue'&&['gift','raid'].includes(c[1])).map(c=>c[1]),['gift','raid']);
});

test('events suspend an in-flight takeover and return unshown alerts to the full queue', () => {
  const p = panel('clock');
  const raiding = () => p.canvas.parentElement.classList.contains('raiding');
  p.api.showAlert({kind:'follow',channel:'First'});
  p.advance(6000);
  p.api.setRealtime(true);
  assert.equal(raiding(),false);
  p.api.showAlert({kind:'bits',channel:'Second',amount:1});
  assert.equal(p.api.promoFrame().name,'Second');
  p.advance(5000);
  p.api.showAlert({kind:'follow',channel:'Third'});
  assert.equal(p.api.promoFrame(true),undefined);
  p.api.setRealtime(false);
  assert.ok(raiding());
  p.advance(1500);
  const cues = () => p.calls.filter(c=>c[0]==='cue').map(c=>c[1]);
  assert.deepEqual(cues(),['follow','bits']);
  p.advance(600);
  assert.deepEqual(cues(),['follow','bits','follow']);
  p.advance(8100);
  assert.equal(raiding(),false);
});

test('a duel holds fallback animation and goal canvas even across a source visibility change', () => {
  const art = panel('art', undefined, PANEL_CADENCE, true);
  const frames = () => art.calls.filter(c => c[0] === 'artFrame').length;
  art.advance(500);
  art.api.setRealtime(true);
  const before = frames();
  art.api.setVisible(false);
  art.api.setVisible(true);
  art.advance(25000);
  assert.equal(frames(), before);
  art.api.setRealtime(false);
  art.advance(500);
  assert.ok(frames() > before);
  const goal = panel('gift');
  goal.api.updateGoals({revision:0,gift:{target:10,total:2},bits:{target:1000,total:0}});
  goal.advance(500);
  const draws = () => goal.calls.filter(c => c[0] === 'goal').length;
  const count = draws();
  goal.api.setRealtime(true);
  goal.advance(5000);
  assert.equal(draws(),count);
  goal.api.setRealtime(false);
  goal.advance(500);
  assert.ok(draws()>count);
});

test('hidden panels stop drawing and resume queued alerts before normal content', () => {
  const p = panel('clock');
  p.advance(100);
  p.api.setVisible(false);
  const before = p.paints();
  p.api.showAlert({kind:'follow',channel:'Fixture'});
  p.advance(30000);
  assert.equal(p.paints(), before);
  p.api.setVisible(true);
  p.advance(100);
  assert.ok(p.paints() > before + 3);
  p.api.setVisible(false);
  const active = p.paints();
  p.advance(30000);
  assert.equal(p.paints(), active);
  p.api.setVisible(true);
  p.advance(100);
  assert.ok(p.paints() > active + 3, 'takeover has not expired while hidden');
});

test('hiding during a takeover also preserves the underlying dashboard visit', () => {
  const p = panel('dashboard',undefined,PANEL_CADENCE,false,15,true);
  p.advance(100);
  p.api.showAlert({kind:'follow',channel:'Fixture'});
  p.advance(1000);
  p.api.setVisible(false);
  p.advance(30000);
  p.api.setVisible(true);
  p.calls.length = 0;
  p.advance(8000);
  assert.ok(p.calls.some(call => call[0] === 'worker'), 'MAGI resumes');
});

test('stale dashboard stops polling and reduced-motion changes restart animated goals', () => {
  const dashboard = panel('dashboard',undefined,PANEL_CADENCE,false,15,true);
  dashboard.advance(95000);
  const stable = dashboard.paints();
  dashboard.advance(1000);
  assert.equal(dashboard.paints(), stable);
  const p = panel('gift');
  p.reduced.matches = true;
  p.api.updateGoals({revision:1,gift:{total:5,target:10},bits:{total:750,target:1000}});
  p.advance(1000);
  assert.equal(p.paints(), 1);
  p.reduced.matches = false;
  for (const change of p.changes) change();
  p.advance(100);
  assert.ok(p.paints() > 4);
});

test('Halo reveals the quote on visible time and gives each credit its own ink', () => {
  const p = panel('?preview=quote&loop=1&seconds=3');
  p.advance(180);
  assert.ok(p.calls.some(c => c[0] === 'fillText' && /^Hel/.test(c[1])));
  assert.ok(!p.calls.some(c => c[1] === 'Hello world.'));
  p.api.setVisible(false);
  p.advance(9000);
  p.api.setVisible(true);
  const seen = new Set();
  for (let i = 0; i < 10; i++) {
    p.advance(i ? 3020 : 800);
    const frame = p.calls.slice(p.calls.findLastIndex(c => c[0] === 'clearRect'));
    const ink = word => frame.find(c => c[0] === 'ink' && c[1] === word)[2];
    assert.equal(new Set(['Hello world.', '— Test', '   ·   Fixture'].map(ink)).size, 3);
    seen.add(ink('Hello world.'));
    assert.ok(frame.some(c => String(c[1]).startsWith('HALO / ')));
    assert.ok(frame.some(c => c[0] === 'strokeText'));
    assert.ok(!frame.some(c => c[0] === 'fillRect'));
  }
  assert.equal(seen.size, 10);
  p.api.destroy();
});

test('ordinary Halo quotes keep their shuffled ink through theme repaints', () => {
  const p = panel('quote');
  p.reduced.matches = true;
  const styles = [];
  const ink = () => p.calls.findLast(c => c[0] === 'ink' && c[1] === 'Hello world.')[2];
  for (let i = 0; i < 20; i++) {
    p.advance(i ? 14900 : 400);
    styles.push(ink());
    p.api.updateTheme();
    p.advance(100);
    assert.equal(ink(), styles.at(-1));
  }
  assert.equal(new Set(styles.slice(0,10)).size,10);
  assert.equal(new Set(styles.slice(10)).size,10);
  assert.notEqual(styles[9],styles[10]);
  assert.ok(!p.calls.some(c => c[0] === 'backing' || String(c[1]).startsWith('HALO / ')));
  p.api.destroy();
});

test('Halo keeps authored emphasis distinct from the three pooled colors', () => {
  const p = panel('quote&quoteInk=fg', { text: 'Keep this accent', author: 'Writer',
    source: 'Work', accents: { accent: 'amber' } });
  p.reduced.matches = true;
  p.advance(500);
  const ink = word => p.calls.findLast(c => c[0] === 'ink' && c[1] === word)[2];
  assert.equal(ink('accent'), '#ffffff');
  assert.equal(new Set(['Keep this ', 'accent', '— Writer', '   ·   Work'].map(ink)).size, 4);
  p.api.destroy();
});

test('duel promos keep pending goal changes, combine bursts and freeze the reveal on hide', () => {
  const p = panel('clock');
  const snapshot = (revision, total) => ({revision, gift:{total,target:10}, bits:{total:0,target:1000}});
  p.api.updateGoals(snapshot(0,0));
  p.api.setRealtime(true);
  for (let i=1;i<=3;i++) {
    p.api.updateGoals(snapshot(i,i));
    p.api.showAlert({kind:'sub',channel:'Pilot'+i,goal:{category:'gift',before:i-1,total:i,revision:i}});
    assert.equal(p.api.promoFrame().name,'Pilot'+i);
    p.advance(5100);
  }
  const draws = () => p.calls.filter(c=>c[0]==='goal');
  assert.equal(draws().length,0);
  p.api.setRealtime(false);
  p.advance(300);
  const last=draws().at(-1);
  assert.equal(last[1],'gift');
  assert.equal(last[4].before,0);
  assert.equal(last[4].total,3);
  p.api.setVisible(false);
  p.advance(20000);
  assert.equal(draws().at(-1),last);
  p.api.setVisible(true);
  p.advance(100);
  assert.ok(draws().at(-1)[3]<0.5);
  p.advance(5200);
  assert.ok(!p.canvas.parentElement.classList.contains('raiding'));
});

test('a delayed cheer uses its own contribution and reset retires earlier animations', () => {
  const p = panel('clock');
  const snapshot = (revision,total,resetRevision=0) =>
    ({revision,resetRevision,gift:{target:10,total:0},bits:{target:1000,total}});
  p.api.updateGoals(snapshot(1,20));
  p.api.updateGoals(snapshot(2,95));
  const event = {kind:'bits',channel:'Signal',amount:75,goal:{category:'bits',before:20,total:95,revision:2}};
  p.api.showAlert(event);
  p.api.updateGoals(snapshot(3,200));
  p.advance(8200);
  const draws = () => p.calls.filter(c=>c[0]==='goal');
  assert.equal(draws().at(-1)[4].total,95);
  assert.equal(draws().at(-1)[4].name,'Signal');
  const count=draws().length;
  p.api.updateGoals(snapshot(4,0,4));
  p.advance(100);
  assert.equal(draws().length,count);
  assert.ok(!p.canvas.parentElement.classList.contains('raiding'));
  p.api.resetGoals();
  p.api.updateGoals(snapshot(5,12,4));
  p.api.showAlert(event);
  p.advance(8400);
  assert.equal(draws().length,count);
});

test('a late theme rebuilds a pinned shop once with the original seed', () => {
  const p=panel('art&scene=tokyo-rain&artSeed=4');
  const starts=()=>p.calls.filter(c=>c[0]==='worker' && c[1].surface).map(c=>c[1].options);
  p.advance(200);
  assert.equal(starts().length,1);
  p.css.set('--cyan','#77aadd');
  p.api.updateTheme();
  p.advance(200);
  assert.equal(starts().length,2);
  assert.equal(starts()[1].seed,4);
  assert.equal(starts()[1].inks[0],'#77aadd');
  p.api.updateTheme();
  p.advance(200);
  assert.equal(starts().length,2);
  p.api.destroy();
});

test('a pinned looping scene keeps its clock across the normal 15-second boundary', () => {
  const p=panel('art&scene=spare');
  p.advance(31000);
  assert.equal(p.calls.filter(c=>c[0]==='worker' && c[1].surface).length,1);
  assert.equal(p.calls.filter(c=>c[0]==='terminate').length,0);
  p.api.destroy();
});
