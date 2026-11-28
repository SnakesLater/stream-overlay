import{telemetryModel}from'./telemetry-model.js';
import{clean}from'./console-graphics.js';
export const clamp=n=>Math.max(0,Math.min(1,n));
export const valid=r=>r?.status==='ok'&&Number.isFinite(r.value);
export function batteryFlow(power){
 if(!valid(power))return null;
 const state=power.detail?.toLowerCase();
 return state==='discharging'?-Math.abs(power.value):state==='charging'?Math.abs(power.value):power.value===0?0:null;
}
export function consoleModel(seed=0){
 const shared=telemetryModel(seed),cpuHistory=[],audio=new Float32Array(48),smooth=new Float32Array(24);
 const model={shared,cpuHistory,audio,smooth,audienceBins:[],track:{status:'unavailable',artist:'',title:''},dirty:true,
  clock:0,phase:0,trackTime:0,cpuAt:0,audioAt:-Infinity,rxAt:-Infinity,probeAt:-Infinity};
 let cpuStamp,rowsKey,probeSequence,previousPoints,pendingCpu=false,pendingAudio=false,pendingRx=false,pendingProbe=false,previous=0;
 model.update=data=>{
  shared.update(data);model.dirty=true;
  if(previousPoints!==shared.points){
   previousPoints=shared.points;model.audienceBins=Array.from({length:120},()=>[]);
   for(const[px,py]of shared.points){const a=(Math.atan2(py,px)+Math.PI*2)%(Math.PI*2);model.audienceBins[Math.floor(a/(Math.PI*2)*120)].push([Math.round(1400+px*83),Math.round(103+py*83),a]);}
  }
  if(Number.isFinite(data.sampled_at)&&data.sampled_at!==cpuStamp){
   cpuStamp=data.sampled_at;const cpu=data.readings?.find(r=>r.key==='cpu');
   cpuHistory.push(valid(cpu)&&data.status==='ok'?cpu.value:null);if(cpuHistory.length>48)cpuHistory.shift();pendingCpu=true;
  }
  const rows=JSON.stringify(data.activity?.rows||[]);
  if(data.activity?.received===true&&rowsKey!==rows&&data.activity?.rows?.length)pendingRx=true;
  rowsKey=rows;
  const sequence=data.network?.probe?.sequence;
  if(Number.isSafeInteger(sequence)&&sequence>=0){if(probeSequence!==undefined&&sequence>probeSequence)pendingProbe=true;probeSequence=sequence;}
  if(data.deck)model.media(data.deck);
 };
 model.media=data=>{
  if(data.track){
   const raw=data.track,next={status:['playing','paused','stopped'].includes(raw.status)?raw.status:'unavailable',artist:clean(raw.artist,128),title:clean(raw.title,256)};
   if(next.artist!==model.track.artist||next.title!==model.track.title)model.trackTime=0;
   model.track=next;
  }
  if(Array.isArray(data.bands)&&data.bands.length===48){for(let i=0;i<48;i++)audio[i]=Number.isFinite(data.bands[i])?clamp(data.bands[i]):0;pendingAudio=true;}
 };
 model.tick=time=>{
  const dt=Math.max(0,Math.min(.1,time-previous));previous=time;model.clock=time;
  if(pendingCpu){model.cpuAt=time;pendingCpu=false;}
  if(pendingAudio){model.audioAt=time;pendingAudio=false;}
  if(pendingRx){model.rxAt=time;pendingRx=false;}
  if(pendingProbe){model.probeAt=time;pendingProbe=false;}
  if(!shared.state.reduced&&model.track.status==='playing'){model.phase=(model.phase+dt*1.7)%(Math.PI*2);model.trackTime+=dt;}
  for(let i=0;i<24;i++){
   const target=!shared.state.reduced&&time-model.audioAt<1.5?(audio[i*2]+audio[i*2+1])/2:0;
   smooth[i]+=(target-smooth[i])*(1-Math.exp(-dt*(target>smooth[i]?32:9)));
  }
 };
 return model;
}
