import assert from 'node:assert/strict';
import test from 'node:test';
import tvWall,{meta} from '../web/artwork/tv-wall.js';
import {scenes} from '../web/art-scenes.js';

test('each locked CRT carries real palette color through a complete frame', () => {
  const frame=tvWall({seed:0}),color=new Uint8Array(meta.cols*meta.rows);
  for(const [i,set] of frame.appearance.entries()) {
    const rows=frame((4-set.phase+10)%10,{color}).split('\n');
    assert.equal(rows.length,meta.rows);
    assert.ok(rows.every(row=>row.length===meta.cols));
    assert.ok(color.every(index=>index<meta.palette.length));
    const picture=new Set();
    for(let y=8;y<21;y++)for(let x=i*60+6;x<i*60+41;x++)picture.add(color[y*meta.cols+x]);
    assert.ok(picture.size>=3,'tuned pictures must retain multiple colors');
  }
});

test('seeded cabinet/picture choices stay stable through tuning and retain the old pin', () => {
  const a=tvWall({seed:17}),b=tvWall({seed:17});
  const appearance=structuredClone(a.appearance),colorA=new Uint8Array(meta.cols*meta.rows),colorB=colorA.slice();
  assert.equal(new Set(appearance.map(s=>s.model)).size,3);
  assert.equal(new Set(appearance.map(s=>s.picture)).size,4);
  for(const time of [0,2,4,8,10,14]) {
    assert.equal(a(time,{color:colorA}),b(time,{color:colorB}));
    assert.deepEqual(colorA,colorB);
    assert.deepEqual(a.appearance,appearance);
  }
  assert.notDeepEqual(tvWall({seed:18}).appearance,appearance);
  assert.equal(scenes.length,38);
  assert.equal(scenes.filter(s=>s.meta.name==='tv static').length,1);
  assert.ok(scenes.find(s=>s.meta.name==='tv static').meta.aliases.includes('tv-wall'));
});
