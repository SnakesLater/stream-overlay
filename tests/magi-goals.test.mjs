import test from 'node:test';
import assert from 'node:assert/strict';
import {brickWall,drawGoal} from '../web/goal-panel.js';
import {ART_VIEW} from '../web/panel-layout.js';

test('large bricks account for the entire range including a short last brick',()=>{
  for(const target of [1,10,249,250,251,997,1000,25000]){
    const {order,step}=brickWall(target);
    assert.ok(order.length<=250);
    assert.equal(order.length,Math.ceil(target/step));
    assert.equal(new Set(order.map(m=>m.i)).size,order.length);
    const last=new Map();
    for(const {x,y} of order){
      assert.ok(y<(last.get(x)??Infinity));
      last.set(x,y);
    }
    assert.deepEqual(order,brickWall(target).order);
  }
  assert.equal(brickWall(1000).step,4);
});

function paint(kind,target,total,clock,arrival,reduced=false){
  const words=[],rects=[];
  const ctx=new Proxy({
    fillText:s=>words.push(s),
    fillRect:(...args)=>rects.push(args),
    createLinearGradient:()=>({addColorStop(){}}),
    createRadialGradient:()=>({addColorStop(){}}),
  },{get:(o,k)=>o[k]??(()=>{})});
  drawGoal(ctx,kind,{target,total},clock,arrival,reduced,ART_VIEW);
  assert.ok(rects.flat().every(Number.isFinite));
  return {words,rects};
}
test('partial cheers chip the next brick and a large cheer settles to the saved board',()=>{
  const bricks = bits => paint('bits',1000,bits,0).rects.filter(([x,y,w,h])=>y===13&&w>20&&h>=10);
  const count=bits=>paint('bits',1000,bits,0).rects.filter(([x,y,w,h])=>y<=81&&w>20&&w<30&&h===14).length;
  assert.ok(bricks(0).length>0);
  assert.equal(count(0),250);
  assert.equal(count(3),250);
  assert.notDeepEqual(paint('bits',1000,3,0).rects,paint('bits',1000,0,0).rects);
  assert.equal(count(4),249);
  assert.equal(count(1000),0);
  const cheer={before:3,total:1500,name:'Nova'};
  assert.ok(paint('bits',1000,1500,.3,cheer).words.includes('Nova'));
  assert.deepEqual(paint('bits',1000,1500,7,cheer).rects,paint('bits',1000,1500,7).rects);
  for(let i=0;i<=70;i++)paint('bits',1000,1500,i/10,cheer);
});
test('survivors stay after arrival, victory holds and reduced motion paints the settled board',()=>{
  for(const target of [1,10,50]){
    const event={before:0,total:target,name:'Nova'};
    assert.ok(paint('gift',target,target,.1,event).words.includes('INBOUND'));
    assert.ok(paint('gift',target,target,5,event).words.includes('ORBIT SECURED'));
    for(const kind of ['gift','bits']){
      assert.deepEqual(paint(kind,target,target,.2,event,true),paint(kind,target,target,0));
    }
  }
});
