import{createActivityFeed}from'./activity-feed.js';
import{clean}from'./artwork/console-graphics.js';
const number=(v,min=0,max=1e15)=>Number.isFinite(v)&&v>=min&&v<=max?v:null;
const capacity=c=>c&&number(c.total,1)!==null&&number(c.used,0,c.total)!==null&&number(c.available,0,c.total)!==null?{used:c.used,total:c.total,available:c.available}:null;
const states=new Set(['ok','warming','unavailable','asleep','stale']);
const reading=(r,gpu=false)=>({key:r.key,status:states.has(r.status)?r.status:'unavailable',value:number(r.value,r.key==='temperature'?-20:0,r.key==='power'?100000:r.key==='temperature'?150:100),
 detail:gpu?String(r.detail||'').slice(0,128):['Charging','Discharging','Full','Not charging'].includes(r.detail)?r.detail:'Unknown state',
 ...(gpu?{temperature_c:number(r.temperature_c,-20,150),memory:capacity(r.memory)}:{})});
// Public display adapters pass an allowlist into the renderer, not raw payloads.
export function normalizeConsoleTelemetry(data,now=Date.now()){
 if(!data||typeof data!=='object'||!Array.isArray(data.readings))return null;
 const keys=['cpu','ram','temperature','battery','power','gpu'];
 const readings=data.readings.slice(0,32).filter(r=>r&&keys.includes(r.key)).map(r=>({...reading(r),...(r.key==='gpu'?{devices:Array.isArray(r.devices)?r.devices.slice(0,2).filter(d=>d&&['gpu-amd','gpu-nvidia'].includes(d.key)).map(d=>reading(d,true)):[]}:{})}));
 const net=data.network||{},probe=net.probe||{},storage=data.storage||{};
 const deck=data.deck&&typeof data.deck==='object'?{
  ...(data.deck.track&&typeof data.deck.track==='object'?{track:{status:['playing','paused','stopped'].includes(data.deck.track.status)?data.deck.track.status:'unavailable',artist:clean(data.deck.track.artist,128),title:clean(data.deck.track.title,256)}}:{}),
  ...(Array.isArray(data.deck.bands)&&data.deck.bands.length===48?{bands:data.deck.bands.map(v=>number(v,0,1)??0)}:{})}:null;
 return{sampled_at:number(data.sampled_at,0,now+5000)??now,status:states.has(data.status)?data.status:'ok',readings,...(deck?{deck}:{}),
  external_power:typeof data.external_power==='boolean'?data.external_power:null,
  cpu_cores:Array.isArray(data.cpu_cores)?data.cpu_cores.slice(0,128).map(v=>number(v,0,100)):[],ram:capacity(data.ram),
  storage:{status:states.has(storage.status)?storage.status:'unavailable',capacity:capacity(storage.capacity),read_bps:number(storage.read_bps),write_bps:number(storage.write_bps)},
  network:{status:states.has(net.status)?net.status:'unavailable',download_bps:number(net.download_bps),upload_bps:number(net.upload_bps),probe:{status:['ok','checking','unreachable'].includes(probe.status)?probe.status:'unavailable',rtt_ms:number(probe.rtt_ms,0,60000),sequence:Number.isSafeInteger(probe.sequence)&&probe.sequence>=0?probe.sequence:0}}};
}
export function localConsoleActivity(now=Date.now){
 const feed=createActivityFeed();let sequence=0;const events=[];
 return{
  push(event){
   if(!event||!['follow','sub','resub','gift','bits','redemption','raid'].includes(event.kind))return false;
   if(event.id&&events.some(e=>e.id===event.id))return false;
   const next={id:String(event.id||`local-${sequence+1}`).slice(0,256),sequence:++sequence,received_at:number(event.received_at,0,8.64e15)??now(),
    kind:event.kind,actor:event.is_anonymous===true?'Anonymous':clean(event.actor||'Anonymous',100),amount:Number.isSafeInteger(event.amount)&&event.amount>=0?event.amount:null,detail:clean(event.detail,150)};
   events.push(next);if(events.length>20)events.shift();return feed.update({preview:true,entries:events});
  },
  snapshot:()=>feed.snapshot(),
 };
}
