import assert from 'node:assert/strict';
import test from 'node:test';
import * as lounge from '../web/artwork/lava-lounge.js';
import * as tokyo from '../web/artwork/tokyo-panorama.js';
import {createFjordLight} from '../web/artwork/fjord-light.js';

test('the lamp wall fills the strip and animates without shop dialogue',()=>{
  const frame = lounge.default({seed:4});
  const first = frame(0);
  assert.ok(first.split('\n').every(line => line.length === lounge.meta.cols));
  assert.notEqual(first, frame(5));
  assert.equal(frame.events, undefined);
});
test('Tokyo preserves every original row/column at a natural square-cell scale',()=>{
  assert.equal(tokyo.meta.rows,100);assert.equal(tokyo.meta.sourceColumns.width,200);assert.equal(tokyo.meta.cols,900);
  assert.ok(Math.abs(1854/tokyo.meta.cols-206/tokyo.meta.rows)<.001);assert.equal(tokyo.meta.fullSource,true);
});
test('Fjord uses one deterministic curtain phase across the complete sky and its reflected coordinates',()=>{
  const a=createFjordLight(),b=createFjordLight();a.update(7);b.update(7);
  for(const x of [-80,-1,0,199,200,279]){assert.deepEqual(a.at(x,25),b.at(x,25));assert.ok(a.at(x,25).every(Number.isFinite));}
  const before=a.at(240,24);a.update(8);assert.notDeepEqual(a.at(240,24),before);
});
