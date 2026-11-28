import assert from 'node:assert/strict';
import test from 'node:test';
import { loungePlan, loungeFrame, LOUNGE_SECONDS } from '../web/artwork/lounge-dialogue.js';
import * as lounge from '../web/artwork/lava-lounge.js';
import * as tokyo from '../web/artwork/tokyo-panorama.js';
import {createFjordLight} from '../web/artwork/fjord-light.js';

test('both patrons can start and react; seeded plans preserve flavor and have substantial quiet time',()=>{
  const starters=new Set(),flavors=new Set();let rare=0;
  for(let seed=0;seed<200;seed++){
    const plan=loungePlan({seed});assert.deepEqual(plan,loungePlan({seed}));starters.add(plan.starter);flavors.add(plan.flavor);if(plan.reaction!=='normal')rare++;
    assert.equal(loungeFrame(plan,17).phase,'idle');assert.equal(loungeFrame(plan,24).text,plan.flavor);
    assert.equal(loungePlan({seed,allowRare:false}).reaction,'normal');
  }
  assert.equal(starters.size,2);assert.ok(flavors.size>100);assert.ok(rare>0&&rare<25);
  assert.equal(lounge.meta.seconds,LOUNGE_SECONDS);assert.ok(lounge.meta.aliases.includes('lava-lounge'));
});
test('forced enthusiastic preview contains both exact reactions and a completed return',()=>{
  const plan=loungePlan({seed:4,reaction:'enthusiastic'});
  assert.equal(loungeFrame(plan,32.1).exclamation,true);
  assert.equal(loungeFrame(plan,34).text,'fuck yeah, dude. Vape Nation!');
  assert.equal(loungeFrame(plan,40).text,'VAPE NAYSH!');assert.equal(loungeFrame(plan,45).phase,'idle');
});
test('the renderer emits one reaction cue, with no cue after a skipped reaction window',()=>{
  const frame=lounge.default({plan:loungePlan({seed:4,reaction:'enthusiastic'})});frame(0);
  assert.deepEqual(frame.events(31.9),[]);
  const [cue]=frame.events(32.1);assert.equal(cue.cue,'lounge');assert.ok(Math.abs(cue.remainingMs-900)<.001);
  assert.deepEqual(frame.events(32.5),[]);
  const skipped=lounge.default({plan:loungePlan({seed:4,reaction:'disapproving'})});skipped(0);assert.deepEqual(skipped.events(34),[]);
});
test('disapproving patron repeats the actual flavor slowly, faces the viewer, pauses and returns',()=>{
  const plan=loungePlan({seed:7,reaction:'disapproving'});
  assert.equal(loungeFrame(plan,33).front,true);assert.ok(loungeFrame(plan,35).text.length<plan.flavor.length);
  assert.equal(loungeFrame(plan,40.99).text,plan.flavor);assert.equal(loungeFrame(plan,44.5).text,'...');
  assert.equal(loungeFrame(plan,44.5).front,false);assert.equal(loungeFrame(plan,47).text,'What the fu-... Why?...');
  assert.equal(loungeFrame(plan,52).phase,'idle');assert.ok(LOUNGE_SECONDS>52+10);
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
