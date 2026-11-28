import{radarPoints}from'../ally-radar.js';
// One bounded, demand-driven history model shared by every hardware skin.
export function telemetryModel(seed=0){
 const model={state:{readings:[],status:'warming'},history:[],gpuHistory:[[],[]],points:[],angle:seed%360*Math.PI/180};
 let stamp,radarCount=null;
 model.update=data=>{
  model.state=data;
  const count=data.stream?.radar?.status==='ok'?data.stream.radar.count:null;
  if(count!==radarCount){radarCount=count;model.points=radarPoints(count,seed);}
  if(data.sampled_at===stamp)return;
  stamp=data.sampled_at;
  const s=data.storage;
  model.history.push(Number.isFinite(s?.read_bps)&&Number.isFinite(s?.write_bps)?s.read_bps+s.write_bps:null);
  if(model.history.length>48)model.history.shift();
  const devices=data.readings?.find(r=>r?.key==='gpu')?.devices||[];
  for(let i=0;i<2;i++){
   const gpu=devices.find(d=>d.key===(i?'gpu-nvidia':'gpu-amd'));
   model.gpuHistory[i].push(gpu?.status==='ok'&&Number.isFinite(gpu.value)?gpu.value:null);
   if(model.gpuHistory[i].length>48)model.gpuHistory[i].shift();
  }
  if(!data.reduced)model.angle=(model.angle+.12)%(Math.PI*2);
 };
 return model;
}
