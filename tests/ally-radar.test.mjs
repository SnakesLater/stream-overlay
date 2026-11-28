import test from'node:test';import assert from'node:assert/strict';
import{viewerSnapshot,radarPoints,drawAllyRadar,travelTime,MAX_RADAR_DOTS}from'../web/ally-radar.js';
test('radar has one anonymous stable blip per reported viewer without numeric labels',()=>{
 for(const count of[0,1,7,100]){const points=radarPoints(count,4);assert.equal(points.length,count);assert.ok(points.every(([x,y])=>x*x+y*y<=.84**2+.00001));assert.deepEqual(points,radarPoints(count,4));}
 assert.deepEqual(radarPoints(5,4).slice(0,4),radarPoints(4,4));assert.equal(radarPoints(MAX_RADAR_DOTS+1).length,MAX_RADAR_DOTS);
 const words=[],ctx=new Proxy({},{get:(_,key)=>key==='fillText'?(text=>words.push(text)):()=>{},set:()=>true});
 drawAllyRadar(ctx,{x:0,y:0,snapshot:{status:'ok',count:1},points:radarPoints(1)});assert.deepEqual(words,['ALLIES']);
 assert.equal(viewerSnapshot({status:'ok',live:true,viewer_count:1}).count,1);
 assert.equal(viewerSnapshot({status:'ok',live:false,viewer_count:8}).status,'offline');assert.equal(viewerSnapshot({status:'ok',live:true}).count,null);
 assert.equal(viewerSnapshot({status:'ok',live:true,viewer_count:1},true).status,'unavailable');
});
test('Travel is stream uptime, not device uptime; unknown/offline do not invent a timer',()=>{
 const stream={status:'ok',live:true,started_at:'2026-11-18T12:00:00Z'};
 assert.equal(travelTime(stream,Date.parse('2026-11-18T13:02:03Z')),'01:02:03');assert.equal(travelTime({...stream,live:false}),'—');assert.equal(travelTime({...stream,started_at:'invalid'}),'—');
});
