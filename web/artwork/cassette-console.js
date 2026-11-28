import{travelTime}from'../ally-radar.js';
import{consoleModel,batteryFlow,valid,clamp}from'./console-model.js';
import{CONSOLE_COLORS as defaults,FONT,text,fit,line,screen,segments,digits,lamp}from'./console-graphics.js';
import{paintConsolePlate}from'./console-plate.js';

const TAU=Math.PI*2,gib=n=>n/1073741824;
const surface=(ctx,w,h)=>{
 const p=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):ctx.canvas?.ownerDocument?.createElement('canvas');
 if(p){p.width=w;p.height=h;}return p;
};
export default function(options={}){
 const model=consoleModel(options.seed||0),frame=()=> '     ';
 let c={...defaults},themeKey='';
 let plate,values,caption,audience,audiencePoints,captionKey='',captionWidth=0,captionShort='',densityKey;
 frame.update=model.update;frame.media=model.media;
 function readings(p){
  const s=model.shared.state,stale=s.status==='stale',ok=s.status==='ok',by=key=>s.readings?.find(r=>r.key===key),color=stale?c.muted:c.green;
  const percent=r=>valid(r)?`${r.value.toFixed(0)}%`:r?.status==='asleep'?'ASLEEP':s.status==='warming'||r?.status==='warming'?'WAIT':'N/A';
  const batt=by('battery'),power=by('power'),flow=ok?batteryFlow(power):null;
  if(valid(batt)){const end=digits(p,batt.value.toFixed(0).padStart(3,' '),25,59,27,stale?c.muted:c.amber);text(p,'%',25+end,85,17,stale?c.muted:c.amber);}
  else text(p,percent(batt),68,80,20,c.muted,'center');
  text(p,flow===null?stale?'STALE':'— W':`${flow>0?'+':flow<0?'−':''}${Math.abs(flow).toFixed(1)}W`,245,81,24,stale?c.muted:flow<0?c.amber:c.green,'right',true);
  // Center-zero battery flow; printed scale is ±60 W, values remain unclipped.
  for(let i=0;i<24;i++){
   const magnitude=flow===null?0:Math.min(12,Math.abs(flow)/60*12),active=flow<0?i<12&&i>=12-magnitude:i>=12&&i<12+magnitude;
   p.fillStyle=active?(flow<0?c.amber:c.green):'#21342b';p.fillRect(20+i*9.65,111,7,12);
  }
  const devices=by('gpu')?.devices||[],gpu=devices.find(d=>d.key==='gpu-nvidia'&&valid(d)&&Number.isFinite(d.temperature_c))||devices.find(d=>valid(d)&&Number.isFinite(d.temperature_c));
  const temp=ok?gpu?.temperature_c:null;
  text(p,gpu?.key==='gpu-nvidia'?'MAIN':gpu?'AUX':'N/A',251,153,9,c.muted,'right');
  for(let i=0;i<24;i++){const degrees=40+i/23*55;p.fillStyle=Number.isFinite(temp)&&temp>=degrees?(degrees>=95?c.red:degrees>=80?c.amber:c.green):'#23352c';p.fillRect(20+i*7.2,165,5,9);}
  text(p,Number.isFinite(temp)?`${temp.toFixed(0)}°C`:stale?'STALE':'N/A',251,179,20,stale?c.muted:temp>=95?c.red:temp>=80?c.amber:c.green,'right',true);
  // Independent status plates; a genuine awake 0% remains distinct from sleep.
  for(let i=0;i<2;i++){
   const d=devices.find(d=>d.key===(i?'gpu-nvidia':'gpu-amd')),x=292+i*185,ready=ok&&valid(d),name=i?d?.detail?.match(/(?:RTX|GTX)\s*[\w-]+/)?.[0]||'NVIDIA':'AMD';
   text(p,fit(p,`${i?'MAIN-CORE':'AUX-GFX'} [${name}]`,158,10),x+8,47,10,ready?c.white:c.muted);
   const status=stale?'STALE':ready?(d.value>0?'ACTIVE':'IDLE'):d?.status==='asleep'?'STBY / ASLEEP':'N/A';
   text(p,status,x+8,60,9,ready?c.green:c.amber);text(p,percent(d),x+166,61,20,ready?c.green:c.muted,'right',true);
   segments(p,x+9,68,155,8,ready?d.value/100:null,{count:18,color:c.green});
   const aux=[Number.isFinite(d?.temperature_c)?`${d.temperature_c.toFixed(0)}°C`:'TEMP N/A',d?.memory?`VRAM ${gib(d.memory.used).toFixed(1)}/${gib(d.memory.total).toFixed(1)} GiB`:'VRAM N/A'].join(' · ');
   text(p,fit(p,aux,159,8),x+8,91,8,c.muted);
  }
  const cpu=by('cpu'),pkg=by('temperature');
  text(p,'CPU LOAD',301,122,9,c.muted);text(p,percent(cpu),519,136,23,color,'right',true);
  text(p,valid(pkg)?`CPU PKG ${pkg.value.toFixed(0)}°C`:'CPU TEMP N/A',293,193,11,stale?c.muted:c.amber);
  const cores=Array.isArray(s.cpu_cores)?s.cpu_cores.slice(0,128):[],cols=cores.length<=16?4:Math.ceil(Math.sqrt(cores.length)),rows=Math.ceil(cores.length/cols),pitch=Math.min(24,104/cols,47/Math.max(1,rows));
  for(let i=0;i<cores.length;i++){
   const x=542+(110-cols*pitch)/2+(i%cols)*pitch,y=125+(53-rows*pitch)/2+Math.floor(i/cols)*pitch;
   p.fillStyle='#203b2e';p.fillRect(x,y,Math.max(2,pitch-3),Math.max(2,pitch-3));
   if(ok&&Number.isFinite(cores[i])){p.globalAlpha=.12+.88*clamp(cores[i]/100);p.fillStyle=c.green;p.fillRect(x+1,y+1,Math.max(1,pitch-5),Math.max(1,pitch-5));p.globalAlpha=1;}
  }
  if(!cores.length)text(p,'N/A',598,155,14,c.muted,'center');
  text(p,cores.length?`${cores.length} LOGICAL`:'THREADS N/A',652,193,10,c.muted,'right');
  const ram=s.ram,storage=s.storage,cap=storage?.capacity;
  if(ram){
   p.globalAlpha=stale?.35:.85;p.fillStyle=c.green;p.fillRect(692,51,221*clamp(ram.used/ram.total),10);p.globalAlpha=1;
   text(p,`${gib(ram.used).toFixed(1)} / ${gib(ram.total).toFixed(1)} GiB`,803,80,19,stale?c.muted:c.green,'center',true);
   for(let i=1;i<=3;i++)text(p,`${(gib(ram.total)*i/3).toFixed(0)}G`,690+i*75,41,8,c.muted,'right');
  }else text(p,'RAM N/A',803,80,15,c.muted,'center');
  const fraction=cap?.total>0?cap.used/cap.total:null;
  text(p,`DSK-01 // ${fraction===null?'N/A':`${(fraction*100).toFixed(0)}% CAP`}`,703,101,10,c.muted);
  segments(p,694,108,216,5,ok?fraction:null,{count:36,color:c.amber});
  text(p,cap?`HOME FS ${gib(cap.used).toFixed(0)}/${gib(cap.total).toFixed(0)} GiB`:'HOME FS N/A',692,127,12,c.white);
  text(p,cap?`${gib(cap.available).toFixed(0)} GiB AV`:'—',913,127,8,c.muted,'right');
  const io=!stale&&Number.isFinite(storage?.read_bps)&&Number.isFinite(storage?.write_bps)?`R ${(storage.read_bps/1e6).toFixed(1)} / W ${(storage.write_bps/1e6).toFixed(1)} MB/s`:'I/O N/A';
  text(p,io,692,141,11,c.white);
  const probe=s.network?.probe,rtt=ok&&probe?.status==='ok'&&Number.isFinite(probe.rtt_ms)?Math.round(probe.rtt_ms):null;
  if(rtt!==null&&rtt<1000)digits(p,String(rtt).padStart(3,'0'),693,170,18,rtt>=250?c.red:rtt>=100?c.amber:c.green);
  else text(p,stale?'STALE':rtt!==null?`${rtt}`:probe?.status==='checking'?'WAIT':'N/A',692,189,16,c.muted);
  const rate=v=>ok&&Number.isFinite(v)?`${(v*8/1e6).toFixed(1)}`:'—';
  text(p,rtt===null?'RTT N/A':rtt>=100?'RTT-HIGH':'RTT-OK',916,161,9,rtt===null?c.muted:rtt>=100?c.amber:c.green,'right');
  text(p,`RX ${rate(s.network?.download_bps)} Mb/s`,916,182,12,c.white,'right');text(p,`TX ${rate(s.network?.upload_bps)} Mb/s`,916,196,12,c.white,'right');
  // Military display formatting leaves the normalized session feed untouched.
  const activity=s.activity||{},tags={SUB:'NEW_SUB',RESUB:'RESUB',FOLLOW:'FOLLOW',GIFT:'GIFT',BITS:'BITS',RAID:'RAID',REDEEM:'REDEEM'};
  if(!activity.rows?.length)text(p,activity.status==='waiting'?'WAITING FOR ACTIVITY':'NO RECENT EVENTS',1523,59,11,c.muted);
  for(let i=0;i<Math.min(3,activity.rows?.length||0);i++){
   const row=activity.rows[i],y=50+i*40;
   text(p,`[${row.time}] ${tags[row.tag]||row.tag} >>`,1523,y,11,c.amber);
   text(p,fit(p,String(row.text).toUpperCase(),306,12),1523,y+16,12,c.green);
  }
  text(p,activity.status==='preview'?'PREVIEW':'SESSION',1832,161,8,c.muted,'right');
  // Viewer points are held by the existing controller and baked once per state.
  if(audience)p.drawImage(audience,1297,0,206,206);
  for(const contact of s.stream?.contacts||[]){
   const a=((Math.imul(contact.key,2654435761)>>>0)/4294967296)*TAU,x=1400+Math.cos(a)*94,y=103+Math.sin(a)*94;contactMark(p,x,y,contact.roles);
  }
  p.fillStyle=c.glass;p.fillRect(1338,82,124,42);
  text(p,'TRAVEL',1400,94,9,c.muted,'center');text(p,travelTime(s.stream,s.stream?.now_ms),1400,117,19,c.amber,'center',true);
  text(p,s.stream?.status!=='ok'?'NO SIGNAL':s.stream.live?'LIVE':'OFFLINE',1400,148,10,c.muted,'center');
 }
 function contactMark(p,x,y,roles){
  p.strokeStyle=roles&1?c.cyan:roles&2?c.green:roles&4?c.amber:c.muted;p.fillStyle=p.strokeStyle;p.lineWidth=1;
  if(roles&1){p.beginPath();p.moveTo(x,y-4);p.lineTo(x+4,y);p.lineTo(x,y+4);p.lineTo(x-4,y);p.closePath();p.stroke();}
  else if(roles&2){p.beginPath();p.arc(x,y,2,0,TAU);p.fill();line(p,x-5,y-4,x-5,y+4,c.green);line(p,x+5,y-4,x+5,y+4,c.green);}
  else if(roles&4){p.fillRect(x-2,y-2,4,4);}else{p.beginPath();p.arc(x,y,1.5,0,TAU);p.fill();}
  if(roles&&(roles&(roles-1))){p.strokeStyle=c.white;p.strokeRect(x-6,y-6,12,12);}
 }
 frame.paint=(ctx,width,height,time=0)=>{
  const key=width+'x'+height,scale=width/1854;
  model.tick(time);const s=model.shared.state,reduced=Boolean(s.reduced);
  const theme=s.theme||{},nextTheme=[theme.teal,theme.amber,theme.white,theme.muted].join('|');
  if(themeKey!==nextTheme){themeKey=nextTheme;c={...defaults,green:theme.teal||defaults.green,cyan:theme.teal||defaults.cyan,amber:theme.amber||defaults.amber,white:theme.white||defaults.white,muted:theme.muted||defaults.muted};densityKey=null;audiencePoints=null;}
  if(densityKey!==key){densityKey=key;plate=surface(ctx,width,height);values=surface(ctx,width,height);if(plate){const p=plate.getContext('2d');p.scale(width/1854,height/206);paintConsolePlate(p,c);}model.dirty=true;captionKey='';audiencePoints=null;}
  if(audiencePoints!==model.shared.points){
   audiencePoints=model.shared.points;audience=surface(ctx,Math.round(206*scale),Math.round(206*scale));
   if(audience){const p=audience.getContext('2d');p.scale(scale,scale);p.beginPath();p.arc(103,103,73,0,TAU);p.clip();p.fillStyle=c.green;p.globalAlpha=.6;for(const[px,py]of audiencePoints)p.fillRect(Math.round(103+px*83),Math.round(103+py*83),1.5,1.5);}
  }
  if(model.dirty&&values){const p=values.getContext('2d');p.clearRect(0,0,width,height);p.save();p.scale(width/1854,height/206);readings(p);p.restore();model.dirty=false;}
  if(plate)ctx.drawImage(plate,0,0);if(values)ctx.drawImage(values,0,0);
  ctx.save();ctx.scale(width/1854,height/206);
  const ext=s.external_power,drain=s.readings?.find(r=>r.key==='power')?.detail?.toLowerCase()==='discharging';
  lamp(ctx,20,40,ext===true?c.green:c.amber,ext===true||drain&&(reduced||Math.floor(time*2)%2===0));
  text(ctx,s.status==='stale'?'STALE':ext===true?'EXT-PWR':drain?'BATT-DRAIN':'PWR N/A',31,44,10,ext===true?c.green:c.amber);
  const thermal=s.readings?.find(r=>r.key==='gpu')?.devices?.some(d=>valid(d)&&d.temperature_c>=95);
  if(s.status==='ok'&&thermal)lamp(ctx,106,150,c.red,reduced||Math.floor(time*2)%2===0);
  if(!reduced&&s.status==='ok'&&model.cpuHistory.length){
   ctx.save();ctx.beginPath();ctx.rect(298,142,226,32);ctx.clip();ctx.beginPath();ctx.strokeStyle=c.green;ctx.lineWidth=1.2;let pen=false;
   const shift=Math.min(1,Math.max(0,time-model.cpuAt));
   model.cpuHistory.forEach((v,i)=>{if(!Number.isFinite(v)){pen=false;return;}const x=522-(model.cpuHistory.length-1-i+shift)*4.65,y=172-clamp(v/100)*27;if(pen)ctx.lineTo(x,y);else ctx.moveTo(x,y);pen=true;});ctx.stroke();ctx.restore();
  }else if(reduced){ctx.save();ctx.beginPath();ctx.strokeStyle=c.green;ctx.lineWidth=1;let pen=false;model.cpuHistory.forEach((v,i)=>{if(!Number.isFinite(v)){pen=false;return;}const x=522-(model.cpuHistory.length-1-i)*4.65,y=172-clamp(v/100)*27;if(pen)ctx.lineTo(x,y);else ctx.moveTo(x,y);pen=true;});ctx.stroke();ctx.restore();}
  lamp(ctx,822,157,c.green,!reduced&&time-model.probeAt<.35);
  lamp(ctx,1817,18,c.amber,!reduced&&time-model.rxAt<.45);text(ctx,'RX',1827,21,8,c.muted);
  for(const x of[1026,1204]){
   ctx.fillStyle='#3b3529';ctx.beginPath();ctx.arc(x,106,26,0,TAU);ctx.fill();ctx.strokeStyle='#726a52';ctx.lineWidth=1;ctx.stroke();
   ctx.fillStyle='#0c100e';ctx.beginPath();ctx.arc(x,106,16,0,TAU);ctx.fill();
   for(let i=0;i<3;i++){const a=model.phase+i*TAU/3;line(ctx,x+Math.cos(a)*5,106+Math.sin(a)*5,x+Math.cos(a)*13,106+Math.sin(a)*13,c.muted,3);}
   ctx.fillStyle=c.lip;ctx.beginPath();ctx.arc(x,106,4,0,TAU);ctx.fill();
  }
  text(ctx,model.track.status==='playing'?'▶':model.track.status==='paused'?'Ⅱ':'■',1270,169,11,model.track.status==='playing'?c.green:c.amber,'right');
  const track=model.track,label=[track.artist,track.title].filter(Boolean).join(' — ')||({playing:'PLAYING · METADATA N/A',paused:'PAUSED',stopped:'STOPPED',unavailable:'TRACK DATA UNAVAILABLE'}[track.status]);
  const nextKey=key+'|'+label;
  if(captionKey!==nextKey){
   captionKey=nextKey;ctx.font=`400 17px ${FONT}`;captionWidth=ctx.measureText(label).width;captionShort=fit(ctx,label,258,17);
   caption=surface(ctx,Math.ceil(Math.min(8192,captionWidth*scale+2)),Math.ceil(22*scale));
   if(caption){const p=caption.getContext('2d');p.scale(scale,scale);text(p,label,0,18,17,c.green);}
  }
  ctx.save();ctx.beginPath();ctx.rect(960,36,258,19);ctx.clip();
  const overflow=Math.max(0,captionWidth-258),duration=overflow/25,cycle=duration+4,phase=model.trackTime%cycle,offset=reduced?0:Math.min(overflow,Math.max(0,phase-2)*25);
  if(reduced)text(ctx,captionShort,960,52,17,c.green);else if(caption)ctx.drawImage(caption,960-offset,36,caption.width/scale,caption.height/scale);
  ctx.restore();
  ctx.save();ctx.beginPath();ctx.rect(1073,93,82,26);ctx.clip();ctx.strokeStyle=c.green;ctx.lineWidth=1.5;ctx.beginPath();
  const bass=reduced?0:(model.smooth[0]+model.smooth[1]+model.smooth[2])/3,high=reduced?0:(model.smooth[12]+model.smooth[18])/2;
  for(let i=0;i<=40;i++){const x=1074+i*2,y=106+Math.sin(i*.32-time*3)*bass*8+Math.sin(i*.9+time*2)*high*3;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.stroke();ctx.restore();
  for(let i=0;i<12;i++)for(let j=0;j<5;j++){const level=(model.smooth[i*2]+model.smooth[i*2+1])/2;ctx.fillStyle=!reduced&&level*5>j?c.green:'#182a21';ctx.fillRect(960+i*25.6,190-j*3.5,21,2.5);}
  if(!reduced){
   const angle=time*.72;ctx.save();ctx.beginPath();ctx.arc(1400,103,73,0,TAU);ctx.clip();
   ctx.fillStyle=c.green;ctx.globalAlpha=.07;ctx.beginPath();ctx.moveTo(1400,103);ctx.arc(1400,103,73,angle-.35,angle);ctx.closePath();ctx.fill();ctx.globalAlpha=.4;line(ctx,1400,103,1400+Math.cos(angle)*73,103+Math.sin(angle)*73,c.green);ctx.globalAlpha=1;ctx.restore();
   // Audience positions stay anonymous; illumination is only a sweep effect.
   ctx.save();ctx.beginPath();ctx.arc(1400,103,73,0,TAU);ctx.clip();ctx.fillStyle=c.green;
   if(s.stream?.radar?.status==='ok')for(let i=0;i<4;i++)for(const[x,y,a]of model.audienceBins[((Math.floor((angle%TAU)/TAU*120)-i)%120+120)%120]||[]){const delta=((angle-a)%TAU+TAU)%TAU;if(delta<.12){ctx.globalAlpha=.8*(1-delta/.12);ctx.fillRect(x-1,y-1,3,3);}}ctx.restore();
   // Restore the reading window over sweep/dots without hiding the contact rail.
   ctx.fillStyle=c.glass;ctx.fillRect(1338,82,124,42);text(ctx,'TRAVEL',1400,94,9,c.muted,'center');text(ctx,travelTime(s.stream,s.stream?.now_ms),1400,117,19,c.amber,'center',true);
  }
  for(const[x,roles]of[[1527,1],[1595,2],[1667,4],[1745,8]])contactMark(ctx,x,180,roles);
  ctx.restore();
 };
 return frame;
}
