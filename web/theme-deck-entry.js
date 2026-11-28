import { createRadarMotion } from './artwork/magi-radar-motion.js';
import { magiInstrument, magiPower, magiCompute, magiMemory, magiAudio, magiTactical } from './artwork/magi-instruments.js';

const el=id=>document.getElementById(id), stage=el('stage'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
function resize(){stage.style.setProperty('--scale',Math.min(innerWidth/1920,innerHeight/1080))}
resize();addEventListener('resize',resize);
const titles={A:['Power & thermals','Hybrid compute','Memory & link','Magnetic audio','Tactical radar / comms'],B:['Battery shunt','Neural breakers','Cartridge uplink','Field recorder','Survey grid / dispatch'],C:['Life support','Synchro logic','Optical bus','MiniDisc optical','Polar reticle / kernel']};
const tags={A:['DC BUS','RTX-3060','15G-POOL','SIDE A','CH-01'],B:['DC/04','AUX BUS','PCMCIA','MC-60','GRID 6'],C:['CAP-20','PHASE','BANK 03','MD-74','X11']};
const colors={A:['#0a0d0c','#00ff9c','#6acada','#ffb000','#284237','#daeee4'],B:['#9fb09e','#141812','#344631','#ff5500','#819780','#182319']};
let overrides=Array(5).fill(''),diagnostic=false,hotTest=false,idleTest=false,hijackUntil=0,hijackType='',hijackUser='',idleSince=null,idleMix=0;
const transport=new URLSearchParams(location.search).get('deck')==='tape'?'tape':'disc';
const start=performance.now(),locks=new Set(),ring=[],ghost=Array(5).fill(0);
const state={batteryPct:84,powerWatts:-24.5,vramTemp:68,activeGpu:'NVIDIA',amdLoad:18,nvidiaLoad:64,cpuLoad:44,threads:Array(16).fill(40),ramUsed:8.6,storagePct:63,netPing:24,audio:{playing:true,artist:'Seatbelts',title:'Tank!',spectrum:Array(16).fill(.5)},viewers:Array.from({length:10},(_,i)=>({id:'V'+i,tier:['MOD','SUB','FOLLOW','VIEWER'][i%4],angle:(i*137)%360,distance:.24+(i%6)*.12})),events:[]};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), bounded=(v,n)=>String(v??'').slice(0,n),types=['SUB','RAID','FOLLOW','CHEER'];
function eventData(e){if(!e||!types.includes(e.type))return null;const date=new Date(e.timestamp??Date.now());return {type:e.type,user:bounded(e.user,48),detail:bounded(e.detail,96),timestamp:Number.isFinite(+date)?+date:Date.now()}}
function push(e,alert=true){const row=eventData(e);if(!row)return false;state.events=[...state.events.slice(-2),row];if(alert&&['RAID','SUB'].includes(row.type)){hijackType=row.type;hijackUser=row.user;hijackUntil=performance.now()+3500}return true}
window.pushTwitchEvent=e=>push(e);
for(const [type,user,detail] of [['FOLLOW','starling','signal acquired'],['SUB','jetblack','month 04'],['RAID','redtail','18 aboard']])push({type,user,detail},false);
const bounds={batteryPct:[0,100],powerWatts:[-999,999],vramTemp:[0,150],amdLoad:[0,100],nvidiaLoad:[0,100],cpuLoad:[0,100],ramUsed:[0,15],storagePct:[0,100],netPing:[0,9999]};
function vector(a,n,max){return Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)?a.map(x=>clamp(x,0,max)):null}
window.updateTelemetry=function(data){
 if(!data||typeof data!=='object')return false;
 for(const [k,range] of Object.entries(bounds))if(Number.isFinite(data[k])){state[k]=clamp(data[k],...range);locks.add(k)}
 if(['AMD','NVIDIA'].includes(data.activeGpu)){state.activeGpu=data.activeGpu;locks.add('activeGpu')}
 const threads=vector(data.threads,16,100);if(threads){state.threads=threads;locks.add('threads')}
 if(data.audio){for(const k of ['artist','title'])if(typeof data.audio[k]==='string')state.audio[k]=bounded(data.audio[k],128);
 if(typeof data.audio.playing==='boolean')state.audio.playing=data.audio.playing;
 const stereo=vector(data.audio.stereo,2,1);if(stereo)state.audio.stereo=stereo;
 const spectrum=vector(data.audio.spectrum,16,1);if(spectrum){state.audio.spectrum=spectrum;locks.add('spectrum')}}
 if(Array.isArray(data.viewers)){state.viewers=data.viewers.slice(0,96).filter(v=>v&&Number.isFinite(v.angle)&&Number.isFinite(v.distance)).map(v=>({id:bounded(v.id,48),tier:['MOD','SUB','FOLLOW'].includes(v.tier)?v.tier:'VIEWER',angle:v.angle%360,distance:clamp(v.distance,0,1)}));locks.add('viewers')}
 if(Array.isArray(data.events)){state.events=data.events.slice(-3).map(eventData).filter(Boolean);locks.add('events')}
 return true;
};
let phase=0,seq=0;
function simulate(t){
 const wave=x=>.5+.5*Math.sin(x);
 const set=(k,v)=>{if(!locks.has(k))state[k]=v};
 set('powerWatts',-20-9*wave(t*.17));set('batteryPct',84-Math.floor(t/180)%12);set('vramTemp',62+14*wave(t*.12));set('amdLoad',9+19*wave(t*.48));set('nvidiaLoad',40+48*wave(t*.26));set('cpuLoad',20+32*wave(t*.62)+14*wave(t*2));set('threads',Array.from({length:16},(_,i)=>12+78*wave(i*2+t*(.4+i*.05))));set('ramUsed',8+1.8*wave(t*.13));set('netPing',Math.round(14+21*wave(t*.3)));set('storagePct',63+.4*wave(t*.08));
 if(!locks.has('spectrum')&&!reduced.matches)state.audio.spectrum=Array.from({length:16},(_,i)=>.06+.9*wave(i*.7+t*2.3)*(.35+.65*wave(i*.2-t*4)));
 ring.push(state.cpuLoad);if(ring.length>70)ring.shift();
 if(Math.floor(t/23)>seq){seq=Math.floor(t/23);if(!locks.has('events'))push({type:'FOLLOW',user:['bluecrow','moonpilot','cassini'][seq%3],detail:'joined channel'})}
}
const modules=titles.A.map((name,i)=>{
 const box=document.createElement('article');box.className='module';box.innerHTML='<header><span></span><small></small></header><canvas></canvas>';el('strip').append(box);el('module').add(new Option(name,i));const canvas=box.querySelector('canvas');return{box,canvas,p:canvas.getContext('2d'),skin:'A'};
});
function skins(){modules.forEach((m,i)=>{m.skin=overrides[i]||stage.dataset.theme;m.box.dataset.skin=m.skin;m.box.querySelector('span').textContent=titles[m.skin][i];m.box.querySelector('small').textContent=tags[m.skin][i];m.canvas.setAttribute('aria-label',titles[m.skin][i])});el('variant').value=overrides[+el('module').value]}
el('theme').onchange=e=>{stage.dataset.theme=e.target.value;skins()};el('module').onchange=skins;el('variant').onchange=e=>{overrides[+el('module').value]=e.target.value;skins()};skins();
function pressed(id,value){el(id).setAttribute('aria-pressed',String(value))}
function diagnostics(){diagnostic=!diagnostic;stage.classList.toggle('diag',diagnostic);pressed('diag',diagnostic)}
function toggleDeck(){const hide=!el('tools').hidden;el('tools').hidden=hide;el('restore').hidden=!hide;(hide?el('restore'):el('hide')).focus({preventScroll:true});if(hide)el('restore').blur()}
el('hide').onclick=el('restore').onclick=toggleDeck;el('diag').onclick=diagnostics;el('thermal').onclick=()=>pressed('thermal',hotTest=!hotTest);el('idle').onclick=()=>pressed('idle',idleTest=!idleTest);['thermal','idle','diag'].forEach(id=>pressed(id,false));
let raid=false;el('hijack').onclick=()=>push({type:(raid=!raid)?'RAID':'SUB',user:'DEV CONTROL',detail:'test transmission'});
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;if(e.key.toLowerCase()==='h')toggleDeck();if(e.key.toLowerCase()==='d')diagnostics()});
if(new URLSearchParams(location.search).has('clean'))toggleDeck();
// Draw in logical pixels. The CSS transition can grow an individual instrument.
function instrument(m){
 const {canvas,p,skin}=m,w=canvas.width,h=canvas.height,[bg,ink,secondary,accent,grid,white]=colors[skin];
 function rect(x,y,w,h,color){p.fillStyle=color;p.fillRect(x,y,w,h)}
 function path(points,color,width=1,fill=false){if(!points.length)return;p.beginPath();p.moveTo(...points[0]);for(const pt of points.slice(1))p.lineTo(...pt);if(fill){p.closePath();p.fillStyle=color;p.fill()}else{p.strokeStyle=color;p.lineWidth=width;p.stroke()}}
 function circle(x,y,r,color,fill=false){p.beginPath();p.arc(x,y,r,0,Math.PI*2);if(fill){p.fillStyle=color;p.fill()}else{p.strokeStyle=color;p.lineWidth=1;p.stroke()}}
 function label(str,x,y,size=14,color=white,bold=false,align='left'){p.font=(bold?'bold ':'')+size+'px monospace';p.textAlign=align;p.fillStyle=color;p.fillText(str,x,y)}
 function bar(x,y,width,height,ratio,count=16,color=ink){const step=width/count;for(let i=0;i<count;i++)rect(x+i*step,y,step-2,height,i<count*ratio?color:grid)}
 function hex(x,y,r,color,fill){const pts=Array.from({length:7},(_,i)=>[x+Math.cos(i*Math.PI/3)*r,y+Math.sin(i*Math.PI/3)*r]);path(pts,color,1,fill)}
 function trace(fn,x,y,width,height,color=ink,count=48){path(Array.from({length:count},(_,i)=>[x+i*width/(count-1),y+height*fn(i/(count-1),i)]),color,2)}
 function clip(x,y,w,h,draw){p.save();p.beginPath();p.rect(x,y,w,h);p.clip();draw();p.restore()}
 rect(0,0,w,h,bg);
 return{p,w,h,skin,bg,ink,secondary,accent,grid,white,rect,path,circle,label,bar,hex,trace,clip};
}
function seven(d,value,x,y){
 const segments=[[3,0,14,3],[17,3,3,13],[17,20,3,13],[3,33,14,3],[0,20,3,13],[0,3,3,13],[3,16,14,3]],codes=[63,6,91,79,102,109,125,7,127,111];
 for(const ch of String(value)){segments.forEach(([dx,dy,w,h],i)=>d.rect(x+dx,y+dy,w,h,codes[Number(ch)]&(1<<i)?d.ink:d.grid));x+=24}return x;
}
function power(d,t,temp,hot){
 const {w,h,skin,ink,white,accent,secondary,grid,rect,path,label,bar,hex}=d,pct=Math.round(state.batteryPct),watts=state.powerWatts,charging=watts>=0,flow=(charging?'+':'')+watts.toFixed(1)+' W';
 label('BATTERY',10,21,14,secondary,true);label(charging?'EXT-PWR':'BATT-DRAIN',w-10,21,15,ink,true,'right');
 if(skin==='A'){const end=seven(d,pct,12,33);label('%',end,65,22,ink);label(flow,w-10,64,28,accent,true,'right');
 for(let i=0;i<24;i++){let n=i-12,on=charging?n>=0&&n<watts/5:n<0&&n>=Math.floor(watts/5);rect(12+i*(w-24)/24,78,(w-24)/24-2,18,on?(charging?ink:accent):grid)}rect(w/2,74,1,27,white);label('−60 W',12,114,14);label('+60 W',w-12,114,14,white,false,'right')}
 if(skin==='B'){rect(12,33,100,40,ink);rect(15,36,94,34,d.bg);rect(112,44,6,17,ink);bar(19,40,90,26,pct/100,4);label(pct+'%',128,63,29,ink,true);label(flow,12,109,30,ink,true);rect(w-92,85,78,23,grid);rect(w-(charging?90:51),87,36,19,accent);label('AC / BATT',w-14,118,14,ink,false,'right')}
 const base=h-58;label(hot?'THERMAL_LIMIT':'VRAM TEMP',12,base,16,hot?'#ff294d':secondary,true);if(skin!=='B')label(Math.round(temp)+'°C',w-10,base,26,skin==='B'?ink:hot?'#ff294d':white,true,'right');
 const fraction=clamp((temp-40)/55,0,1);
 if(skin==='B'){const digits=temp.toFixed(1);for(let i=0;i<digits.length;i++){const x=12+i*31;rect(x,base+10,28,37,ink);const offset=i===digits.length-1?(temp*10%1)*26:0;d.clip(x,base+10,28,37,()=>{label(digits[i],x+6,base+38-offset,25,d.bg,true);if(offset)label((Number(digits[i])+1)%10,x+6,base+64-offset,25,d.bg,true)})}label('THERMAL SHUNT',w-10,base+35,14,ink,true,'right')}
 else{bar(12,base+12,w-24,17,fraction,24,hot?'#ff294d':ink);
 for(const [i,v] of [40,60,80,95].entries()){const x=13+(w-26)*(v-40)/55;rect(x,base+32,1,4,secondary);label(v+'°',x,base+50,14,secondary,false,i===3?'right':i===0?'left':'center')}}
 if(diagnostic&&h>290){label('COOLING RPM · SIM',12,150,16);const rpm=hot?4200:1800;label(rpm+'',w-12,151,23,ink,true,'right');bar(12,165,w-24,9,.5+.35*Math.sin(t*(hot?14:4)),24)}
}
function compute(d,t){
 const {w,h,skin,grid,ink,white,accent,rect,label,path,bar}=d;
 for(let i=0;i<2;i++){const x=10+i*w/2,width=w/2-18,load=i?state.nvidiaLoad:state.amdLoad,active=state.activeGpu===(i?'NVIDIA':'AMD');
 rect(x,10,width,60,grid);if(skin==='B'){rect(x+3,14,17,48,ink);rect(x+4,active?17:43,15,15,accent)}
 label(i?'RTX-3060':'AMD / AUX',x+(skin==='B'?24:6),29,16,white,true);label(Math.round(load)+'%',x+width-5,54,25,white,true,'right');label(active?'ONLINE':'AUX',x+(skin==='B'?24:6),52,13,white);bar(x,74,width,8,load/100,14)}
 label('CPU '+Math.round(state.cpuLoad)+'%',10,109,22,white,true);label('16 THREADS',w-10,106,15,d.secondary,false,'right');
 const y=121,bottom=h-12;
 if(skin==='A'){const sw=w*.60;for(let i=0;i<6;i++)rect(10+i*sw/6,y,1,bottom-y,grid);for(let j=0;j<4;j++)rect(10,y+j*(bottom-y)/4,sw,1,grid);
 path(ring.map((v,i)=>[10+sw-(ring.length-1-i)*sw/69,bottom-v/100*(bottom-y)]),ink,2);state.threads.forEach((v,i)=>{const x=sw+26+(i%4)*21,yy=y+Math.floor(i/4)*((bottom-y)/4);rect(x,yy,16,(bottom-y)/4-3,grid);d.p.globalAlpha=.15+v/100*.85;rect(x,yy,16,(bottom-y)/4-3,ink);d.p.globalAlpha=1})}
 else if(skin==='B'){const step=(w-20)/16;state.threads.forEach((v,i)=>{for(let j=0;j<10;j++)rect(10+i*step,bottom-(j+1)*(bottom-y)/10,step-4,(bottom-y)/10-2,j<v/10?ink:grid)})}

}
function memory(d,t){
 const {w,h,skin,white,ink,secondary,grid,accent,rect,label,bar,path}=d,ram=state.ramUsed/15,store=state.storagePct/100,ping=Math.round(state.netPing);
 if(skin==='A'){label('RAM POOL',10,22,15,secondary,true);label(state.ramUsed.toFixed(1)+' / 15.0 GB',10,53,29,white,true);rect(11,62,w-22,20,grid);rect(12,63,(w-24)*ram,18,ink);for(let i=0;i<4;i++){let x=12+(w-24)*i/3;rect(x,60,2,25,secondary);label(i*5+'G',x,100,13,white,false,i===3?'right':'left')}label('DSK-01',11,128,17);label(Math.round(store*100)+'%',w-10,128,23,white,true,'right');bar(12,136,w-24,8,store,28,accent)}
 else{for(let i=0;i<2;i++){const x=12+i*w/2,width=w/2-22,f=i?store:ram;label(i?'STORAGE':'RAM / 15G',x,24,17,white,true);
 if(skin==='B'){rect(x,36,width,74,ink);rect(x+4,40,width-8,62,d.bg);bar(x+9,50,width-18,28,f,7);rect(x+width-30,88,21,7,accent)}
 label(i?Math.round(f*100)+'%':state.ramUsed.toFixed(1)+' GB',x,138,25,white,true)}}
 rect(10,150,w-20,1,grid);label('PC',12,h-12,14,secondary,true);label('TWITCH',w-12,h-12,14,secondary,true,'right');
 label(String(ping).padStart(3,'0')+' ms',w/2,h-24,26,white,true,'center');
 for(let i=0;i<5;i++){const color=ping>=100?(skin==='B'?accent:'#ffb000'):i===Math.floor(t*5)%5?ink:grid;const x=w/2-48+i*22;if(skin==='A')d.circle(x+4,h-11,4,color,true);else rect(x,h-14,10,7,color)}
}
function reel(d,x,y,r,t){
 d.circle(x,y,r,d.grid,true);d.circle(x,y,r,d.secondary);d.circle(x,y,r*.74,d.bg,true);
 for(let i=0;i<8;i++){const a=t+i*Math.PI/4;d.path([[x+Math.cos(a)*r*.4,y+Math.sin(a)*r*.4],[x+Math.cos(a)*r*.68,y+Math.sin(a)*r*.68]],d.white,4)}d.circle(x,y,r*.22,d.ink,true);
}
function audioDeck(d,t,playing,now){
 const {w,h,skin,ink,secondary,white,accent,grid,bg,rect,label,bar,path,circle,p}=d,bands=state.audio.spectrum;
 const text=[state.audio.artist,state.audio.title].filter(Boolean).join(' — ')||'NO TRACK';
 label(skin==='B'?'VOICE MEMO':'CASSETTE TRANSPORT',12,22,15,secondary,true);
 label(playing?'▶ PLAY':'Ⅱ IDLE',w-12,22,15,ink,true,'right');
 p.font='bold 22px monospace';
 const overflow=Math.max(0,p.measureText(text).width-(w-24));
 d.clip(12,28,w-24,28,()=>{
  const offset=overflow&&!reduced.matches?clamp((phase*20%(overflow+80))-40,0,overflow):0;
  label(text,12-offset,51,22,white,true);
 });
 if(skin==='A'){const y=100;path([[16,65],[w-16,65],[w-16,126],[w-26,136],[26,136],[16,126],[16,65]],secondary,2);rect(20,68,w-40,61,'#18241f');path([[78,79],[w-80,79],[w-80,122],[78,122],[78,79]],'#9d774d',2);reel(d,78,y,29,phase);reel(d,w-80,y,29,phase);label('SIDE  A',w/2,107,20,secondary,true,'center');
 label(state.audio.stereo?'STEREO VU':'STEREO VU · SIM',12,156,14,secondary);
 for(let ch=0;ch<2;ch++){const level=state.audio.stereo?.[ch]??bands.reduce((sum,v,i)=>sum+(i%2===ch?v:0),0)/8;label(ch?'R':'L',12,177+ch*21,16);bar(35,164+ch*21,w-48,14,playing?level:0,22,ch?secondary:ink)}}
 else if(skin==='B'){rect(13,65,110,131,grid);rect(18,70,100,121,bg);reel(d,68,98,24,phase);reel(d,68,159,24,phase);path([[42,98],[42,159],[94,159],[94,98]],secondary);label('5 BAND EQ',140,87,19,ink,true);for(let i=0;i<5;i++)for(let j=0;j<8;j++){const on=playing&&bands[i*3]*8>j;rect(141+i*43,180-j*10,32,8,on?ink:ghost[i]*8>j?secondary:grid)}}
 if(idleMix>0){p.save();p.globalAlpha=idleMix;const top=59;rect(0,top,w,h-top,bg);for(let i=-4;i<=4;i++)path([[w/2+i*13,119],[w/2+i*66,h]],grid);for(let i=0;i<5;i++){let y=121+((i+t*.25)%5)**2*4;rect(0,y,w,1,grid)}label('LOW POWER  /  UPTIME',12,89,16,secondary,true);label(new Date(Math.floor((now-start)/1000)*1000).toISOString().slice(11,19),12,128,32,white,true);label(new Date().toLocaleTimeString('en-GB'),w-12,h-12,21,ink,true,'right');p.restore()}
 if(now<hijackUntil){rect(0,0,w,h,bg);for(let i=0;i<8;i++){const y=12+i*26;rect((i*37+Math.floor(t*12)*17)%w,y,32+i*3,2,grid)}rect(10,31,w-20,4,accent);label('INCOMING TRANSMISSION',14,79,23,white,true);label('// '+hijackType,14,136,42,ink,true);label(hijackUser,15,173,19,secondary)}
}
function fitLine(text,width,size){const chars=Array.from(text),limit=Math.max(1,Math.floor(width/(size*.61)));return chars.length<=limit?text:chars.slice(0,limit-1).join('')+'…'}
function tactical(d,t,now){
 const {w,h,skin,ink,secondary,grid,white,path,circle,rect,label,clip}=d;
 const cx=100,cy=h/2,r=83,square=skin==='B';
 if(square){clip(cx-r,cy-r,r*2,r*2,()=>{for(let n=0;n<5;n++)d.trace(f=>.12*Math.sin(f*7+n*.45)+.08*Math.sin(f*12),cx-r,cy-r+24+n*30,r*2,55,grid,26)});for(let i=0;i<=6;i++){const q=i*r/3;rect(cx-r+q,cy-r,1,r*2,grid);rect(cx-r,cy-r+q,r*2,1,grid);if(i<6){label('ABCDEF'[i],cx-r+8+q,cy-r-3,12,ink);label(i+1,cx-r-12,cy-r+18+q,12,ink)}}}
 else{for(let i=1;i<=4;i++)circle(cx,cy,r*i/4,grid);for(let i=0;i<36;i++){let a=i*Math.PI/18;path([[cx+Math.cos(a)*(r-4),cy+Math.sin(a)*(r-4)],[cx+Math.cos(a)*r,cy+Math.sin(a)*r]],secondary)}rect(cx-r,cy,2*r,1,grid);rect(cx,cy-r,1,2*r,grid);const a=t*.8;path([[cx,cy],[cx+Math.cos(a)*r,cy+Math.sin(a)*r]],ink,2)}
 for(const [i,v] of state.viewers.entries()){let a=v.angle*Math.PI/180+(locks.has('viewers')?0:.07*Math.sin(t*.35+i)),x=cx+Math.cos(a)*v.distance*r,y=cy+Math.sin(a)*v.distance*r;
 if(v.tier==='MOD')path([[x,y-5],[x+5,y],[x,y+5],[x-5,y],[x,y-5]],secondary,2);
 else if(v.tier==='SUB'){circle(x,y,3,ink,true);label('[ ]',x,y+4,13,ink,true,'center')}
 else circle(x,y,v.tier==='FOLLOW'?3+Math.sin(t*3+i):2,ink,true);
 }
 const x=198,width=w-x-8,recent=now-rxTime<1200;
 if(square){rect(x,7,width,h-19,'#e2dfc6');for(let i=0;i<width;i+=12)path([[x+i,h-12],[x+i+6,h-6],[x+i+12,h-12]],'#e2dfc6',1,true)}
 const tx=x+8,front=square?'#202621':white;label(square?'FIELD DISPATCH':'COMMS // CH-01',tx,31,17,front,true);circle(w-21,25,5,recent&&(reduced.matches||Math.sin(t*18)>0)?'#ff294d':grid,true);
 clip(tx,38,width-16,h-47,()=>{const slide=square&&!reduced.matches?Math.max(0,1-(now-rxTime)/350)*33:0;
 state.events.forEach((row,i)=>{const y=57+i*47+slide;label(row.type+'  '+new Date(row.timestamp).toLocaleTimeString('en-GB'),tx,y,15,square?front:secondary,true);label(fitLine(row.user+(row.detail?' · '+row.detail:''),width-18,18),tx,y+21,18,front,true)})});
}
function paintMagi(m, index, motion, playing, now, temp, hot) {
 const {width,height}=m.canvas;
 if(m.magi?.w!==width||m.magi?.h!==height)m.magi=magiInstrument(m.p,width,height);
 const d=m.magi;
 d.background();
 switch(index) {
  case 0:
   magiPower(d,{batteryPct:state.batteryPct,powerWatts:state.powerWatts,
    powerState:state.powerWatts>=0?'EXT-PWR':'BATT-DRAIN'});
   break;
  case 1:
   magiCompute(d,{cpuLoad:state.cpuLoad,threads:state.threads,gpuTemp:temp,
    cpuTemp:46+state.cpuLoad*.44,hot,gpus:[
    {name:'AMD',load:state.amdLoad},
    {name:'RTX-3060',load:state.nvidiaLoad},
   ]},motion);
   break;
  case 2:
   magiMemory(d,{ramUsed:state.ramUsed,ramTotal:15,storagePct:state.storagePct,netPing:state.netPing},motion);
   break;
  case 3:
   magiAudio(d,{...state.audio,transport,playing,phase,trackTime:phase/2.2,idleMix,reduced:reduced.matches,
    uptime:new Date(Math.floor((now-start)/1000)*1000).toISOString().slice(11,19),
    clock:new Date().toLocaleTimeString('en-GB'),
    flash:now<hijackUntil?{type:hijackType,user:hijackUser}:null},motion);
   break;
  case 4: {
   if(!m.radar) {
    m.radar=createRadarMotion();
    m.radarStart=Date.now();
   }
   const wall=Date.now(), centered=state.viewers.slice(0,24).map((v,i)=>{
    const angle=v.angle*Math.PI/180;
    const distance=clamp(v.distance,.2,.8);
    return {key:v.id||i,tier:v.tier,x:Math.cos(angle)*distance,y:Math.sin(angle)*distance,
     acquiredAt:m.radarStart,lastSeen:wall};
   });
   m.radar.update(centered,motion,wall,reduced.matches);
   magiTactical(d,{
    reduced:reduced.matches,now:wall,contacts:m.radar.sample(motion,wall,reduced.matches),
    stats:{subs:[1,2,9],follows:[0,4,312],bits:[500,1500,2450],viewers:[12,18,23]},
    events:state.events.map(row=>({...row,time:new Date(row.timestamp).toLocaleTimeString('en-GB')})),
   },motion);
   break;
  }
 }
}
let rxTime=-Infinity,lastEvent=null,lastPaint=0,lastSample=-Infinity,job=0,obsVisible=true,obsActive=true;
function frame(now){
 job=0;if(document.hidden||!obsVisible||!obsActive)return;
 const dt=Math.min(.12,(now-lastPaint)/1000);lastPaint=now;const t=(now-start)/1000;
 if(now-lastSample>=220){simulate(t);lastSample=now}
 const playing=state.audio.playing&&!idleTest;if(playing)idleSince=null;else idleSince??=now;
 const sleep=idleTest||(idleSince!==null&&now-idleSince>=10000);
 idleMix=reduced.matches?Number(sleep):clamp(idleMix+(sleep?1:-1)*dt*3,0,1);
 const motion=reduced.matches?0:t;if(playing&&!reduced.matches)phase+=dt*2.2;
 for(let i=0;i<5;i++)ghost[i]=Math.max(playing?state.audio.spectrum[i*3]:0,ghost[i]-dt*.65);
 if(lastEvent!==state.events.at(-1)){lastEvent=state.events.at(-1);rxTime=now}
 const temp=hotTest?88:state.vramTemp,hot=temp>=85||state.nvidiaLoad>=95;
 modules[0].box.classList.toggle('hot',hot&&modules[0].skin!=='C');
 modules[1].box.classList.toggle('hot',hot&&modules[1].skin==='C');
 modules.forEach((m,i)=>{const width=m.canvas.clientWidth,height=m.canvas.clientHeight;if(m.canvas.width!==width||m.canvas.height!==height){m.canvas.width=width;m.canvas.height=height}
 if(m.skin==='C'){paintMagi(m,i,motion,playing,now,temp,hot);return}
 const d=instrument(m);switch(i){case 0:power(d,motion,temp,hot);break;case 1:compute(d,motion);break;case 2:memory(d,motion);break;case 3:audioDeck(d,motion,playing,now);break;case 4:tactical(d,motion,now)}});
 job=setTimeout(()=>{job=0;schedule()},reduced.matches?230:40);
}
let raf=0;function schedule(){if(!raf&&!job&&!document.hidden&&obsVisible&&obsActive)raf=requestAnimationFrame(now=>{raf=0;frame(now)})}
function visibility(){clearTimeout(job);cancelAnimationFrame(raf);raf=job=0;schedule()}
document.addEventListener('visibilitychange',visibility);addEventListener('obsSourceVisibleChanged',e=>{obsVisible=e.detail?.visible!==false;visibility()});addEventListener('obsSourceActiveChanged',e=>{obsActive=e.detail?.active!==false;visibility()});reduced.addEventListener('change',visibility);schedule();
