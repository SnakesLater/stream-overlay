import{telemetryModel}from'./telemetry-model.js';
import cockpit from'./radar-cockpit.js';
import cassette from'./cassette-console.js';
import magi from'./magi-console.js';
import{drawDashboardSidebar}from'./dashboard-sidebar.js';
export const meta={name:'gauge',aliases:['system-monitor'],cols:5,rows:1,palette:['#8cbfb8'],ground:'#020c17',halftone:true,telemetry:true,static:true};
const MODULES=[['GPU',0,470],['CPU',478,336],['PWR',822,334],['RAM',1164,304],['MEM / STORAGE',1476,378]];
const valid=r=>r?.status==='ok'&&Number.isFinite(r.value);
const fraction=value=>Math.max(0,Math.min(1,value));
const gib=value=>value/1073741824;
export default function(options={}){
  if(options.skin==='cockpit')return magi(options);
  if(options.skin==='cockpit-cassette')return cassette(options);
  if(options.skin==='cockpit-classic')return cockpit(options);
  const cyber=options.skin==='cyberdeck';
  const model=telemetryModel(options.seed||0);
  const frame=()=> '     ';
  frame.update=model.update;
  frame.paint=(ctx,width,height)=>{
    const{state,history,gpuHistory,points,angle}=model;
    const theme=state.theme||{},c={ink:theme.ink||'#020c17',paper:theme.teal||'#f6dcac',signal:theme.palette?.cyan||'#8cbfb8',accent:theme.amber||'#faa968',red:theme.palette?.red||'#f85525',muted:theme.white||'#8cbfb8'};
    const stale=state.status==='stale',warming=state.status==='warming',by=key=>state.readings?.find(r=>r?.key===key);
    const text=(value,x,y,size=14,color=c.paper,align='left',max)=>{
      ctx.fillStyle=color;ctx.font=`${size>=20?700:400} ${size}px monospace`;ctx.textAlign=align;
      if(max)ctx.fillText(String(value),x,y,max);else ctx.fillText(String(value),x,y);
    };
    const line=(x,y,endX,endY,color=c.signal,alpha=.45)=>{
      ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,endY);ctx.stroke();ctx.globalAlpha=1;
    };
    const path=(points,fill,stroke)=>{
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
      if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke();}
    };
    const segments=(x,y,w,h,amount,count=16)=>{
      const pitch=w/count;
      for(let i=0;i<count;i++){
        ctx.strokeStyle=c.signal;ctx.globalAlpha=.4;ctx.lineWidth=1;ctx.strokeRect(x+i*pitch,y,pitch-3,h);
        const fill=Number.isFinite(amount)?fraction(amount*count-i):0;
        if(fill&&!stale){ctx.globalAlpha=.85;ctx.fillStyle=c.signal;ctx.fillRect(x+i*pitch+2,y+2,(pitch-7)*fill,h-4);}
      }ctx.globalAlpha=1;
    };
    const value=r=>valid(r)?`${r.value.toFixed(0)}%`:r?.status==='asleep'?'ASLEEP':warming||r?.status==='warming'?'WAIT':'N/A';
    ctx.save();ctx.scale(width/1854,height/206);ctx.fillStyle=c.ink;ctx.fillRect(0,0,1854,206);
    ctx.save();ctx.scale(1592/1854,1);
    text(cyber?'AFTERHOURS CYBERDECK':'MOBILE SUIT DIAGNOSTICS',18,13,13,cyber?c.signal:c.accent);
    text(stale?'STALE · LAST RECEIVED':warming?'ACQUIRING TELEMETRY':'SYSTEM TELEMETRY',1836,13,12,c.muted,'right');
    for(const [label,x,w] of MODULES){
      if(cyber){
        ctx.strokeStyle=c.signal;ctx.lineWidth=1;ctx.strokeRect(x+2,20,w-4,183);
        ctx.fillStyle=c.signal;ctx.fillRect(x+15,31,8,8);text(label,x+34,44,22,c.signal);
        line(x+15,54,x+w-15,54,c.signal,.7);continue;
      }
      const cut=12;
      path([[x+cut,19],[x+w-cut,19],[x+w,31],[x+w,192],[x+w-cut,204],[x+cut,204],[x,192],[x,31]],null,c.signal);
      ctx.globalAlpha=.22;path([[x+cut+3,23],[x+w-cut-3,23],[x+w-4,33],[x+w-4,189],[x+w-cut-3,200],[x+cut+3,200],[x+4,189],[x+4,33]],null,c.signal);ctx.globalAlpha=1;
      const header=label.length>4?248:label==='GPU'?176:label==='RAM'?158:166;
      path([[x+12,25],[x+header,25],[x+header-15,48],[x+4,48],[x+4,34]],c.accent);
      text(label,x+18,43,22,c.ink);
      for(let i=0;i<3;i++)path([[x+header+6+i*10,26],[x+header+12+i*10,26],[x+header+1+i*10,44],[x+header-5+i*10,44]],c.accent);
      line(x+18,54,x+w-18,54,c.accent,.7);
    }
    // GPU: two live devices and optional real auxiliary sensors.
    const devices=by('gpu')?.devices||[];
    for(let i=0;i<2;i++){
      const gpu=devices.find(d=>d.key===(i?'gpu-nvidia':'gpu-amd')),y=80+i*76;
      const nvidiaName=gpu?.detail?.match(/(?:RTX|GTX)\s+\d+\w*/)?.[0]||'NVIDIA';
      const [family,model]=nvidiaName.split(/\s+/);
      text(i?family:'AMD',18,y,20,c.paper,'left',90);text(i?model||'dGPU':'iGPU',18,y+18,14,c.muted);
      text(value(gpu),112,y+1,gpu?.status==='asleep'?20:32,stale?c.muted:cyber?c.accent:c.paper,'left',101);
      text(stale?'STALE':Number.isFinite(gpu?.temperature_c)?`${gpu.temperature_c.toFixed(0)}°C`:'TEMP N/A',222,y,14,c.signal);
      text(gpu?.memory?`VRAM ${gib(gpu.memory.used).toFixed(1)}/${gib(gpu.memory.total).toFixed(1)} GiB`:'VRAM N/A',222,y+40,13,c.muted,'left',230);
      if(cyber){
        line(112,y+25,448,y+25,c.signal,.25);ctx.strokeStyle=c.signal;ctx.lineWidth=1.2;ctx.beginPath();let pen=false;
        gpuHistory[i].forEach((v,n)=>{if(!Number.isFinite(v)||stale){pen=false;return;}const px=112+(48-gpuHistory[i].length+n)/47*336,py=y+25-v/100*15;if(pen)ctx.lineTo(px,py);else ctx.moveTo(px,py);pen=true;});ctx.stroke();
      }else segments(112,y+12,336,14,valid(gpu)?gpu.value/100:null,18);
    }
    line(18,128,452,128);
    // CPU: load, package temperature and logical-core deltas.
    const cpu=by('cpu'),temp=by('temperature'),cx=564,cy=145,radius=58;
    if(!cyber)for(let i=0;i<12;i++){
      const a=Math.PI+i/12*Math.PI,b=a+Math.PI/12-.025;
      ctx.strokeStyle=c.signal;ctx.lineWidth=13;ctx.globalAlpha=valid(cpu)&&!stale&&cpu.value/100>i/12 ? .85 : .17;
      ctx.beginPath();ctx.arc(cx,cy,radius,a,b);ctx.stroke();
    }ctx.globalAlpha=1;
    if(cyber){
      const values=state.cpu_cores||[],rows=Math.max(1,Math.ceil(values.length/4));
      values.forEach((v,i)=>{ctx.globalAlpha=!stale&&Number.isFinite(v) ? .15+fraction(v/100)*.85 : .1;ctx.fillStyle=c.signal;ctx.fillRect(500+i%4*34,70+Math.floor(i/4)*70/rows,28,Math.max(4,70/rows-3));});ctx.globalAlpha=1;
      text(value(cpu),680,90,31,stale?c.muted:c.accent,'left',117);
    }else text(value(cpu),cx,136,31,stale?c.muted:c.paper,'center',120);
    line(657,68,657,149);
    text(valid(temp)?`${temp.value.toFixed(0)}°C`:warming?'WAIT':'N/A',680,cyber?128:116,cyber?24:31,stale?c.muted:c.paper,'left',117);
    text(stale?'STALE':'CPU TEMP',680,cyber?148:139,13,c.muted);
    line(496,158,796,158);
    text('THREADS',496,186,13,c.muted);
    const cores=state.cpu_cores||[],count=Math.max(cores.length,1),pitch=220/count;
    for(let i=0;i<count;i++){
      ctx.fillStyle=c.signal;ctx.globalAlpha=.15;ctx.fillRect(570+i*pitch,169,Math.max(1,pitch-3),20);
      if(Number.isFinite(cores[i])&&!stale){ctx.globalAlpha=.9;const h=fraction(cores[i]/100)*20;ctx.fillRect(570+i*pitch,189-h,Math.max(1,pitch-3),h);}
    }ctx.globalAlpha=1;
    // PWR: level, watts and charge direction.
    const battery=by('battery'),power=by('power'),charge=battery?.detail||power?.detail||'Unavailable';
    if(cyber){
      ctx.strokeStyle=c.signal;ctx.lineWidth=2;ctx.strokeRect(846,73,64,55);ctx.fillStyle=c.signal;ctx.fillRect(866,68,24,4);
      for(let i=0;i<5;i++){ctx.globalAlpha=valid(battery)&&!stale&&battery.value/100>i/5 ? .9 : .15;ctx.fillRect(852,117-i*9,52,6);}ctx.globalAlpha=1;
      text(value(battery),946,113,35,stale?c.muted:c.accent,'left',174);
    }else{
      ctx.strokeStyle=c.signal;ctx.lineWidth=2;ctx.strokeRect(842,71,169,54);ctx.fillStyle=c.signal;ctx.fillRect(1012,88,5,20);
      segments(849,78,156,40,valid(battery)?battery.value/100:null,8);
      text(value(battery),1036,113,35,stale?c.muted:c.paper,'left',103);
    }
    line(840,141,1138,141);
    text(valid(power)?`${power.value.toFixed(1)}W`:warming?'WAIT':'N/A',840,175,29,stale?c.muted:c.paper,'left',125);
    const charging=charge==='Charging',discharging=charge==='Discharging';
    if(charging||discharging)path(charging?[[984,159],[974,165],[984,171]]:[[974,159],[984,165],[974,171]],c.red);
    text(stale?'STALE':charge.toUpperCase(),998,172,14,c.accent,'left',142);
    text(charging?'BATTERY INPUT':discharging?'BATTERY OUTPUT':'BATTERY POWER',840,194,12,c.muted);
    // RAM: proportional allocation, not invented activity.
    const ram=by('ram'),memory=state.ram;
    text(memory?`${gib(memory.used).toFixed(1)}/${gib(memory.total).toFixed(1)} GiB`:ram?.detail||'N/A',1182,98,27,stale?c.muted:cyber?c.accent:c.paper,'left',268);
    line(1182,116,1450,116);text('ALLOC',1182,157,13,c.muted);
    for(let row=0;row<2;row++)segments(1244,135+row*22,204,17,valid(ram)?fraction(ram.value/100)*2-row:null,10);
    text(stale?'STALE':valid(ram)?`${ram.value.toFixed(0)}% USED`:warming?'WAIT':'N/A',1450,194,13,c.muted,'right');
    // MEM: filesystem capacity and bounded, measured I/O history.
    const storage=state.storage,capacity=storage?.capacity;
    text(capacity?`${gib(capacity.used).toFixed(0)}/${gib(capacity.total).toFixed(0)} GiB`:warming?'WAIT':'N/A',1494,90,27,stale?c.muted:cyber?c.accent:c.paper,'left',342);
    text(capacity?`HOME FS · ${gib(capacity.available).toFixed(0)} GiB AVAIL`:storage?.label||'HOME FS',1494,113,13,c.muted);
    segments(1494,125,342,14,capacity?capacity.used/capacity.total:null,1);
    text('DISK I/O',1494,168,13,c.muted);
    const max=Math.max(1048576,...history.filter(Number.isFinite));let pen=false;
    ctx.strokeStyle=c.signal;ctx.lineWidth=1.5;ctx.beginPath();
    history.forEach((v,i)=>{if(!Number.isFinite(v)||stale){pen=false;return;}const x=1590+(48-history.length+i)/47*242,y=174-v/max*24;if(pen)ctx.lineTo(x,y);else ctx.moveTo(x,y);pen=true;});ctx.stroke();
    const io=Number.isFinite(storage?.read_bps)&&Number.isFinite(storage?.write_bps);
    text(stale?'STALE':io?`R ${(storage.read_bps/1000000).toFixed(1)} · W ${(storage.write_bps/1000000).toFixed(1)} MB/s`:'I/O N/A',1836,194,13,c.muted,'right');
    ctx.restore();
    drawDashboardSidebar(ctx,state,{colors:c,cyber,points,angle});
    ctx.restore();
  };
  return frame;
}
