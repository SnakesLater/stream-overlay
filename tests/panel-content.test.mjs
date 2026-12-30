import assert from 'node:assert/strict';
import test from 'node:test';
import { CTAS, marqueeForVisit, dashboardForVisit } from '../web/panel-content.js';
import marquee, { meta, messageColumns } from '../web/artwork/marquee.js';

const track = {status:'playing',title:'Song Title',artist:'An Artist'};
const info = {status:'ok',channel:'Example Channel',category:'The Game',title:'A stream title'};

test('automatic marquees contain only CTAs and advance fairly once per visit', () => {
  const visits = Array.from({length:6},(_,i)=>marqueeForVisit(i,track,info));
  assert.ok(visits.every(v=>v.kind==='cta'));
  assert.deepEqual(visits.map(v=>v.text),[...CTAS,...CTAS]);
  assert.equal(marqueeForVisit(0,{},{},'listening').text,CTAS[0]);
});

test('old dashboard pins open MAGI and explicit signs remain available', () => {
  for (const pin of [undefined,'summary','wide','hardware','cyberdeck','cockpit-classic','cockpit-cassette']) {
    assert.equal(dashboardForVisit(1,info,pin).kind, 'cockpit');
  }
  assert.match(dashboardForVisit(0,info,'category').text,/The Game/);
  assert.equal(dashboardForVisit(0,{},'title').text,'NOW SHOWING · Stream title unavailable');
});

test('long and accented marquee messages retain valid frames and a full-pass duration', () => {
  const text='NOW LISTENING · '+ 'Très long titre — '.repeat(20);
  const frame=marquee({text,speed:16});
  const duration=Math.max(15,messageColumns(text)/16+2);
  assert.ok(duration>15);
  for(const t of [0,14,duration-1]) {
    const lines=frame(t).split('\n');
    assert.equal(lines.length,meta.rows);
    assert.ok(lines.every(line=>line.length===meta.cols));
  }
  assert.equal(messageColumns('Très'),messageColumns('Tres'));
});
