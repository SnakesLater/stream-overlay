import { cachedOverlay, clamp, hash, mix, noise } from './scenic-details.js';

const COVER = [0, 0.3, 0.6, 1];
function setting(c) {
  const width = c.right - c.left;
  const edges = new Map();
  const edge = (y, side = 0) => {
    y = Math.max(0, Math.min(c.source.length - 1, Math.floor(y)));
    const key=y+side*c.source.length;if(edges.has(key))return edges.get(key);
    const value = [0, 0, 0];
    for(let dy=-3;dy<=3;dy++)for (let i = 0; i < 4; i++) {
      const row=Math.max(0,Math.min(c.source.length-1,y+dy));
      const x = side ? width - 1 - i : i, cover = COVER[' ·•●'.indexOf(c.source[row][x])] || 0;
      const ink = c.palette[c.sourceColor[row * width + x]] || c.ground;
      for (let ch = 0; ch < 3; ch++) value[ch] += (c.ground[ch] + (ink[ch] - c.ground[ch]) * cover) / 28;
    }
    edges.set(key,value);return value;
  };
  const world = (ctx, w, h) => { ctx.scale(w / c.cols, h / c.rows); ctx.translate(c.left, -c.top); };
  const ends = ctx => {
    ctx.beginPath(); ctx.rect(-c.left, c.top, c.left, c.rows); ctx.rect(width, c.top, c.cols - c.right, c.rows); ctx.clip();
  };
  const layer = draw => cachedOverlay(ctx => { world(ctx, 1854, 206); ends(ctx); draw(ctx); });
  const paint = draw => (ctx, w, h, t) => { ctx.save(); world(ctx, w, h); ends(ctx); draw(ctx, t); ctx.restore(); };
  return { width, edge, world, ends, layer, paint };
}
function path(ctx, points, color, width = 0.55) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
}
function stars(x, y, sky) {
  const grain = hash(x, y);
  return grain > 0.997 ? [0.55, 0.62, 0.76] : sky;
}

export function highwayEnds(c) {
  const s = setting(c), W = s.width, horizon = 42;
  const land = [s.edge(53), s.edge(53, 1)];
  const board = s.layer(ctx => {
    // A low canopy/service station and a single perspective roadside sign.
    ctx.fillStyle = '#11131e'; ctx.fillRect(W + 12, 35, 56, 14);
    ctx.fillStyle = '#283040'; ctx.fillRect(W + 8, 34, 63, 2);
    ctx.fillStyle = '#e9bb78'; ctx.fillRect(W + 10, 35.5, 59, 0.6);
    for (const x of [W + 18, W + 55]) {
      ctx.fillStyle = '#353140'; ctx.fillRect(x, 36, 1, 13);
      ctx.fillStyle = '#c9b4a1'; ctx.fillRect(x + 3, 42, 3, 6);
      ctx.fillStyle = '#51a1a4'; ctx.fillRect(x + 3.5, 42.5, 2, 1.4);
    }
    ctx.fillStyle = '#1e1d29'; ctx.fillRect(-63, 21, 1.5, 25); ctx.fillRect(-28, 24, 1.5, 24);
    ctx.fillStyle = '#13202a'; ctx.beginPath();ctx.moveTo(-72, 19);ctx.lineTo(-20, 22);ctx.lineTo(-20, 35);ctx.lineTo(-72, 32);ctx.closePath();ctx.fill();
    path(ctx, [[-72,19],[-20,22],[-20,35],[-72,32],[-72,19]], '#cba674', 0.5);
    ctx.save();ctx.translate(-68,25);ctx.transform(1,0.058,0,1,0,0);
    ctx.fillStyle='#edcf9e';ctx.font='700 3.8px monospace';ctx.fillText('NIGHT DRIVE',0,0);ctx.font='2.8px monospace';ctx.fillStyle='#71b5b6';ctx.fillText('NIGHT SHIFT · FUEL',0,5);ctx.restore();
    for (const x of [-77,-10,W+6,W+76]) {
      path(ctx, [[x,22],[x,46]], '#191820',0.7);path(ctx,[[x-4,25],[x+4,25]],'#201b27',0.6);
    }
    for (const start of [-77,W+6]) {
      ctx.strokeStyle='#242032';ctx.lineWidth=0.35;ctx.beginPath();ctx.moveTo(start,25);ctx.quadraticCurveTo(start+34,32,start+67,25);ctx.stroke();
    }
  });
  const motion = s.paint((ctx,t) => {
    const shift = (t * 16) % 18;
    ctx.fillStyle = '#a5906b';ctx.globalAlpha=0.35;
    for(let y=46;y<c.top+c.rows;y+=4){const p=(y+shift)%18/18;ctx.fillRect(-8-p*65,y,0.6+p,0.5);ctx.fillRect(W+8+p*65,y,0.6+p,0.5);}
    ctx.globalAlpha=0.055+0.035*Math.sin(t*1.4);ctx.fillStyle='#ffe3af';ctx.fillRect(-c.left,49,c.left,10);ctx.fillRect(W,49,c.cols-c.right,10);
  });
  return {
    seam: 12,
    sample(x,y) {
      const side=x<0?0:1,d=side?x-W:-x,grain=noise(x*0.3,y*0.4);
      const ridge=horizon-3+2.2*Math.sin(d*0.026)+noise(d*0.12,9);
      if(y<ridge)return stars(x,y,s.edge(y,side).map(v=>v*(.96+grain*.06)));
      return land[side].map((v,i)=>v*(0.65+grain*0.55)+(i===0?0.018:0.008)*grain);
    },
    paint(ctx,w,h,t){board(ctx,w,h);motion(ctx,w,h,t);},
  };
}

export function prismEnds(c) {
  const s=setting(c),W=s.width,water=70;
  const structures=s.layer(ctx=>{
    // Approaches carry the native viaduct deck continuously to the borders.
    for(const [a,b]of [[-c.left,0],[W,W+c.cols-c.right]]){
      ctx.fillStyle='#182133';ctx.fillRect(a,64,b-a,5);ctx.fillStyle='#62768a';ctx.fillRect(a,64,b-a,0.7);
      for(let x=a+5;x<b;x+=22){ctx.fillStyle='#14202e';ctx.fillRect(x,68,2.8,11);path(ctx,[[x+1,69],[x+10,65],[x+20,69]],'#34495c');}
      path(ctx,[[a,58],[b,58]],'#465873',0.3);
      for(let x=a+9;x<b;x+=23)path(ctx,[[x,53],[x,64]],'#354758',0.4);
    }
    ctx.fillStyle='#223747';ctx.fillRect(-79,69,61,2);
    for(let x=-77;x<-20;x+=9)path(ctx,[[x,66],[x,70]],'#77908f',0.3);
    path(ctx,[[-79,66],[-18,66]],'#7f9c9c',0.35);
    // Distant tram shelter, quieter than the central spire.
    ctx.fillStyle='#16313c';ctx.fillRect(W+37,53,30,9);ctx.fillStyle='#426371';ctx.fillRect(W+34,52,36,1);
    ctx.fillStyle='#8db7ab';ctx.fillRect(W+39,54,26,0.5);
    for(const x of [W+39,W+62])path(ctx,[[x,53],[x,62]],'#647d83',0.45);
  });
  const motion=s.paint((ctx,t)=>{
    // Exactly the native train's four-car length, direction, 25 cells/sec and
    // 12-second phase; extend its tail/head past either original border.
    const head=((t%12)/12*300+130)%300-10;
    for(const nose of [head,head-300,head+300])for(let x=Math.floor(nose-51);x<=nose;x++){
      const u=Math.floor(nose-x);if(u<0||u>=51||u%13===12)continue;
      ctx.fillStyle='#374251';ctx.fillRect(x,60,1,4);
      if(u%13>0&&u%13<11&&u%3!==0){ctx.fillStyle='#cfb078';ctx.fillRect(x,61,1,2);ctx.globalAlpha=0.22;ctx.fillRect(x,72+Math.sin(x*.3+t)*.7,1,4);ctx.globalAlpha=1;}
    }
  });
  return{seam:12,sample(x,y){
    const side=x<0?0:1,d=side?x-W:-x,grain=hash(x,y);
    if(y>=water)return [0.027+grain*.025,0.055+grain*.035,0.09+grain*.045];
    const lane=Math.floor(d/19),local=((d%19)+19)%19,roof=57-13*hash(lane+side*9,17);
    if(y>roof&&y<64&&local<13){if(local%4===1&&(y-roof|0)%5===2)return[.16,.33,.39];return[.027+grain*.02,.045+grain*.025,.07+grain*.025];}
    return stars(x,y,s.edge(y,side).map(v=>v*(.97+grain*.06)));
  },paint(ctx,w,h,t){structures(ctx,w,h);motion(ctx,w,h,t);}};
}

export function desertEnds(c) {
  const s=setting(c),W=s.width;
  const silhouettes=s.layer(ctx=>{
    // A weathered rock group on the left, a distant slow caravan on the right.
    ctx.fillStyle='#221d2a';ctx.beginPath();ctx.moveTo(-74,70);ctx.lineTo(-68,54);ctx.lineTo(-61,53);ctx.lineTo(-58,59);ctx.lineTo(-50,61);ctx.lineTo(-47,71);ctx.closePath();ctx.fill();
    path(ctx,[[-67,55],[-64,61],[-66,69]],'#51404a',.5);
    for(const x of [W+28,W+39,W+51]){
      ctx.fillStyle='#25202a';ctx.fillRect(x,62,5,2);ctx.fillRect(x+1,60.5,2,2);
      path(ctx,[[x+4,63],[x+6,60],[x+6,58],[x+7.5,58.5]],'#25202a',.65);
      path(ctx,[[x+.5,64],[x,66]],'#25202a',.5);path(ctx,[[x+4,64],[x+4.5,66]],'#25202a',.5);
      path(ctx,[[x+6,60],[x+10,63]],'#3c303a',.25);
    }
  });
  const motion=s.paint((ctx,t)=>{
    const age=t%19;if(age>3.1&&age<3.9){const u=(age-3.1)/.8,x=-65+u*44,y=29+u*10;ctx.globalAlpha=Math.sin(u*Math.PI)*.7;path(ctx,[[x-8,y-2],[x,y]],'#c4d5ee',.35);}
    ctx.globalAlpha=.04;ctx.fillStyle='#b69989';for(let i=0;i<9;i++){const x=-c.left+((i*27+t*1.3)%(c.left+W+c.cols-c.right));ctx.fillRect(x,72+i%3,4,.2);}
  });
  return{seam:12,sample(x,y){
    const side=x<0?0:1,d=side?x-W:-x;
    const ridge=68+(4*Math.sin(d*.032+side*2)+2*noise(x*.08,4)-6)*clamp(d/45);
    if(y>=ridge){const g=noise(x*.32,y*.23),crest=Math.exp(-(y-ridge)/2);return mix(s.edge(Math.max(y,72),side),[.13+g*.09+crest*.045,.09+g*.06+crest*.025,.13+g*.065+crest*.035],.35);}
    const arc=209.8-Math.sqrt(Math.max(0,199.8**2-(x-50)**2));
    const band=Math.exp(-(((y-arc)/6)**2))*noise(x*.12,y*.16)*.23;
    return stars(x,y,s.edge(Math.min(y,63),side).map((v,i)=>v*(.96+noise(x*.1,y*.2)*.08)+band*[.5,.6,.8][i]));
  },paint(ctx,w,h,t){silhouettes(ctx,w,h);motion(ctx,w,h,t);}};
}

function nativeHash(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}
export function stormFlash(t){
  const n=Math.floor(t/3.1);if(n>0&&nativeHash(n,50)<.25)return 0;
  const age=t-(n===0?-.08:n*3.1+.2+nativeHash(n,51)*1.6);if(age<0||age>.9)return 0;
  return Math.min(1.3,[0,.09+nativeHash(n,52)*.06,.32+nativeHash(n,53)*.2].reduce((v,a,i)=>v+(age>=a?Math.exp(-(age-a)/(i===0?.09:.06))*(i===0?1:.7-i*.15):0),0));
}
export function stormEnds(c){
  const s=setting(c),W=s.width;
  const fence=s.layer(ctx=>{
    for(const [a,b]of [[-c.left,0],[W,W+c.cols-c.right]]){
      for(let x=a+5;x<b;x+=12)path(ctx,[[x,62],[x,72]],'#332d32',.65);
      path(ctx,[[a,66],[b,66]],'#5b493b',.4);path(ctx,[[a,69],[b,69]],'#3d3636',.35);
      for(let x=a+15;x<b;x+=48){path(ctx,[[x,40],[x,65]],'#211e2c',.65);path(ctx,[[x-5,44],[x+5,44]],'#2c2635',.6);}
    }
    ctx.fillStyle='#30222a';ctx.fillRect(W+39,52,20,10);ctx.fillStyle='#241d2b';ctx.beginPath();ctx.moveTo(W+36,52);ctx.lineTo(W+49,44);ctx.lineTo(W+62,52);ctx.closePath();ctx.fill();
    ctx.fillStyle='#75503b';ctx.fillRect(W+47,55,6,7);path(ctx,[[W+47,55],[W+53,62],[W+53,55],[W+47,62]],'#3c2930',.35);
  });
  const motion=s.paint((ctx,t)=>{
    const flash=stormFlash(t);if(flash){ctx.globalAlpha=flash*.2;ctx.fillStyle='#c8c9f4';ctx.fillRect(-c.left,c.top,c.cols,c.rows);ctx.globalAlpha=1;}
    for(let i=0;i<58;i++){const side=i%2,x=side?W+2+hash(i,5)*(c.cols-c.right-4):-c.left+hash(i,5)*(c.left-4),base=68+hash(i,6)*9;const sway=.8*Math.sin(t*2.1+x*.05+base*.17);
      path(ctx,[[x,base],[x+sway,base-4]],i%3?'#856536':'#ad8c4c',.3);}
  });
  return{seam:12,sample(x,y){
    const grain=noise(x*.15,y*.22),ridge=63+Math.sin(x*.018)*1.4;
    if(y>=ridge)return[.14+grain*.075,.105+grain*.05,.055+grain*.025];
    return[.075+grain*.045,.055+grain*.035,.14+grain*.045];
  },paint(ctx,w,h,t){fence(ctx,w,h);motion(ctx,w,h,t);}};
}

export function riverEnds(c){
  const s=setting(c),W=s.width;
  const lamps=[[-66,54],[-41,57],[W+20,55],[W+57,58]];
  const stone=s.layer(ctx=>{
    for(const [a,b]of [[-c.left,0],[W,W+c.cols-c.right]]){
      for(let y=52;y<=63;y+=2.5){ctx.fillStyle=y%5===2?'#5d4059':'#32233b';ctx.fillRect(a,y,b-a,1);}
    }
    ctx.fillStyle='#35223d';ctx.fillRect(-65,33,22,20);
    for(let level=0;level<5;level++){const half=11-level*1.65;ctx.fillStyle=level%2?'#513445':'#39253c';ctx.fillRect(-54-half,33-level*2.2,half*2,2.3);}
    ctx.fillStyle='#7d5656';ctx.fillRect(-55,20,2,3);
    ctx.fillStyle='#966c5e';ctx.fillRect(-56,34,4,13);ctx.fillStyle='#292030';ctx.fillRect(-55,36,2,11);
    path(ctx,[[-54,23],[-54,18]],'#7f5c65',.45);
    for(const [x,y]of lamps){ctx.fillStyle='#aa7450';ctx.fillRect(x-1,y,2,2);}
  });
  const motion=s.paint((ctx,t)=>{
    for(const [x,y]of lamps){const flick=.75+.15*Math.sin(t*2.3+x)+.1*Math.sin(t*7.1);ctx.fillStyle='#ffd487';ctx.globalAlpha=flick;ctx.fillRect(x,y-.7,.7,1.1);
      for(let row=65;row<82;row+=2){ctx.globalAlpha=flick*.28*(1-(row-65)/21);ctx.fillRect(x+Math.sin(row*1.2+t)*1.4,row,1.3+(row-65)*.08,.45);}}
    ctx.globalAlpha=1;
    const bob=Math.sin(t*.7)*.4;ctx.fillStyle='#292234';ctx.beginPath();ctx.moveTo(W+28,70+bob);ctx.lineTo(W+48,70+bob);ctx.lineTo(W+44,73+bob);ctx.lineTo(W+32,73+bob);ctx.closePath();ctx.fill();
    path(ctx,[[W+37,70+bob],[W+36,66]],'#77645c',.35);path(ctx,[[W+31,71+bob],[W+22,61]],'#4b3546',.25);
  });
  return{seam:12,sample(x,y){
    const side=x<0?0:1,grain=hash(x,y);
    if(y>63)return[.045+grain*.02,.025+grain*.025,.075+grain*.035];
    if(y>51)return[.18+grain*.045,.115+grain*.035,.21+grain*.045];
    return mix(s.edge(y,side),[.09,.06,.16],.6);
  },paint(ctx,w,h,t){stone(ctx,w,h);motion(ctx,w,h,t);}};
}

export function orbitEnds(c){
  const s=setting(c),W=s.width;
  const motion=s.paint((ctx,t)=>{
    const x=-c.left+14+((t*.8)%(c.left-20)),y=45+Math.sin(t*.08)*5;
    ctx.fillStyle='#536276';ctx.fillRect(x,y,2,1);ctx.fillStyle='#1c3b57';ctx.fillRect(x-3,y-.4,2,2);ctx.fillRect(x+3,y-.4,2,2);
    if(t%3<.3){ctx.fillStyle='#dd9e51';ctx.fillRect(x+.6,y-.5,.5,.5);}
    ctx.fillStyle='#5b6069';for(let i=0;i<5;i++){const px=W+8+hash(i,4)*(c.cols-c.right-15),py=40+hash(i,5)*25;ctx.fillRect(px+Math.sin(t*.025+i)*.6,py,.35,.4);}
  });
  return{seam:12,sample(x,y){
    const dx=x+.5-100,limb=Math.abs(dx)<196?244-Math.sqrt(196**2-dx**2):Infinity,g=hash(x,y);
    if(y<limb){const halo=Math.exp(-Math.abs(y-limb)/2.2);return stars(x,y,[.012+halo*.06,.022+halo*.09,.05+halo*.18]);}
    const depth=y-limb,warm=clamp((x-75)/125),rim=Math.exp(-depth/2.7);
    return[.024+g*.018+rim*(.12+warm*.45),.045+g*.025+rim*.21,.09+g*.04+rim*(.32-warm*.22)];
  },paint:motion};
}
