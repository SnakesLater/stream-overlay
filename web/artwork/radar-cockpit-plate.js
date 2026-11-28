const TAU=Math.PI*2;

// Cel-shaded console hardware, baked once at the renderer's density/theme.
// All hatching, glass texture and dial graduations are stationary artwork.
export function paintCockpitPlate(p,c){
 const path=fn=>{p.beginPath();fn(p);};
 const fill=(fn,color,alpha=1)=>{path(fn);p.fillStyle=color;p.globalAlpha=alpha;p.fill();p.globalAlpha=1;};
 const stroke=(fn,color=c.signal,alpha=.5,width=1)=>{path(fn);p.strokeStyle=color;p.globalAlpha=alpha;p.lineWidth=width;p.stroke();p.globalAlpha=1;};
 const rect=(x,y,w,h,color,alpha=1)=>{p.fillStyle=color;p.globalAlpha=alpha;p.fillRect(x,y,w,h);p.globalAlpha=1;};
 const text=(value,x,y,size=10,color=c.paper,align='left',bold=false)=>{p.fillStyle=color;p.font=`${bold?700:400} ${size}px monospace`;p.textAlign=align;p.fillText(value,x,y);};
 const screw=(x,y)=>{
  fill(q=>q.arc(x,y,2.5,0,TAU),c.ink);
  stroke(q=>q.arc(x,y,2.5,0,TAU),c.paper,.4);
  stroke(q=>{q.moveTo(x-1,y+1);q.lineTo(x+1,y-1);},c.paper,.6);
 };
 const hatch=(x,y,n=5)=>{for(let i=0;i<n;i++)stroke(q=>{q.moveTo(x+i*5,y+5);q.lineTo(x+i*5+3,y);},c.accent,.5);};
 const well=(x,y,w,h,r=3)=>{
  fill(q=>q.roundRect(x,y,w,h,r),c.ink);
  stroke(q=>q.roundRect(x,y,w,h,r),c.signal,.25);
  stroke(q=>{q.moveTo(x+2,y+h);q.lineTo(x+w-2,y+h);},c.paper,.16);
 };
 p.fillStyle=c.ink;p.fillRect(0,0,1854,206);
 // Continuous cast shell retains the original sweeping cockpit silhouette.
 for(const side of[-1,1]){
  const top=q=>{q.moveTo(927+side*105,18);q.bezierCurveTo(927+side*340,-12,927+side*610,65,927+side*908,29);};
  fill(q=>{top(q);q.lineTo(927+side*908,side<0?189:198);q.bezierCurveTo(927+side*620,side<0?149:197,927+side*350,side<0?219:204,927+side*104,side<0?188:196);q.closePath();},c.paper,.045);
  stroke(top,c.paper,.7);
  stroke(q=>{q.moveTo(927+side*104,side<0?188:196);q.bezierCurveTo(927+side*350,side<0?219:204,927+side*620,side<0?149:197,927+side*908,side<0?189:198);},c.paper,.65);
  stroke(q=>{q.moveTo(927+side*110,41);q.bezierCurveTo(927+side*380,5,927+side*630,90,927+side*912,49);},c.signal,.22);
  for(const x of[340,641])screw(927+side*x,side<0?22:23);
 }
 stroke(q=>{q.moveTo(6,31);q.lineTo(6,8);q.lineTo(20,8);q.moveTo(1834,8);q.lineTo(1848,8);q.lineTo(1848,197);q.lineTo(1834,197);q.moveTo(20,197);q.lineTo(6,197);q.lineTo(6,177);},c.paper,.7);
 rect(18,7,3,13,c.accent,.9);rect(23,7,1,13,c.accent,.5);
 text('Lagrang3',29,19,15,c.paper,'left',true);
 // Thick outer lips and inset seams give the elliptical bays physical weight.
 for(const[x,rx,index]of[[183,180,'01'],[492,140,'02'],[724,83,'03']]){
  const ellipse=q=>q.ellipse(x,108,rx,82,0,0,TAU);
  fill(ellipse,c.ink);fill(ellipse,c.paper,.045);
  stroke(ellipse,c.ink,1,5);stroke(ellipse,c.paper,.65,1.5);
  stroke(q=>q.ellipse(x,108,rx-5,77,0,0,TAU),c.signal,.22);
  stroke(q=>q.ellipse(x,108,rx-2,80,0,Math.PI*1.13,Math.PI*1.75),c.paper,.26,2);
  text(index,x-rx*.44,47,8,c.signal,'center');
  screw(x,181);
 }
 text('GPU',183,44,12,c.paper,'center');
 // Engraved analog scales sit outside the live, proportionate meter arcs.
 const dial=(x,y,r)=>{
  for(let i=0;i<=20;i++){
   const a=Math.PI+i/20*Math.PI,outer=r+7,inner=outer-(i%5===0?5:2);
   stroke(q=>{q.moveTo(x+Math.cos(a)*inner,y+Math.sin(a)*inner);q.lineTo(x+Math.cos(a)*outer,y+Math.sin(a)*outer);},i>=17?c.accent:c.paper,i%5===0?.65:.3);
  }
  stroke(q=>q.arc(x,y,r-8,Math.PI,TAU),c.signal,.12);
 };
 dial(70,84,34);dial(70,149,34);dial(438,108,44);dial(549,108,44);
 for(const y of[84,149]){stroke(q=>{q.moveTo(36,y+17);q.lineTo(101,y+17);},c.signal,.2);text('0',33,y+12,7,c.signal);text('100',102,y+12,7,c.signal);}
 text('CPU',438,131,10,c.paper,'center');text('TEMP',549,131,10,c.paper,'center');
 well(406,150,173,22,2);
 stroke(q=>{q.moveTo(233,57);q.lineTo(233,93);q.moveTo(233,122);q.lineTo(233,158);},c.signal,.2);
 text('PWR',724,56,10,c.paper,'center');
 well(680,57,88,31,3);rect(768,68,3,10,c.paper,.35);
 well(677,92,94,31,3);well(680,128,88,23,2);
 for(const side of[-1,1])for(let i=0;i<7;i++)stroke(q=>{const x=724+side*65;q.moveTo(x,86+i*6);q.lineTo(x+side*5,83+i*6);},c.paper,.18);
 // Right-hand cartridge housings retain their existing instrument footprints.
 const housing=(fn,label,x,y)=>{
  fill(fn,c.ink);fill(fn,c.paper,.07);stroke(fn,c.ink,1,4);stroke(fn,c.paper,.5);
  text(label,x,y,11);
 };
 housing(q=>q.roundRect(1047,31,237,70,[15,4,15,4]),'RAM',1062,47);
 well(1057,55,217,27,2);
 // A molded tape-window pull and slotted fasteners, rather than moving reels.
 stroke(q=>{q.moveTo(1082,96);q.lineTo(1088,86);q.lineTo(1202,86);q.lineTo(1208,96);q.closePath();},c.signal,.3);
 for(let i=0;i<13;i++)rect(1108+i*6,89,2,4,c.signal,.2);
 screw(1063,91);screw(1269,91);
 housing(q=>{q.moveTo(1304,31);q.lineTo(1602,31);q.lineTo(1613,42);q.lineTo(1613,100);q.lineTo(1295,100);q.lineTo(1295,40);q.closePath();},'MEM / STORAGE',1308,47);
 well(1305,56,298,19,2);hatch(1308,34,4);
 housing(q=>q.roundRect(1624,31,212,70,[4,17,4,17]),'NET',1638,47);
 stroke(q=>{q.moveTo(1746,72);q.lineTo(1822,72);},c.signal,.25);
 for(let i=0;i<=15;i++)rect(1746+i*5,65,i%5===0?2:1,i%5===0?5:3,c.paper,.3);
 // Recessed communications glass: fixed scanlines, quiet column rules and
 // a raised label rail. Dynamic rows/preview labeling remain in the renderer.
 housing(q=>{q.moveTo(1054,111);q.lineTo(1828,111);q.lineTo(1836,119);q.lineTo(1836,185);q.lineTo(1829,192);q.lineTo(1047,192);q.lineTo(1047,118);q.closePath();},'COMM',1062,124);
 rect(1057,127,770,1,c.paper,.17);text('RX LOG',1111,123,9,c.signal);
 well(1057,131,770,55,2);
 for(let y=134;y<186;y+=3)rect(1059,y,766,1,c.signal,.025);
 stroke(q=>{for(const x of[1104,1177]){q.moveTo(x,135);q.lineTo(x,182);}for(const y of[149,167]){q.moveTo(1060,y);q.lineTo(1824,y);}},c.signal,.13);
 rect(1048,134,3,38,c.accent,.65);hatch(1727,117,7);
 screw(1053,119);screw(1830,184);screw(1053,184);
 // The 200px scope remains the focal point; outer amber inserts are hardware,
 // while anonymous audience and role contacts keep their independent rails.
 fill(q=>q.arc(927,103,102,0,TAU),c.ink);
 fill(q=>q.arc(927,103,100,0,TAU),c.signal,.035);
 for(const[r,color,a,w]of[[100,c.paper,.85,1.5],[97,c.paper,.22,1],[91,c.signal,.7,1],[76,c.signal,.5,1],[51,c.signal,.25,1],[26,c.signal,.25,1]])stroke(q=>q.arc(927,103,r,0,TAU),color,a,w);
 for(const a of[Math.PI*.23,Math.PI*.77,Math.PI*1.23,Math.PI*1.77])stroke(q=>q.arc(927,103,100,a-.055,a+.055),c.accent,.95,3);
 for(const side of[-1,1]){
  stroke(q=>{const x=927+side*106;q.moveTo(x+side*5,80);q.lineTo(x,80);q.lineTo(x,126);q.lineTo(x+side*5,126);},c.paper,.6);
  for(const dy of[-76,76])screw(927+side*78,103+dy);
 }
 stroke(q=>{q.moveTo(818,103);q.lineTo(1036,103);q.moveTo(927,1);q.lineTo(927,205);},c.paper,.4);
 for(let i=0;i<48;i++){
  const a=i/48*TAU,r=i%4?88:85;
  stroke(q=>{q.moveTo(927+Math.cos(a)*r,103+Math.sin(a)*r);q.lineTo(927+Math.cos(a)*91,103+Math.sin(a)*91);},c.signal,i%4?.4:.7);
 }
 text('AUDIENCE',927,38,10,c.muted,'center');text('CHAT CONTACTS',927,178,10,c.muted,'center');
}
