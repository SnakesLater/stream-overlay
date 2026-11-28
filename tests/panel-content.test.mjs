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

test('dashboard visits select one of the two useful layouts or the two NOW SHOWING signs', () => {
  const visits = Array.from({length:4},(_,i)=>dashboardForVisit(i,info));
  assert.deepEqual(visits.map(v=>v.kind),['summary','category','wide','title']);
  assert.equal(visits[1].text,'NOW SHOWING · The Game · FEATURING EXAMPLE CHANNEL');
  assert.equal(visits[3].text,'NOW SHOWING · A stream title · STARRING EXAMPLE CHANNEL');
  assert.equal(dashboardForVisit(4,info).kind,'summary');
  assert.equal(dashboardForVisit(0,info,'title').text,visits[3].text);
});

test('dashboard signs distinguish unavailable category and title metadata', () => {
  assert.equal(dashboardForVisit(1,{status:'ok',category:'The Game'}).text,'NOW SHOWING · The Game');
  assert.equal(dashboardForVisit(1,{}).text,'NOW SHOWING · Category unavailable');
  assert.equal(dashboardForVisit(3,{...info,status:'unavailable'}).text,'NOW SHOWING · Stream title unavailable');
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
