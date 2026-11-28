import test from'node:test';import assert from'node:assert/strict';
import{consoleModel,batteryFlow}from'../web/artwork/console-model.js';
import consoleFrame from'../web/artwork/cassette-console.js';
import gauge from'../web/artwork/mecha-dashboard.js';
import{normalizeConsoleTelemetry,localConsoleActivity}from'../web/console-adapters.js';
import{createConsoleDemo}from'../web/console-demo-source.js';

const sample={status:'ok',sampled_at:1,readings:[{key:'cpu',status:'ok',value:25},{key:'power',status:'ok',value:24.5,detail:'Discharging'},{key:'battery',status:'ok',value:82}],external_power:false,
 cpu_cores:[10,20,30,40,50,60,70,80,90,20,40,60],stream:{status:'ok',live:false,radar:{status:'offline'}},network:{probe:{status:'ok',rtt_ms:16,sequence:1}},activity:{status:'ok',rows:[]}};
test('center-zero watts use known battery flow; external power never implies a charging direction',()=>{
 for(const[detail,value]of[['Discharging',-24.5],['Charging',24.5],['Full',null],['Unknown',null]])assert.equal(batteryFlow({status:'ok',value:24.5,detail}),value);
 assert.equal(batteryFlow({status:'ok',value:0,detail:'Full'}),0);assert.equal(batteryFlow({status:'unavailable',value:24.5,detail:'Charging'}),null);
});
test('CPU history is bounded by real sample timestamps; audio/activity updates cannot invent samples',()=>{
 const m=consoleModel(17);m.update(sample);
 for(let i=0;i<60;i++){m.media({bands:Array(48).fill(.5)});m.update({...sample,activity:{status:'preview',rows:[{text:'event '+i}]}});}assert.equal(m.cpuHistory.length,1);
 for(let i=2;i<=80;i++)m.update({...sample,sampled_at:i});assert.equal(m.cpuHistory.length,48);assert.ok(m.cpuHistory.every(v=>v===25));
 m.update({...sample,sampled_at:81,readings:[]});assert.equal(m.cpuHistory.at(-1),null);
});
test('tape transport pauses for stopped/paused/reduced states and metadata changes reset only the track clock',()=>{
 const m=consoleModel();m.update(sample);m.media({track:{status:'playing',artist:'Artist',title:'Track'}});m.tick(0);m.tick(.1);const phase=m.phase;assert.ok(phase>0);
 m.media({track:{status:'paused',artist:'Artist',title:'Track'}});m.tick(.2);assert.equal(m.phase,phase);
 m.media({track:{status:'stopped',artist:'Artist',title:'Track'}});m.tick(.3);assert.equal(m.phase,phase);
 m.update({...sample,reduced:true});m.media({track:{status:'playing',title:'New track'}});m.tick(.4);assert.equal(m.phase,phase);assert.equal(m.trackTime,0);
 m.update(sample);m.tick(.5);assert.ok(m.phase>phase);assert.equal(m.cpuHistory.length,1);
});
test('RX/probe lamps pulse on changes, and audio decays after feed loss without new samples',()=>{
 const m=consoleModel();m.update(sample);m.tick(0);assert.equal(m.probeAt,-Infinity);
 m.update({...sample,network:{probe:{status:'ok',sequence:2,rtt_ms:16}},activity:{received:true,rows:[{time:'12:00',tag:'SUB',text:'A',sequence:1}]}});m.media({bands:Array(48).fill(1)});m.tick(.1);
 assert.equal(m.probeAt,.1);assert.equal(m.rxAt,.1);assert.ok(m.smooth[0]>.9);
 m.update({...sample,network:{probe:{status:'ok',sequence:2,rtt_ms:16}},activity:{received:true,rows:[{time:'12:00',tag:'SUB',text:'A',sequence:1}]}});m.tick(.2);assert.equal(m.probeAt,.1);assert.equal(m.rxAt,.1);
 m.update({...sample,activity:{received:true,rows:[{time:'12:00',tag:'SUB',text:'A',sequence:2}]}});m.tick(.25);assert.equal(m.rxAt,.25);
 m.update({...sample,activity:{rows:[{time:'12:00',tag:'SUB',text:'A',sequence:3}]}});m.tick(.26);assert.equal(m.rxAt,.25,'hidden/replayed history is quiet');
 for(let t=.3;t<5;t+=.1)m.tick(t);assert.ok(m.smooth.every(v=>v<.001));assert.equal(m.cpuHistory.length,1);
});
test('anonymous sweep points are bounded and bucketed once per held audience snapshot',()=>{
 const m=consoleModel(17),s={...sample,stream:{radar:{status:'ok',count:65540}}};m.update(s);
 assert.equal(m.audienceBins.flat().length,65536);const bins=m.audienceBins;m.update({...s,sampled_at:2});assert.equal(m.audienceBins,bins);
 m.update({...sample,sampled_at:3});assert.equal(m.audienceBins.flat().length,0);
});
test('display adapters allowlist hardware fields, retain measured capacities, bound contacts/events and preserve anonymous gifts',()=>{
 const raw={...sample,readings:[...sample.readings,{key:'ram',status:'ok',value:120},{key:'private',value:1}],ram:{used:4,total:16,available:12},access_token:'secret',network:{interface:'private',probe:{status:'ok',sequence:3,rtt_ms:16}}};
 const s=normalizeConsoleTelemetry({...raw,deck:{track:{status:'paused',title:'External'},bands:Array(48).fill(2),token:'secret'}},100);assert.ok(!JSON.stringify(s).includes('secret'));assert.ok(!JSON.stringify(s).includes('private'));assert.equal(s.ram.used,4);assert.equal(s.readings.find(r=>r.key==='ram').value,null);assert.equal(normalizeConsoleTelemetry(null),null);assert.equal(s.deck.track.status,'paused');assert.ok(s.deck.bands.every(v=>v===0));
 const feed=localConsoleActivity(()=>100);assert.equal(feed.push({kind:'chat'}),false);
 for(let i=0;i<30;i++)feed.push({id:'a'+i,kind:'gift',actor:'Hidden donor',is_anonymous:true,amount:5});assert.equal(feed.snapshot().rows.length,3);assert.equal(feed.snapshot().status,'preview');assert.ok(feed.snapshot().rows.every(r=>r.text==='Anonymous · 5 subs'));assert.equal(feed.push({id:'a29',kind:'gift'}),false);
});
test('standalone simulation has one demand-controlled sampler and no continuing work when hidden/destroyed',()=>{
 let samples=0,events=0,job=null,created=0;const demo=createConsoleDemo({onTelemetry:s=>{samples++;assert.equal(s.cpu_cores.length,12);},onEvent:()=>events++,now:()=>100000000,
 schedule:(fn,ms)=>{assert.equal(ms,1000);job=fn;created++;return 1;},cancel:()=>{job=null;}});
 demo.setActive(true);demo.setActive(true);assert.equal(created,1);assert.equal(samples,1);for(let i=0;i<15;i++)job();assert.equal(events,1);demo.setActive(false);assert.equal(job,null);const count=samples;demo.setActive(false);assert.equal(samples,count);demo.setActive(true);demo.destroy();assert.equal(job,null);
});
function harness(run){
 const old=globalThis.OffscreenCanvas,words=[];let plates=0;
 const context=()=>new Proxy({measureText:value=>({width:Array.from(String(value)).length*7})},{get:(o,k)=>k in o?o[k]:k==='fillText'?(value,x,y)=>words.push({value,x,y}):()=>{},set:()=>true});
 globalThis.OffscreenCanvas=class{constructor(w,h){if(w>=1854&&h>=206)plates++;}getContext(){return context();}};
 try{run({ctx:context(),words,plates:()=>plates});}finally{if(old===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=old;}
}
test('native console caches its physical plate, retains honest states and keeps the classic cockpit separately selectable',()=>harness(({ctx,words,plates})=>{
 const frame=consoleFrame();frame.update(sample);frame.paint(ctx,1854,206,0);assert.equal(plates(),2);
 for(const label of['−24.5W','BATT-DRAIN','12 LOGICAL','OFFLINE','TRACK DATA UNAVAILABLE'])assert.ok(words.some(w=>w.value===label),label);
 const count=plates();frame.media({track:{status:'playing',title:'New track'}});frame.paint(ctx,1854,206,.1);assert.equal(plates(),count);
 frame.update({...sample,status:'stale'});frame.paint(ctx,1854,206,.2);assert.ok(words.some(w=>w.value==='STALE'));
 frame.paint(ctx,3708,412,.3);assert.equal(plates(),count+2);assert.ok(words.every(w=>w.y>=0&&w.y<=206));
 words.length=0;const classic=gauge({skin:'cockpit-classic'});classic.update(sample);classic.paint(ctx,1854,206);assert.ok(words.some(w=>w.value==='Lagrang3'));assert.ok(words.some(w=>w.value==='MEM / STORAGE'));
}));
test('console rebuilds cached theme layers only when theme colors change',()=>harness(({ctx,plates})=>{
 const frame=consoleFrame(),theme={teal:'#f0a0d0',amber:'#ffe080',white:'#ffffff',muted:'#b0b0b0'};
 frame.update({...sample,theme});frame.paint(ctx,1854,206,0);const first=plates();
 frame.update({...sample,theme:{...theme}});frame.paint(ctx,1854,206,.1);assert.equal(plates(),first);
 frame.update({...sample,theme:{...theme,teal:'#80c0ff'}});frame.paint(ctx,1854,206,.2);assert.equal(plates(),first+2);
}));
