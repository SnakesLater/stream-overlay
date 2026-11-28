import test from'node:test';import assert from'node:assert/strict';
import cockpit from'../web/artwork/radar-cockpit.js';
function harness(run){
 const original=globalThis.OffscreenCanvas,words=[],arcs=[];let plates=0;
 const context=()=>new Proxy({},{get:(_,key)=>key==='fillText'?((text,x,y)=>words.push({text,x,y})):key==='arc'?((...args)=>arcs.push(args)):()=>{},set:()=>true});
 globalThis.OffscreenCanvas=class{constructor(){plates++;}getContext(){return context();}};
 try{run({ctx:context(),words,arcs,plates:()=>plates});}finally{if(original===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=original;}
}
const sample={sampled_at:1,status:'ok',readings:[{key:'gpu',devices:[{key:'gpu-amd',status:'ok',value:17},{key:'gpu-nvidia',status:'asleep'}]}],network:{download_bps:1e6,upload_bps:2e6,probe:{status:'ok',rtt_ms:16}},stream:{status:'ok',live:true,started_at:'2026-11-18T00:00:00Z',now_ms:Date.parse('2026-11-18T01:23:45Z'),radar:{status:'ok',count:37},contacts:[{key:1,roles:3}]}};
test('Lagrang3 groups every instrument around a central 200px radar without a numeric viewer label',()=>harness(({ctx,words,arcs})=>{
 const frame=cockpit();frame.update(sample);frame.paint(ctx,1854,206);
 for(const text of['Lagrang3','GPU','CPU','PWR','RAM','MEM / STORAGE','NET','COMM','TRAVEL','01:23:45','ASLEEP','AUDIENCE','CHAT CONTACTS'])assert.ok(words.some(w=>w.text===text),text);
 assert.ok(arcs.some(([x,y,r])=>x===927&&y===103&&r===100));assert.ok(words.every(w=>w.y>=0&&w.y<=206));
 assert.ok(!words.some(w=>/orbital|command|viewer|\b37\b/i.test(w.text)));
}));
test('COMM renders three compact activity rows below the right-side instruments without rebuilding the static plate',()=>harness(({ctx,words,plates})=>{
 const frame=cockpit();frame.update(sample);frame.paint(ctx,1854,206);const count=plates();
 words.length=0;
 frame.update({...sample,activity:{status:'preview',rows:[{time:'12:03',tag:'RAID',text:'MidnightArcade · 42 raiders'},{time:'12:02',tag:'GIFT',text:'TheNightShift · 5 subs'},{time:'12:01',tag:'FOLLOW',text:'NeonFern'}]}});frame.paint(ctx,1854,206);
 assert.equal(plates(),count);assert.ok(words.some(w=>w.text==='PREVIEW'));assert.ok(words.some(w=>w.text==='NeonFern'));
 for(const row of words.filter(w=>['MidnightArcade · 42 raiders','TheNightShift · 5 subs','NeonFern'].includes(w.text))){assert.ok(row.x>=1047);assert.ok(row.y>=132&&row.y<=186);}
}));
test('static cockpit plate is cached across readings, motion preferences and role changes, and rebuilt for theme/DPR',()=>harness(({ctx,plates})=>{
 const frame=cockpit();frame.update(sample);frame.paint(ctx,1854,206);assert.equal(plates(),1);
 for(let i=2;i<20;i++){frame.update({...sample,sampled_at:i,reduced:true});frame.paint(ctx,1854,206);}assert.equal(plates(),1);
 frame.update({...sample,theme:{white:'#abcdef'}});frame.paint(ctx,1854,206);assert.equal(plates(),2);
 frame.paint(ctx,3708,412);assert.equal(plates(),3);
}));
test('missing and offline cockpit state stays explicit, without invented network rates or uptime',()=>harness(({ctx,words})=>{
 const frame=cockpit();frame.update({status:'stale',readings:[],stream:{status:'ok',live:false,radar:{status:'offline'}}});frame.paint(ctx,1854,206);
 assert.ok(words.some(w=>w.text==='OFFLINE'));assert.ok(words.some(w=>w.text==='RX — Mb/s'));assert.ok(words.some(w=>w.text==='STALE'));
 assert.ok(!words.some(w=>w.text==='0%'||w.text==='00:00:00'));
}));
