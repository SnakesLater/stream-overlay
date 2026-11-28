// Original colored pictures and cabinet variations, retaining the tuning
// vocabulary of ascii.rest's MIT tv-static piece. See LICENSE.
export const meta = {
  name: 'tv static', aliases: ['tv-wall'], category: 'effects',
  note: 'nine color CRTs with wooden, portable and studio cabinets',
  cols: 538, rows: 26, fps: 12, ground: '#071318',
  palette: ['#071318', '#bf986d', '#77563e', '#e6d2ac', '#8aa4b4', '#10162c',
    '#f3f0dc', '#eed052', '#65d3cf', '#69b879', '#d275bd', '#de6e64', '#6483ce',
    '#394c75', '#377c96', '#a7d2c4'],
};
const CW = 58, SW = 39, SH = 15, SX = 4, SY = 7;
const hash = (a,b,c) => {
  let h=Math.imul(a,0x27d4eb2d)^Math.imul(b,0x165667b1)^Math.imul(c,0x2545f491);
  h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);
  return ((h^(h>>>16))>>>0)/4294967296;
};
const smooth = (a,b,x) => {const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};

function cabinet(model) {
  const grid=Array.from({length:meta.rows},()=>Array(CW).fill(' ')), color=new Uint8Array(CW*meta.rows);
  const put=(x,y,text,ink=4)=>[...text].forEach((ch,i)=>{grid[y][x+i]=ch;color[y*CW+x+i]=ink;});
  const box=(x,y,w,h,ink,shape='╭╮╰╯─│')=>{
    put(x+1,y,shape[4].repeat(w-2),ink);put(x+1,y+h-1,shape[4].repeat(w-2),ink);
    for(let r=y+1;r<y+h-1;r++){put(x,r,shape[5],ink);put(x+w-1,r,shape[5],ink);}
    put(x,y,shape[0],ink);put(x+w-1,y,shape[1],ink);put(x,y+h-1,shape[2],ink);put(x+w-1,y+h-1,shape[3],ink);
  };
  const ink=model===0?1:model===1?3:4;
  box(model===2?0:1,model===2?4:5,model===2?58:56,model===2?21:19,ink,model===2?'┌┐└┘─│':undefined);
  box(3,6,41,17,ink);
  if(model===0) {
    for(let k=1;k<=4;k++){put(25-k,4-k,'╲',1);put(31+k,4-k,'╱',1);}
    put(25,4,'▄▄███▄▄',1);
    box(46,8,7,3,3);box(46,12,7,3,3);
    put(49,9,'╱',3);put(49,13,'╲',3);
    for(let y=17;y<=21;y++)put(46,y,'═══════',2);
    put(5,24,'╱',1);put(4,25,'╱',1);put(52,24,'╲',1);put(53,25,'╲',1);
  } else if(model===1) {
    put(17,2,'╭───────────╮',3);put(17,3,'│           │',3);put(17,4,'╧           ╧',3);
    box(46,8,7,5,4);put(48,10,'◉',6);put(46,14,'+  -  o',3);
    for(let y=17;y<=21;y++)put(46,y,'▪ ▪ ▪ ▪',4);
    put(6,24,'━━━━━━',3);put(47,24,'━━━━━━',3);
  } else {
    put(46,6,'CH 03',6);put(47,9,'[03]',8);
    put(46,12,'●  ●',11);put(46,14,'▪▪▪▪▪▪',4);
    for(let y=17;y<=21;y++)put(46,y,'│││││││',4);
    put(0,7,'●',3);put(57,7,'●',3);put(0,21,'●',3);put(57,21,'●',3);
  }
  return {grid,color};
}

function pictures() {
  const cards=Array.from({length:4},()=>({glyph:Array(SW*SH).fill('█'),color:new Uint8Array(SW*SH)}));
  for(let y=0;y<SH;y++)for(let x=0;x<SW;x++) {
    const k=y*SW+x,bar=Math.min(6,Math.floor(x*7/SW));
    cards[0].color[k]=y<10?[6,7,8,9,10,11,12][bar]:y<12?[12,0,10,0,8,0,6][bar]:x%8<4?6:5;
    const ridge=7+Math.round(2*Math.sin(x*0.22)+Math.cos(x*0.4));
    cards[1].color[k]=y<ridge?5:y<11?13:14;
    if((x-29)**2+(y-3)**2*4<13)cards[1].color[k]=7;
    if(y>=10&&x<15)cards[1].color[k]=9;
    if(x>=8&&x<=13&&y>=8&&y<=10)cards[1].color[k]=2;
    if((x===9||x===12)&&y===9)cards[1].color[k]=7;
    const planet=(x-20)**2/4+(y-8)**2;
    cards[2].color[k]=planet<22?(hash(x,y,8)>0.7?9:12):5;
    if(Math.abs(y-8-(x-20)*0.13)<0.6&&Math.abs(x-20)<16)cards[2].color[k]=3;
    cards[3].color[k]=5;
    if(y===1||y===13)cards[3].color[k]=x%3?8:10;
  }
  for(const [x,y] of [[3,2],[18,1],[35,4],[8,12],[32,12]]) {
    cards[2].glyph[y*SW+x]='+';cards[2].color[y*SW+x]=6;
  }
  const font={O:['111','101','101','101','111'],N:['101','111','111','111','101'],
    A:['010','101','111','101','101'],I:['111','010','010','010','111'],R:['110','101','110','101','101']};
  [...'ONAIR'].forEach((ch,i)=>font[ch].forEach((row,y)=>[...row].forEach((bit,x)=>{
    if(bit==='1')cards[3].color[(5+y)*SW+10+i*4+x]=i%2?10:8;
  })));
  return cards;
}

export default function tvWall({seed=0}={}) {
  const cabinets=Array.from({length:3},(_,i)=>cabinet(i)), cards=pictures();
  const sets=Array.from({length:9},(_,i)=>({model:(i+(seed%3))%3,picture:(i+(seed>>>3))%4,
    phase:((i*8)%9)*10/9+hash(seed,i,1)*0.4}));
  const base=Array.from({length:meta.rows},()=>Array(meta.cols).fill(' ')), ink=new Uint8Array(meta.cols*meta.rows);
  for(const [i,set] of sets.entries())for(let y=0;y<meta.rows;y++)for(let x=0;x<CW;x++) {
    base[y][i*60+x]=cabinets[set.model].grid[y][x];
    ink[y*meta.cols+i*60+x]=cabinets[set.model].color[y*CW+x];
  }
  const render=(time,{color}={})=>{
    const grid=base.map(row=>row.slice());color?.set(ink);
    for(const [i,set] of sets.entries()) {
      const age=((time+set.phase)%10+10)%10, tick=Math.floor(time*12), offset=i*60;
      const lock=smooth(1.6,3.4,age)*(1-smooth(6.6,7.8,age));
      const roll=Math.floor((1-lock)*(age*12)), card=cards[set.picture];
      for(let y=0;y<SH;y++) {
        let previous=hash(tick+i,y,1);
        const line=0.9+0.2*hash(tick+i,y,9);
        for(let x=0;x<SW;x++) {
          const u=(x+0.5-SW/2)/(SW/2),v=(y+0.5-SH/2)/(SH/2);
          if(u**6+v**6>1.02)continue;
          const noise=hash(tick+seed+i,y*97+x,5),snow=noise>lock;
          // Analog snow is mostly faint dots with rare bright flecks, rather
          // than uniformly random solid blocks repainting whole tube regions.
          previous=0.6*hash(tick+i,y*97+x,2)+0.4*previous;
          const grain=previous*line;
          const level=grain>0.98?7:grain>0.9?6:grain>0.8?5:grain>0.7?4:grain>0.6?3:grain>0.48?2:grain>0.36?1:0;
          const source=((y+roll)%SH)*SW+x;
          const ch=snow?' .:+░▒▓█'[level]:card.glyph[source];
          grid[SY+y][offset+SX+x]=ch;
          if(color)color[(SY+y)*meta.cols+offset+SX+x]=snow?(level>5?6:4):card.color[source];
        }
      }
    }
    return grid.map(row=>row.join('')).join('\n');
  };
  render.appearance=sets;
  return render;
}
