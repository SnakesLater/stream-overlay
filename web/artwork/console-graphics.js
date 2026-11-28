export const CONSOLE_COLORS=Object.freeze({shell:'#1e2022',edge:'#50575a',lip:'#303638',shadow:'#101213',glass:'#0a0d0c',green:'#00ff9c',cyan:'#67e7ed',amber:'#ffb000',red:'#ff2a2a',muted:'#8e969a',white:'#d5dbd6',dim:'#193b30'});
export const CONSOLE_MODULES=Object.freeze([[0,270,'01 / POWER + THERMALS'],[278,390,'02 / HYBRID COMPUTE'],[676,255,'03 / MEMORY + LINK'],[939,350,'04 / MAGNETIC AUDIO'],[1297,557,'Lagrang3 / COMMS // CH-01']]);
export const FONT='"JetBrains Mono", "Courier New", monospace';
const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'});
export const graphemes=value=>Array.from(segmenter.segment(String(value??'')),s=>s.segment);
export const clean=(value,limit=384)=>graphemes(String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/gu,' ').trim()).slice(0,limit).join('');
export function text(p,value,x,y,size=11,color=CONSOLE_COLORS.muted,align='left',bold=false){
 p.font=`${bold?700:400} ${size}px ${FONT}`;p.textAlign=align;p.fillStyle=color;p.fillText(String(value),x,y);
}
export function fit(p,value,width,size=11){
 p.font=`400 ${size}px ${FONT}`;
 const chars=graphemes(value);if(p.measureText(value).width<=width)return value;
 let low=0,high=chars.length;
 while(low<high){const n=Math.ceil((low+high)/2);if(p.measureText(chars.slice(0,n).join('')+'…').width<=width)low=n;else high=n-1;}
 return chars.slice(0,low).join('')+'…';
}
export function line(p,x,y,ex,ey,color=CONSOLE_COLORS.edge,width=1){p.strokeStyle=color;p.lineWidth=width;p.beginPath();p.moveTo(x,y);p.lineTo(ex,ey);p.stroke();}
export function screw(p,x,y){
 p.fillStyle=CONSOLE_COLORS.shadow;p.beginPath();p.arc(x,y,3,0,Math.PI*2);p.fill();p.strokeStyle=CONSOLE_COLORS.edge;p.lineWidth=1;p.stroke();
 line(p,x-1.5,y+1,x+1.5,y-1,CONSOLE_COLORS.muted);
}
export function screen(p,x,y,w,h){
 p.fillStyle='#090b0b';p.fillRect(x-2,y-2,w+4,h+4);
 p.fillStyle=CONSOLE_COLORS.glass;p.fillRect(x,y,w,h);
 line(p,x-1,y-1,x+w+1,y-1,'#060707',2);line(p,x-1,y-1,x-1,y+h,'#060707',2);
 line(p,x,y+h+1,x+w+1,y+h+1,CONSOLE_COLORS.edge);line(p,x+w+1,y,x+w+1,y+h,CONSOLE_COLORS.edge);
}
export function segments(p,x,y,w,h,fraction,{count=20,color=CONSOLE_COLORS.green,dim=CONSOLE_COLORS.dim}={}){
 const pitch=w/count;
 for(let i=0;i<count;i++){p.fillStyle=Number.isFinite(fraction)&&fraction*count>i?color:dim;p.fillRect(x+i*pitch,y,Math.max(1,pitch-2),h);}
}
// Seven-segment phosphor digits have fixed advances, including leading spaces.
const DIGITS={0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg','-':'g'};
export function digits(p,value,x,y,height=30,color=CONSOLE_COLORS.green){
 const w=height*.53,pitch=w+5;
 p.lineWidth=Math.max(2,height*.085);p.lineCap='square';
 const shape={a:[3,0,w-3,0],b:[w,3,w,height/2-3],c:[w,height/2+3,w,height-3],d:[3,height,w-3,height],e:[0,height/2+3,0,height-3],f:[0,3,0,height/2-3],g:[3,height/2,w-3,height/2]};
 for(const[index,ch]of Array.from(String(value)).entries())for(const[name,v]of Object.entries(shape)){
  p.strokeStyle=(DIGITS[ch]||'').includes(name)?color:'#13261e';p.beginPath();p.moveTo(x+index*pitch+v[0],y+v[1]);p.lineTo(x+index*pitch+v[2],y+v[3]);p.stroke();
 }
 p.lineCap='butt';return String(value).length*pitch;
}
export function lamp(p,x,y,color,on=true){
 p.fillStyle='#090b0b';p.beginPath();p.arc(x,y,4.5,0,Math.PI*2);p.fill();
 p.fillStyle=on?color:'#303634';p.beginPath();p.arc(x,y,2.7,0,Math.PI*2);p.fill();
 if(on){p.globalAlpha=.2;p.beginPath();p.arc(x,y,5.5,0,Math.PI*2);p.fill();p.globalAlpha=1;}
}
