// Anonymous positions, never viewer identities or locations. Cache per visit.
export const MAX_RADAR_DOTS=65536;
export function viewerSnapshot(info={},stale=false){
  if(stale||info.status!=='ok')return{status:'unavailable',count:null};
  if(!info.live)return{status:'offline',count:null};
  const count=info.viewer_count;
  return Number.isSafeInteger(count)&&count>=0?{status:'ok',count}: {status:'unavailable',count:null};
}
export function radarPoints(count,seed=0){
  if(!Number.isSafeInteger(count)||count<0)return[];
  const points=[];
  for(let i=0;i<Math.min(count,MAX_RADAR_DOTS);i++){
    let hash=(Math.imul(i+1,2654435761)^(seed>>>0))>>>0;hash^=hash>>>16;hash=Math.imul(hash,2246822507)>>>0;
    const radius=Math.sqrt((hash>>>0)/4294967296)*.84,angle=i*2.399963229728653+(seed%997)/997*Math.PI*2;
    points.push([Math.cos(angle)*radius,Math.sin(angle)*radius]);
  }return points;
}
export function drawAllyRadar(ctx,{x,y,radius=35,snapshot,points=[],angle=0,signal='#8cbfb8',muted='#577477'}){
  ctx.save();ctx.translate(x,y);ctx.strokeStyle=muted;ctx.lineWidth=1;
  for(const r of[radius*.33,radius*.66,radius]){ctx.globalAlpha=.35;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();}
  ctx.globalAlpha=.25;ctx.beginPath();ctx.moveTo(-radius,0);ctx.lineTo(radius,0);ctx.moveTo(0,-radius);ctx.lineTo(0,radius);ctx.stroke();
  ctx.globalAlpha=.08;ctx.fillStyle=signal;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,radius,angle-.35,angle);ctx.closePath();ctx.fill();
  ctx.globalAlpha=.3;ctx.strokeStyle=signal;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);ctx.stroke();
  if(snapshot?.status==='ok'){
    ctx.globalAlpha=.75;ctx.fillStyle=signal;
    for(const [px,py]of points)ctx.fillRect(px*radius-.6,py*radius-.6,1.2,1.2);
  }
  ctx.globalAlpha=1;ctx.textAlign='center';ctx.fillStyle=muted;ctx.font='10px monospace';
  ctx.fillText(snapshot?.status==='ok'?'ALLIES':snapshot?.status==='offline'?'OFFLINE':'NO SIGNAL',0,radius+12);
  ctx.restore();
}
export function travelTime(stream={},now=Date.now()){
  if(stream.status!=='ok'||!stream.live)return'—';
  const start=Date.parse(stream.started_at);if(!Number.isFinite(start))return'—';
  const seconds=Math.max(0,Math.floor((now-start)/1000));
  return[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
