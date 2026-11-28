import{drawAllyRadar,travelTime}from'../ally-radar.js';
const finite=Number.isFinite;
export function drawDashboardSidebar(ctx,state,{colors:c,cyber,points,angle}){
 const x=1600,w=254,stale=state.status==='stale',net=state.network,stream=state.stream||{};
 const text=(s,px,py,size=13,color=c.paper,align='left',max)=>{ctx.fillStyle=color;ctx.font=`${size>=18?700:400} ${size}px monospace`;ctx.textAlign=align;if(max)ctx.fillText(s,px,py,max);else ctx.fillText(s,px,py);};
 const frame=(y,h,label)=>{
  ctx.strokeStyle=c.signal;ctx.lineWidth=1.2;ctx.beginPath();
  const cut=cyber?0:9;ctx.moveTo(x+cut,y);ctx.lineTo(x+w-cut,y);ctx.lineTo(x+w,y+cut);ctx.lineTo(x+w,y+h-cut);ctx.lineTo(x+w-cut,y+h);ctx.lineTo(x+cut,y+h);ctx.lineTo(x,y+h-cut);ctx.lineTo(x,y+cut);ctx.closePath();ctx.stroke();
  if(cyber){ctx.fillStyle=c.signal;ctx.fillRect(x+12,y+9,5,5);text(label,x+24,y+17,14,c.signal);}
  else{ctx.fillStyle=c.accent;ctx.fillRect(x+8,y+6,97,17);text(label,x+15,y+19,14,c.ink);}
 };
 frame(19,83,'NET');frame(111,93,'STREAM');
 const rate=value=>!stale&&finite(value)?(value*8/1e6).toFixed(value*8/1e6>=100?0:1):'—';
 text(`RX ${rate(net?.download_bps)}`,1614,62,14,c.paper,'left',109);
 text(`TX ${rate(net?.upload_bps)}`,1737,62,14,c.paper,'left',106);
 text('Mb/s',1838,78,10,c.muted,'right');
 const rtt=!stale&&net?.probe?.status==='ok'&&finite(net.probe.rtt_ms)?`${Math.round(net.probe.rtt_ms)} ms`:stale?'STALE':net?.probe?.status==='checking'?'CHECK':'N/A';
 text(rtt,1614,91,20,cyber?c.accent:c.paper,'left',121);text('TCP RTT',1838,94,11,c.muted,'right');
 text('TRAVEL',1614,153,12,c.muted);text(travelTime(stream,stream.now_ms),1614,177,18,cyber?c.accent:c.paper,'left',116);
 text(stream.status!=='ok'?'NO SIGNAL':stream.live?'LIVE':'OFFLINE',1614,197,11,c.muted);
 drawAllyRadar(ctx,{x:1796,y:153,radius:34,snapshot:stream.radar,points,angle,signal:c.signal,muted:c.muted});
}
