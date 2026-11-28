// Explicit DEMO source only. Production never imports or starts this sampler.
export function createConsoleDemo({onTelemetry,onEvent,now=Date.now,schedule=setInterval,cancel=clearInterval}){
 const G=1073741824,start=now()-5025000;let step=0,timer=null;
 const tick=()=>{
  const at=now(),cpu=35+Math.sin(step*.36)*18,charging=step%80>=60;
  const readings=['cpu','ram','temperature','battery','power','gpu'].map((key,i)=>({key,status:'ok',value:[cpu,48,64+Math.sin(step*.2)*4,82,12.5+Math.sin(step*.3)*4,42][i],detail:i===3||i===4?charging?'Charging':'Discharging':''}));
  readings[5].devices=[{key:'gpu-amd',status:'ok',value:17+Math.sin(step*.4)*12,temperature_c:64,memory:{used:.2*G,total:.5*G,available:.3*G}},
   {key:'gpu-nvidia',status:'ok',value:42+Math.sin(step*.24)*25,detail:'GeForce RTX 3060 Laptop GPU',temperature_c:71,memory:{used:5.1*G,total:6*G,available:.9*G}}];
  onTelemetry({sampled_at:at,status:'ok',readings,external_power:charging,cpu_cores:Array.from({length:12},(_,i)=>Math.max(0,Math.min(100,cpu+Math.sin(step*.5+i)*28))),ram:{used:7.2*G,total:15*G,available:7.8*G},
   storage:{status:'ok',capacity:{used:412*G,total:1000*G,available:588*G},read_bps:2e6,write_bps:1e6},network:{status:'ok',download_bps:15e6,upload_bps:2e6,probe:{status:'ok',rtt_ms:16+Math.sin(step*.1)*3,sequence:1+Math.floor(step/15)}},
   stream:{status:'ok',live:true,started_at:new Date(start).toISOString(),now_ms:at,radar:{status:'ok',count:37},contacts:[{key:1,roles:1},{key:2,roles:2},{key:3,roles:4},{key:4,roles:8}]},
   deck:{track:{status:'playing',artist:'Seatbelts',title:'Tank! · Lagrang3 demonstration tape'},bands:Array.from({length:48},(_,i)=>Math.max(0,(Math.sin(i*.48+step*.5)+1)*.32+Math.sin(i*.17+step)*.1))}});
  if(step>0&&step%14===0)onEvent({kind:['follow','sub','gift','raid'][Math.floor(step/14)%4],actor:['NeonFern','CopperCircuit','TheNightShift','MidnightArcade'][Math.floor(step/14)%4],amount:5});
  step++;
 };
 return{
  setActive(value){if(value&&timer===null){tick();timer=schedule(tick,1000);}else if(!value){cancel(timer);timer=null;}},
  destroy(){cancel(timer);timer=null;},
 };
}
