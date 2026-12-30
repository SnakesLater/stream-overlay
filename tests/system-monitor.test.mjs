import assert from 'node:assert/strict';
import test from 'node:test';
import { createSystemMonitor } from '../web/system-monitor.js';
import gauge from '../web/artwork/mecha-dashboard.js';

test('system readings are demand-driven, pause immediately and discard late responses', async () => {
  const samples = [], jobs = new Map(); let sequence = 0, requests = 0, resolve;
  const monitor = createSystemMonitor(s => samples.push(s), {
    fetchSample: () => { requests++; return new Promise(r => { resolve = r; }); },
    schedule: fn => { jobs.set(++sequence, fn); return sequence; }, cancel: id => jobs.delete(id), now: () => 0,
  });
  assert.equal(requests, 0); monitor.setActive(true); assert.equal(requests, 1);
  monitor.setActive(false); resolve({ sampled_at: Date.now(), readings: [] }); await new Promise(r => setImmediate(r));
  assert.equal(jobs.size, 0); assert.equal(samples.length, 1, 'late hidden response does not repaint');
  monitor.setActive(true); resolve({ sampled_at: Date.now(), readings: [{ value: 64 }] }); await new Promise(r => setImmediate(r));
  assert.equal(samples.at(-1).status, 'ok'); assert.equal(jobs.size, 1);
  monitor.destroy(); assert.equal(jobs.size, 0);
});
test('both GPU meters remain visible with independent zero/asleep/unavailable and stale states', () => {
  const words=[],ctx=new Proxy({}, {get:(_,name)=>name==='fillText'?((text,x)=>{if(x<470)words.push(text);}):()=>{},set:()=>true});
  const frame=gauge(),readings=Array(6).fill(null);
  readings[5]={key:'gpu',devices:[{key:'gpu-amd',status:'ok',value:37},{key:'gpu-nvidia',status:'asleep',value:null}]};
  frame.update({status:'ok',readings});frame.paint(ctx,1854,206);
  for(const word of ['AMD','NVIDIA','37%','ASLEEP'])assert.ok(words.includes(word),word);
  assert.ok(!words.includes('0%'),'sleeping NVIDIA is never a fabricated zero');
  readings[5].devices[1]={key:'gpu-nvidia',status:'ok',value:0};words.length=0;
  frame.update({status:'ok',readings});frame.paint(ctx,1854,206);assert.ok(words.includes('0%'));assert.ok(!words.includes('ASLEEP'));
  words.length=0;frame.update({status:'stale',readings});frame.paint(ctx,1854,206);assert.equal(words.filter(w=>w==='STALE').length,2);
  words.length=0;readings[5].devices[1]={key:'gpu-nvidia',status:'unavailable',value:null};frame.update({status:'ok',readings});frame.paint(ctx,1854,206);assert.ok(words.includes('N/A'));assert.ok(!words.includes('0%'));
});
test('failed updates show stale data after five seconds, never invented readings', async () => {
  let now = 0, job, fail = false; const samples = [];
  const monitor = createSystemMonitor(s => samples.push(s), {
    fetchSample: async () => { if (fail) throw new Error(); return { sampled_at: Date.now(), readings: [{ value: 64 }] }; },
    now: () => now, schedule: fn => { job = fn; return 1; }, cancel() {},
  });
  monitor.setActive(true); await new Promise(r => setImmediate(r)); fail = true; now = 4000; await job();
  assert.equal(samples.at(-1).status, 'ok'); now = 5000; await job();
  assert.equal(samples.at(-1).status, 'stale'); assert.equal(samples.at(-1).readings[0].value, 64); monitor.destroy();
});
test('the mecha dashboard groups real values into five hardware modules and keeps theme updates out of history',()=>{
  const words=[],points=[],ctx=new Proxy({}, {get:(_,name)=>name==='fillText'?((text,x,y)=>words.push({text,x,y})):name==='lineTo'?((x,y)=>points.push([x,y])):()=>{},set:()=>true});
  const frame=gauge(),readings=['cpu','ram','temperature','battery','power','gpu'].map((key,i)=>({key,status:'ok',value:[25,48,64,82,12.5,0][i],detail:i===3?'Discharging':''}));
  const sample={status:'ok',sampled_at:1,readings,cpu_cores:[10,20,30,40],ram:{used:7.2*2**30,total:15*2**30},storage:{capacity:{used:412*2**30,total:1000*2**30,available:588*2**30},read_bps:2000000,write_bps:1000000}};
  for(let t=1;t<=100;t++)frame.update({...sample,sampled_at:t});
  frame.paint(ctx,1854,206);
  for(const text of ['GPU','CPU','PWR','RAM','MEM / STORAGE','64°C','12.5W','DISCHARGING','412/1000 GiB'])assert.ok(words.some(w=>w.text===text),text);
  assert.ok(words.find(w=>w.text==='64°C').x>478&&words.find(w=>w.text==='64°C').x<814,'CPU owns its temperature');
  const trace=points.filter(([x,y])=>x>=1590&&x<=1832&&y>=150&&y<=174);assert.ok(trace.length<=47);
  points.length=0;frame.update({...sample,sampled_at:100,theme:{amber:'#abcdef'}});frame.paint(ctx,1854,206);
  assert.equal(points.filter(([x,y])=>x>=1590&&x<=1832&&y>=150&&y<=174).length,trace.length);
});
test('both dashboard skins keep network numbers and anonymous allies separate, and freeze the sweep for reduced motion',()=>{
  for(const skin of ['hardware','cyberdeck']){
    const words=[],sweeps=[],ctx=new Proxy({}, {get:(_,name)=>name==='fillText'?(text=>words.push(text)):name==='arc'?((x,y,r,start,end)=>{if(r===34&&start!==0)sweeps.push(end);}):()=>{},set:()=>true});
    const frame=gauge({skin,seed:17}),sample={status:'ok',sampled_at:1,readings:[],network:{download_bps:15e6,upload_bps:2e6,probe:{status:'ok',rtt_ms:15.7}},stream:{status:'ok',live:true,started_at:'2026-11-18T00:00:00Z',now_ms:Date.parse('2026-11-18T01:23:45Z'),radar:{status:'ok',count:37}}};
    frame.update(sample);frame.paint(ctx,1854,206);const angle=sweeps.at(-1);
    for(const word of ['NET','STREAM','RX 120','TX 16.0','16 ms','TCP RTT','TRAVEL','01:23:45','ALLIES'])assert.ok(words.includes(word),skin+' '+word);
    assert.ok(!words.some(w=>/viewer|\b37\b/i.test(w)),'no numeric audience label');
    frame.update({...sample,sampled_at:2,reduced:true});frame.paint(ctx,1854,206);assert.equal(sweeps.at(-1),angle);
    frame.update({...sample,sampled_at:3,reduced:true});frame.paint(ctx,1854,206);assert.equal(sweeps.at(-1),angle);
    frame.update({...sample,sampled_at:4});frame.paint(ctx,1854,206);assert.notEqual(sweeps.at(-1),angle);
    words.length=0;frame.update({...sample,status:'stale'});frame.paint(ctx,1854,206);assert.ok(words.includes('STALE'));assert.ok(words.includes('RX —'));assert.ok(!words.includes('16 ms'));
    words.length=0;frame.update({...sample,stream:{status:'ok',live:false,radar:{status:'offline'}}});frame.paint(ctx,1854,206);assert.ok(words.includes('OFFLINE'));assert.ok(words.includes('—'));assert.ok(!words.includes('ALLIES'));
  }
});
