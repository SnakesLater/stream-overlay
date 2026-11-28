import{telemetryModel}from'./telemetry-model.js';
import{travelTime}from'../ally-radar.js';
import{paintCockpitPlate}from'./radar-cockpit-plate.js';

const TAU=Math.PI*2,valid=r=>r?.status==='ok'&&Number.isFinite(r.value),clamp=n=>Math.max(0,Math.min(1,n)),gib=n=>n/1073741824;

export default function(options={}){
 const model=telemetryModel(options.seed||0),frame=()=> '     ';
 let plate,plateKey;
 frame.update=model.update;
 frame.paint=(ctx,width,height)=>{
  const{state,points,history,angle}=model,t=state.theme||{},c={ink:t.ink||'#020c17',paper:t.teal||'#f6dcac',signal:t.palette?.cyan||'#8cbfb8',accent:t.amber||'#faa968',muted:t.white||'#8cbfb8',mod:t.palette?.green||'#91c98b',sub:t.palette?.magenta||'#cf9acb'};
  const stale=state.status==='stale',warming=state.status==='warming',by=key=>state.readings?.find(r=>r?.key===key);
  const text=(value,x,y,size=14,color=c.paper,align='left',max)=>{ctx.fillStyle=color;ctx.font=`${size>=20?700:400} ${size}px monospace`;ctx.textAlign=align;ctx.fillText(String(value),x,y,...(max?[max]:[]));};
  const stroke=(context,fn,color=c.signal,alpha=.5,width=1)=>{context.globalAlpha=alpha;context.strokeStyle=color;context.lineWidth=width;context.beginPath();fn(context);context.stroke();context.globalAlpha=1;};
  const arc=(x,y,r,start,end,amount,color=c.signal,thick=8)=>{
   stroke(ctx,p=>p.arc(x,y,r,start,end),color,.15,thick);
   if(Number.isFinite(amount)&&!stale&&amount>0)stroke(ctx,p=>p.arc(x,y,r,start,start+(end-start)*clamp(amount)),color,.88,thick);
  };
  const percent=r=>valid(r)?`${r.value.toFixed(0)}%`:r?.status==='asleep'?'ASLEEP':warming||r?.status==='warming'?'WAIT':'N/A';
  // One DPR-sized static plate per active renderer. Recolor/rebuild only when
  // dimensions or live theme roles change; no independent animation clock.
  const key=[width,height,c.ink,c.paper,c.signal,c.accent,c.muted].join('|');
  if(key!==plateKey){
   plateKey=key;
   plate=typeof OffscreenCanvas==='function'?new OffscreenCanvas(width,height):ctx.canvas?.ownerDocument?.createElement('canvas');
   if(plate){plate.width=width;plate.height=height;}
   if(plate){
    const p=plate.getContext('2d');p.scale(width/1854,height/206);
    paintCockpitPlate(p,c);
   }
  }
  if(plate)ctx.drawImage(plate,0,0);else{ctx.fillStyle=c.ink;ctx.fillRect(0,0,width,height);}
  ctx.save();ctx.scale(width/1854,height/206);
  // GPU: both devices, their temperatures and VRAM share the left engine bay.
  const devices=by('gpu')?.devices||[];
  for(let i=0;i<2;i++){
   const gpu=devices.find(d=>d.key===(i?'gpu-nvidia':'gpu-amd')),y=80+i*65;
   const label=i?gpu?.detail?.match(/(?:RTX|GTX)\s+\d+\w*/)?.[0]||'NVIDIA':'AMD iGPU';
   arc(70,y+4,34,Math.PI,TAU,valid(gpu)?gpu.value/100:null);
   text(label,116,y-12,13,c.paper,'left',121);text(percent(gpu),116,y+15,gpu?.status==='asleep'?18:27,stale?c.muted:c.accent,'left',116);
   text(stale?'STALE':Number.isFinite(gpu?.temperature_c)?`${gpu.temperature_c.toFixed(0)}°C`:'TEMP N/A',248,y-10,13,c.signal);
   text(gpu?.memory?`VRAM ${gib(gpu.memory.used).toFixed(1)}/${gib(gpu.memory.total).toFixed(1)} GiB`:'VRAM N/A',235,y+7,11,c.signal,'left',96);
  }
  // CPU: two arc instruments; package temperature never leaves this bay.
  const cpu=by('cpu'),temp=by('temperature');
  arc(438,108,44,Math.PI,TAU,valid(cpu)?cpu.value/100:null);arc(549,108,44,Math.PI,TAU,valid(temp)?temp.value/100:null);
  text(percent(cpu),438,113,24,stale?c.muted:c.accent,'center',90);text(valid(temp)?`${temp.value.toFixed(0)}°C`:warming?'WAIT':'N/A',549,113,24,stale?c.muted:c.paper,'center',90);
  const cores=state.cpu_cores||[],pitch=170/Math.max(1,cores.length);text('THREADS',492,144,11,c.signal,'center');
  for(let i=0;i<Math.max(1,cores.length);i++){ctx.fillStyle=c.signal;ctx.globalAlpha=.13;ctx.fillRect(407+i*pitch,153,Math.max(1,pitch-3),19);if(Number.isFinite(cores[i])&&!stale){ctx.globalAlpha=.8;const h=clamp(cores[i]/100)*19;ctx.fillRect(407+i*pitch,172-h,Math.max(1,pitch-3),h);}}ctx.globalAlpha=1;
  // Battery fuel cell, state and input/output watts remain one power module.
  const battery=by('battery'),power=by('power'),charge=battery?.detail||power?.detail||'Unavailable';
  ctx.strokeStyle=c.signal;ctx.lineWidth=1;ctx.strokeRect(685,60,78,25);
  for(let i=0;i<8;i++){ctx.globalAlpha=valid(battery)&&!stale&&battery.value/100>i/8 ? .8 : .13;ctx.fillStyle=c.signal;ctx.fillRect(689+i*9,64,6,17);}ctx.globalAlpha=1;
  text(percent(battery),724,117,28,stale?c.muted:c.accent,'center',120);text(valid(power)?`${power.value.toFixed(1)}W`:warming?'WAIT':'N/A',724,146,23,c.paper,'center',120);
  text(stale?'STALE':charge.toUpperCase(),724,168,11,c.accent,'center',128);
  // RAM and storage allocation use measured capacity, not invented activity.
  const ram=by('ram'),memory=state.ram;
  text(memory?`${gib(memory.used).toFixed(1)}/${gib(memory.total).toFixed(1)} GiB`:'N/A',1270,49,18,stale?c.muted:c.accent,'right',156);
  for(let i=0;i<12;i++){ctx.strokeStyle=c.signal;ctx.globalAlpha=.35;ctx.strokeRect(1062+i*14,62,10,16);if(valid(ram)&&!stale&&ram.value/100*12>i){ctx.fillStyle=c.signal;ctx.globalAlpha=.85;ctx.fillRect(1064+i*14,64,6,12);}}ctx.globalAlpha=1;
  text(stale?'STALE':valid(ram)?`${ram.value.toFixed(0)}%`:'N/A',1270,77,12,c.signal,'right');
  const storage=state.storage,capacity=storage?.capacity;
  text(capacity?`${gib(capacity.used).toFixed(0)}/${gib(capacity.total).toFixed(0)} GiB`:warming?'WAIT':'N/A',1600,49,18,stale?c.muted:c.accent,'right',182);
  ctx.strokeStyle=c.signal;ctx.strokeRect(1308,61,292,11);if(capacity&&!stale){ctx.fillStyle=c.signal;ctx.globalAlpha=.8;ctx.fillRect(1310,63,288*clamp(capacity.used/capacity.total),7);ctx.globalAlpha=1;}
  const max=Math.max(1048576,...history.filter(Number.isFinite));let pen=false;
  stroke(ctx,p=>history.forEach((v,i)=>{if(!Number.isFinite(v)||stale){pen=false;return;}const x=1465+(48-history.length+i)/47*135,y=81-v/max*6;if(pen)p.lineTo(x,y);else p.moveTo(x,y);pen=true;}),c.signal,.8);
  text(capacity?`HOME FS · ${gib(capacity.available).toFixed(0)} GiB AV`:'HOME FS N/A',1308,91,10,c.signal,'left',151);
  text(stale?'STALE':Number.isFinite(storage?.read_bps)&&Number.isFinite(storage?.write_bps)?`R ${(storage.read_bps/1e6).toFixed(1)} · W ${(storage.write_bps/1e6).toFixed(1)} MB/s`:'I/O N/A',1600,94,10,c.signal,'right',178);
  // Network is numbers only, never interface or machine identifiers.
  const net=state.network,rate=v=>!stale&&Number.isFinite(v)?(v*8/1e6).toFixed(v*8/1e6>=100?0:1):'—';
  text(`RX ${rate(net?.download_bps)} Mb/s`,1638,77,11,c.paper,'left',95);text(`TX ${rate(net?.upload_bps)} Mb/s`,1822,94,11,c.paper,'right',98);
  text('TCP RTT',1638,61,9,c.signal);text(!stale&&net?.probe?.status==='ok'&&Number.isFinite(net.probe.rtt_ms)?`${Math.round(net.probe.rtt_ms)} ms`:stale?'STALE':net?.probe?.status==='checking'?'CHECK':'N/A',1822,51,20,c.accent,'right',130);
  // Three recent received events form a quiet communications display.
  const activity=state.activity||{status:'waiting',rows:[]};
  text(activity.status==='preview'?'PREVIEW':'SESSION',1820,123,9,c.signal,'right');
  ctx.save();ctx.beginPath();ctx.rect(1059,132,766,54);ctx.clip();
  if(!activity.rows.length)text(activity.status==='waiting'?'WAITING FOR ACTIVITY':'NO RECENT EVENTS',1062,155,12,c.muted);
  for(let i=0;i<Math.min(3,activity.rows.length);i++){
   const row=activity.rows[i],y=144+i*18;text(row.time,1062,y,11,c.signal);text(row.tag,1112,y,11,c.accent,'left',62);text(row.text,1184,y,12,c.paper,'left',636);
  }
  ctx.restore();
  // Anonymous audience and observed chatter contacts are distinct signals.
  const stream=state.stream||{},radar=stream.radar,contacts=stream.contacts||[];
  ctx.save();ctx.beginPath();ctx.arc(927,103,74,0,TAU);ctx.clip();
  if(radar?.status==='ok'){
   const scale=width/1854,dot=Math.max(1,Math.round(1.4*scale))/scale;
   ctx.fillStyle=c.signal;ctx.globalAlpha=.6;
   for(const[px,py]of points)ctx.fillRect(Math.round((927+px*83)*scale)/scale,Math.round((103+py*83)*scale)/scale,dot,dot);
   ctx.globalAlpha=1;
  }
  if(!state.reduced)stroke(ctx,p=>{p.moveTo(927,103);p.lineTo(927+Math.cos(angle)*73,103+Math.sin(angle)*73);},c.signal,.25);
  ctx.restore();
  for(const contact of contacts){
   const a=((Math.imul(contact.key,2654435761)>>>0)/4294967296)*TAU,x=927+Math.cos(a)*95,y=103+Math.sin(a)*95,roles=contact.roles;
   ctx.fillStyle=roles&1?c.mod:roles&2?c.sub:roles&4?c.accent:roles&8?c.signal:c.paper;ctx.fillRect(x-2,y-2,4,4);
   if(roles&&(roles&(roles-1))){ctx.strokeStyle=c.paper;ctx.globalAlpha=.65;ctx.strokeRect(x-3.5,y-3.5,7,7);ctx.globalAlpha=1;}
  }
  // Clear a small central reading window without obscuring the outer contacts.
  ctx.fillStyle=c.ink;ctx.fillRect(858,82,138,43);
  text('TRAVEL',927,94,10,c.signal,'center');text(travelTime(stream,stream.now_ms),927,117,20,c.accent,'center',131);
  text(stream.status!=='ok'?'NO SIGNAL':stream.live?radar?.status==='ok'?'LIVE':'AUDIENCE N/A':'OFFLINE',927,150,10,c.signal,'center',132);
  if(stale||warming)text(stale?'STALE · LAST RECEIVED':'ACQUIRING TELEMETRY',140,17,11,c.signal);
  // Small role legend uses the same live theme roles as contact marks.
  if(!stale&&!warming)for(const[label,x,color]of[['MOD',140,c.mod],['SUB',207,c.sub],['GIFT',274,c.accent],['FOLLOW',348,c.signal]]){ctx.fillStyle=color;ctx.fillRect(x,8,3,3);text(label,x+9,15,10,color);}
  ctx.restore();
 };
 return frame;
}
