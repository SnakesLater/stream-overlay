import { replayState } from '../faceoff-replay.js';
// The painted arena is cached once. Fighters and effects use stage pixels.
const W = 1854, H = 206, MID = W / 2, FLOOR = 177;
const sat = n => Math.max(0, Math.min(1, n));
const ease = n => { const p = sat(n); return p*p*(3-2*p); };
const mix = (a,b,k) => a+(b-a)*k;
const noise = i => { const n = Math.sin(i*127.1+311.7)*43758.5453; return n-Math.floor(n); };
const ink = '#161628';
function poly(c, color, points, outline = 0) {
  c.beginPath(); c.moveTo(points[0],points[1]);
  for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  c.closePath(); c.fillStyle=color; c.fill();
  if (outline) { c.strokeStyle=ink; c.lineWidth=outline; c.stroke(); }
}
function oval(c,x,y,rx,ry,color) {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fillStyle=color; c.fill();
}
function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r);
}
function label(c,text,x,y,size,color,max,outline=false) {
  c.textAlign='center'; c.font='italic 1000 '+size+'px system-ui, sans-serif';
  if (outline) { c.strokeStyle=ink; c.lineWidth=6; c.strokeText(text,x+2,y+3,max); }
  c.fillStyle=color; c.fillText(text,x,y,max);
}

export function drawArena(canvas) {
  const bg=canvas.ownerDocument.createElement('canvas'); bg.width=W; bg.height=H;
  const c=bg.getContext('2d');
  const sky=c.createLinearGradient(0,0,0,H);
  for (const [stop,color] of [[0,'#293557'],[.38,'#876078'],[.70,'#f39783'],[.91,'#ffcc97'],[1,'#7e576c']]) sky.addColorStop(stop,color);
  c.fillStyle=sky; c.fillRect(0,0,W,H);
  glow(c,1250,90,185,'#ffbc8666'); oval(c,1250,95,47,47,'#ffcf9f');
  for (let i=0;i<72;i++) {
    const x=noise(i)*W,y=noise(i+82)*99,w=20+noise(i+40)*160;
    poly(c,i%3?'#deb2aa55':'#bca5b855',[x,y,x+w*.44,y-2,x+w*.64,y-5,x+w,y-4,x+w*.72,y+1,x+w*.2,y+3]);
  }
  // Three depths of sandstone mesas, each with a sunlit face and eroded strata.
  for (let layer=0;layer<3;layer++) {
    const colors=[['#9e7886','#c08e92','#ad828e'],['#795c75','#ab7883','#906a7c'],['#453e59','#836071','#614c66']][layer];
    const step=100+layer*44;
    for (let i=-1;i<W/step+1;i++) {
      const seed=i+32*layer,x=i*step,y=78+layer*10+noise(seed)*44+9*Math.sin(i*1.6+layer),top=18+noise(seed+8)*79;
      const base=160+layer*13;
      poly(c,colors[0],[x-54,base,x-21,y+26,x-8,y+23,x,y+4,x+top*.25,y,x+top,y+2,x+top+9,y+25,x+top+29,y+31,x+step+30,base]);
      poly(c,colors[1],[x-44,base,x-8,y+23,x,y+4,x+top*.25,y,x+top,y+2,x+top*.43,y+7,x+top*.32,y+28,x+10,y+32,x-4,base]);
      for(let j=0;j<5;j++) {
        const yy=y+10+j*6, xx=x-2-j*2;
        poly(c,colors[2],[xx,yy,xx+top*.57,yy-2,xx+top*.34,yy+1,xx-2,yy+2]);
      }
    }
  }
  // Eroded window on the left rim. The cutout reveals the distant mesas.
  c.beginPath(); c.moveTo(38,174); c.lineTo(66,137); c.lineTo(92,126);
  c.bezierCurveTo(117,88,141,71,174,73);
  c.bezierCurveTo(208,75,227,112,234,137); c.lineTo(260,173); c.closePath();
  c.moveTo(104,157); c.bezierCurveTo(141,126,149,84,176,96);
  c.bezierCurveTo(194,105,196,134,208,154); c.closePath();
  c.fillStyle='#674e63'; c.fill('evenodd');
  poly(c,'#bc847d',[66,137,92,126,119,91,144,76,169,74,143,86,123,110,105,133,88,141,64,157]);
  poly(c,'#896372',[180,80,200,88,219,111,232,137,213,117,198,97]);
  for(let i=0;i<12;i++) {
    const px=65+i*5,py=151-i*4.2;
    poly(c,'#d5a08a80',[px,py,px+12,py-3,px+8,py,px-3,py+2]);
  }
  poly(c,'#453746',[0,171,256,167,642,174,1010,169,1370,172,1680,167,W,171,W,H,0,H]);
  for(let i=0;i<140;i++) {
    const x=noise(i+600)*W,y=175+noise(i+900)*34,w=4+noise(i+450)*72;
    poly(c,i%4?'#694c55':'#b78376',[x,y,x+w*.3,y-1,x+w,y,x+w*.12,y+2]);
  }
  return bg;
}

function aura(c,x,y,color,phase,power) {
  c.save(); c.translate(x,y); glow(c,0,-65,112,color+'72');
  for (let k=0;k<2;k++) {
    const scale=1-k*.19, pts=[-65,0];
    for(let i=0;i<=18;i++) {
      const angle=Math.PI*i/18, spike=i%2 ? 1 : .76;
      const v=(.91+.09*Math.sin(phase*5+i*3))*spike;
      pts.push(-Math.cos(angle)*73*scale*v+Math.sin(i)*5,
        -Math.sin(angle)*(145+power*20)*v*scale-5);
    }
    pts.push(62,0,0,4); poly(c,k?color+'85':color+'b8',pts);
  }
  // Taper the rising flame tongues into swept, white-hot tips.
  for (const side of [-1,1]) {
    for (let j=0;j<4;j++) {
      const root=side*(39+j*8), y=-12-j*5;
      const lift=35+j*16+8*Math.sin(phase*9+j)+power*6;
      c.beginPath(); c.moveTo(root,y);
      c.quadraticCurveTo(root+side*13,y-lift*.4,root+side*5,y-lift*.58);
      c.quadraticCurveTo(root-side*2,y-lift*.74,root+side*12,y-lift);
      c.quadraticCurveTo(root-side*11,y-lift*.71,root-side*5,y-lift*.49);
      c.quadraticCurveTo(root-side*13,y-lift*.25,root,y);
      c.fillStyle=j%2?color:'#fff7d9b3'; c.fill();
    }
    for(let j=0;j<7;j++) {
      const p=(phase*.85+noise(j+9))%1, px=side*(48+noise(j)*44+p*18), py=-p*167;
      poly(c,j%2?color:'#ffecc4',[px,py+4,px+2,py-6,px+4,py-10,px+3,py+1]);
    }
  }
  c.restore();
}

function blendJoints(from,to,amount) {
  return from.map((v,i)=>mix(v,to[i],amount));
}

// Shape each muscle along its own bone. A bent elbow keeps the two contours distinct.
function muscle(c,x,y,toX,toY,radius,color) {
  const dx=toX-x, dy=toY-y, length=Math.hypot(dx,dy);
  c.save(); c.translate(x,y); c.rotate(Math.atan2(dy,dx));
  c.beginPath(); c.moveTo(-2,-radius*.7);
  c.bezierCurveTo(length*.33,-radius*1.35,length*.69,-radius*1.12,length,-radius*.57);
  c.quadraticCurveTo(length+radius*.54,0,length,radius*.53);
  c.bezierCurveTo(length*.61,radius*.75,length*.38,radius*1.32,-2,radius*.68);
  c.quadraticCurveTo(-radius*.88,0,-2,-radius*.7);
  c.fillStyle=color; c.fill(); c.strokeStyle=ink; c.lineWidth=1.8; c.stroke();
  c.restore();
}

function drawArm(c,sx,sy,ex,ey,hx,hy,gesture,armor,cloth,far) {
  const sleeve=armor?(far?'#333c55':'#505e79'):(far?'#b78269':'#e3ae87');
  const skin=armor?(far?'#bdbbbd':'#efe6d4'):(far?'#cca084':'#ffcf9e');
  muscle(c,sx,sy,ex,ey,8.7,sleeve);
  muscle(c,ex,ey,hx,hy,6.9,sleeve);
  c.save(); c.translate(hx,hy); c.rotate(Math.atan2(hy-ey,hx-ex));
  c.fillStyle=armor?'#e3d7bf':cloth; c.strokeStyle=ink; c.lineWidth=1.5;
  c.beginPath(); c.roundRect(-8,-5.5,8,11,2); c.fill(); c.stroke();
  c.restore();
  // Hands are posed in facing coordinates, independent of the elbow angle.
  c.save(); c.translate(hx,hy);
  if(gesture==='push') c.rotate(-.22);
  if(gesture==='cup') c.rotate(far?.58:2.8);
  oval(c,4,0,7.7,6.8,ink); oval(c,4,0,6.3,5.4,skin);
  function finger(x,y,toX,toY,width) {
    c.lineCap='round'; c.beginPath(); c.moveTo(x,y); c.lineTo(toX,toY);
    c.strokeStyle=ink; c.lineWidth=width+1.8; c.stroke();
    c.strokeStyle=skin; c.lineWidth=width; c.stroke();
  }
  if(gesture==='point') {
    finger(6,-3,18,-4,3.7); finger(2,-3,5,-7,3);
  } else if(gesture==='push' || gesture==='cup') {
    finger(7,-3,8,-11,3.5); finger(4,-4,4,-12,3.5); finger(1,-3,-3,-7,3.5);
  } else {
    finger(4,-3,8,-1,3.7);
  }
  c.restore();
}

function fighter(c,f,img,x,y,dir,pose,phase,action,compression,alpha=1) {
  c.save(); c.globalAlpha=alpha; c.translate(x,y); c.scale(dir,1); c.lineJoin='round';
  const walk=pose==='walk'?Math.sin(phase)*17:pose==='brace'?12:0;
  const firing=pose==='fire'||pose==='brace', pointing=pose==='point', windup=pose==='windup';
  const lean=pose==='brace'?-5:firing?mix(-7,9,action):pose==='dash'?-11:windup?-7*action:pointing?4*action:0;
  c.scale(1+compression*.025,1-compression*.085);
  const armor=f.outfit==='armor';
  const cloth=f.color;
  const rearLeg=[-16,-54,6,-50,0,-28,-20-walk,-9,-34-walk,-14,-30,-27,-27,-39];
  const frontLeg=[-8,-52,16,-55,31+walk,-38,34+walk,-28,25+walk,-12,11+walk,-13,9+walk,-29,-6,-35];
  poly(c,armor?'#283048':cloth,rearLeg,3);
  poly(c,'#12132455',rearLeg);
  poly(c,armor?'#39435c':cloth,frontLeg,3);
  poly(c,'#16182866',[4,-48,15,-49,28+walk,-34,17+walk,-36,25+walk,-29,15+walk,-31,6,-38]);
  poly(c,'#fff4d055',[-12,-44,-4,-47,-15,-31,-25-walk,-19]);
  for(const [foot,front] of [[-25-walk,false],[20+walk,true]]) {
    c.save(); c.translate(foot,pose==='walk'?-Math.max(0,Math.cos(phase)*(front?1:-1))*4:0);
    poly(c,armor?'#e2d7c4':'#242d49',[-10,-20,9,-18,10,-8,front?23:15,-4,front?24:16,0,-14,0,-13,-7],2);
    poly(c,armor?cloth:'#8797b4',[-10,-17,8,-16,9,-12,-11,-13]);
    c.restore();
  }
  c.translate(lean,-Math.abs(walk)*.12);
  if(armor) {
    // Broad lacquered cuirass over a fitted undersuit, articulated belly lames.
    poly(c,'#292c40',[-21,-91,-9,-98,12,-98,22,-86,16,-54,-14,-50,-23,-75],3);
    poly(c,cloth,[-24,-89,-15,-98,-7,-97,-4,-90,9,-89,12,-98,19,-96,25,-84,20,-70,2,-65,-19,-72],3);
    poly(c,'#fff5d696',[-20,-87,-14,-93,-10,-92,-13,-86,4,-84,18,-89,16,-84,1,-78]);
    poly(c,'#16192c55',[-19,-79,-2,-75,20,-81,17,-71,1,-67,-17,-73]);
    for(let k=0;k<3;k++) {
      const y=-70+k*6;
      poly(c,cloth,[-15,y,1,y+3,16,y-1,15,y+4,1,y+8,-14,y+5],1.5);
    }
    poly(c,cloth,[-15,-56,-23,-53,-28,-39,-13,-44,-8,-54],2);
  } else {
    // Sleeveless wrap, deep V undershirt, belted waist and loose training pants.
    poly(c,cloth,[-25,-87,-13,-98,9,-98,24,-88,20,-76,14,-55,-15,-52,-24,-70],3);
    poly(c,'#233353',[-15,-96,-7,-98,9,-97,15,-92,-2,-71]);
    poly(c,'#fff2d38c',[12,-96,19,-90,-7,-61,-13,-61,0,-78]);
    poly(c,'#211d3259',[-23,-77,-11,-68,-4,-66,-16,-63,4,-62,11,-67,12,-58,-14,-54]);
    poly(c,'#26334d',[-16,-60,15,-62,15,-54,-14,-50],2);
    poly(c,'#34486b',[-12,-56,-28,-60,-42,-54,-53,-55,-45,-49,-29,-52,-13,-50],1.8);
  }
  const guard=[-26,-71,-19,-82, 23,-69,29,-84];
  let joints=guard;
  let nearHand='fist',farHand='fist';
  if(pointing) {
    joints=blendJoints(guard,[-29,-71,-17,-63, 30,-77,49,-87],action);
    nearHand='point';
  } else if(windup || firing) {
    const gather=[-31,-78,-32,-63, 17,-63,-7,-53];
    const palms=[5,-66,30,-78, 33,-70,49,-84];
    joints=firing?blendJoints(gather,palms,action):blendJoints(guard,gather,action);
    nearHand=firing?'push':'cup'; farHand=firing?'push':'cup';
  } else if(pose==='dash') {
    joints=[-33,-78,-48,-82, 23,-67,35,-75];
  } else if(pose==='walk') {
    const swing=walk*.8;
    joints=[-18+swing,-66,-12+swing,-53, 15-swing,-66,18-swing,-55];
  } else if(pose==='victory') {
    joints=blendJoints(guard,[-24,-65,-18,-54, 33,-101,30,-120],action);
  }
  drawArm(c,-12,-83,...joints.slice(0,4),farHand,armor,cloth,true);
  drawArm(c,14,-83,...joints.slice(4),nearHand,armor,cloth,false);
  if(armor) {
    for(const side of [-1,1]) {
      c.save(); c.scale(side,1);
      poly(c,cloth,[15,-93,22,-96,32,-92,40,-82,31,-78,19,-82],2.5);
      poly(c,'#fff2cbad',[18,-92,22,-94,30,-90,34,-85,23,-89]);
      poly(c,'#e7cc99',[20,-82,31,-79,40,-83,37,-78,31,-75,20,-79],1);
      c.restore();
    }
  }
  // Restore the image orientation even when the body faces left.
  c.scale(dir,1);
  if(img?.naturalWidth) {
    const s=Math.min(70/img.naturalWidth,68/img.naturalHeight);
    const w=img.naturalWidth*s,h=img.naturalHeight*s;
    c.shadowColor='#191925'; c.shadowBlur=3; c.shadowOffsetY=2;
    c.drawImage(img,-w/2,-91-h,w,h);
  } else {
    oval(c,0,-117,32,24,'#24283c'); label(c,f.code,0,-111,16,'#fff1cd',65);
  }
  c.restore();
  // Socket for the orb or beam, between the posed palms in stage coordinates.
  const localX = firing ? joints[6]+10 : (joints[2]+joints[6])/2;
  const localY = firing ? joints[7] : (joints[3]+joints[7])/2;
  return {x:x+dir*(lean+localX)*(1+compression*.025),
    y:y+(localY-Math.abs(walk)*.12)*(1-compression*.085)};
}

function plate(c,f,side) {
  c.save(); c.translate(side ? W : 0,0); c.scale(side?-.77:.77,1);
  poly(c,'#171b2ef5',[0,0,326,0,297,48,0,48]);
  poly(c,f.color,[0,44,301,44,297,49,0,49]);
  poly(c,f.color,[311,0,318,0,294,39,288,39]);
  c.scale(side?-1:1,1);
  const x=side?-147:147;
  label(c,f.name,x,21,22,'#ffffff',270);
  label(c,f.code,x,41,19,'#fff0d4',270);
  c.restore();
}

// All blast dimensions are stage pixels. The narrow emitter leaves fingers and
// faces readable while the plume expands across the central fighting space.
function beam(c,hand,tip,handY,color,phase,heat,points,pulses) {
  const length=Math.abs(tip-hand);
  if(length<2) return;
  const power=1-Math.exp(-heat*.7);
  const radius=28+7*Math.tanh(points/7)+23*power;
  c.save(); c.translate(hand,handY);
  c.transform(Math.sign(tip-hand),(94-handY)/length,0,1,0,0);
  const widths=[];
  for(let j=0;j<=40;j++) {
    const p=j/40;
    const envelope=.14+.86*(1-Math.exp(-p*6));
    const ripple=.91+.055*Math.sin(p*17-phase*11)+.035*Math.sin(p*43-phase*19);
    widths.push(radius*envelope*ripple);
  }
  function shell(scale,fill) {
    const edge=[];
    for(let j=0;j<=40;j++) edge.push(length*j/40,-widths[j]*scale);
    for(let j=40;j>=0;j--) edge.push(length*j/40,widths[j]*scale);
    poly(c,fill,edge);
  }
  shell(1.3,color+'38'); shell(1.08,'#1c2034'); shell(1,color);
  // Ink shadow on the lower flank and a lit ridge give even very dark
  // chatter colors a distinct boundary against the canyon.
  const shade=c.createLinearGradient(0,-radius,0,radius);
  shade.addColorStop(0,'#ffffff99'); shade.addColorStop(.27,'#ffffff00');
  shade.addColorStop(.53,'#10152b00'); shade.addColorStop(1,'#10152bac');
  shell(.98,shade);
  for(const offset of [0,Math.PI]) {
    const ribbon=[];
    for(let j=0;j<=40;j++) {
      const p=j/40;
      ribbon.push(length*p,widths[j]*(.55*Math.sin(p*12-phase*8+offset)-.085));
    }
    for(let j=40;j>=0;j--) {
      const p=j/40;
      ribbon.push(length*p,widths[j]*(.55*Math.sin(p*12-phase*8+offset)+.055));
    }
    poly(c,offset?'#171b343d':'#fff5e69c',ribbon);
  }
  shell(.13,'#fff9e5eb');
  // Support appears as a compression ring travelling from palm to collision.
  for(const p of pulses.slice(-10)) {
    const x=p*length, h=widths[Math.round(p*40)]+5;
    c.beginPath(); c.ellipse(x,0,7+power*4,h,0,0,Math.PI*2);
    c.strokeStyle=color; c.lineWidth=7; c.stroke();
    c.strokeStyle='#fff8e3'; c.lineWidth=2.5; c.stroke();
  }
  for(let j=0;j<7;j++) {
    const p=(noise(j+11)+phase*1.2)%1, x=p*length;
    const y=widths[Math.round(40*p)]*(j%2?-1:1)*(1.05+noise(j)*.17);
    poly(c,color+'be',[x,y,x+Math.min(length-x,44+power*36),y+1,x+4,y+3]);
  }
  glow(c,9,0,25+power*12,color+'aa');
  oval(c,8,0,9+power*4,11+power*6,color);
  oval(c,8,0,4,6,'#fff8db');
  c.restore();
}

function burst(c,x,y,size,phase,fighters) {
  c.save(); c.translate(x,y);
  for(let i=0;i<2;i++) {
    const color=fighters[i].color, dir=i?1:-1;
    glow(c,dir*size*.34,0,size*1.5,color+'a8');
    c.save(); c.scale(dir,1);
    for(let j=0;j<12;j++) {
      const angle=(j/11-.5)*Math.PI*.98;
      const flicker=.87+.13*Math.sin(phase*14+j*7);
      const dx=Math.cos(angle), dy=Math.sin(angle);
      const far=size*(.83+noise(j+4)*.75)*flicker;
      poly(c,j%3?color:'#fff4c8',[dx*9-dy*5,dy*9+dx*5,dx*far,dy*far,
        dx*size*.46+dy*4,dy*size*.46-dx*4]);
    }
    c.restore();
  }
  oval(c,0,0,size*.24,size*.39,'#fff4c0'); oval(c,0,0,size*.11,size*.25,'#fff');
  c.restore();
}

// Dialogue is sampled from the round, never from the animation frame.
const DIALOGUE={
  charge:[
    ['Behold my forbidden technique!','Forbidden by whom? Your landlord?'],
    ['I trained beneath a waterfall.','You slipped in the shower.'],
    ['My master calls this perfect form.','Your master spots you on push-ups.'],
  ],
  clash:[
    ['Your beam is bending!','I am aiming around your ego.'],
    ['You dare match my power?!','I thought we were warming up.'],
    ['This canyon will bear my name!','It already has a parking permit.'],
    ['Feel the weight of my training!','Those ankle weights still have tags.'],
  ],
  quiet:['We trained for this silence.','Fine. A glaring contest.','Same time after lunch?'],
  tie:['An ancient technique: the draw.','Both undefeated. Technically.','Our masters will hear two versions.'],
};
// Reuse the shuffled challenge line as the cue for an entrance-specific delivery.
const ENTRANCES={
  'Square up, snack size!':['Square up! This canyon has a dress code.','You dented my canyon. Duel!'],
  'Duel me, you crouton!':['Face me! Lunch can wait!','A rival, delivered. I ordered lunch.'],
  'Catch these pixels!':['Halt! My rival walks among us!','A sky rival! I called dibs!'],
  'Best two out of fist?':['Stop! Best two out of fist?','Nice landing. Best two out of fist?'],
  'Parry this bad idea!':['You dare stroll through my training arc?','You fell from orbit. Duel me!'],
  'I cast hands. Your move.':['One more step and we train legs.','You broke my rock. Square up!'],
};
function speech(c,line,speakerX,side,color) {
  c.save(); c.font='italic 1000 27px system-ui, sans-serif';
  const w=Math.min(720,c.measureText(line).width+48);
  const x=Math.max(w/2+12,Math.min(W-w/2-12,speakerX+side*(w/2+44)));
  c.translate(x,0);
  const tail=-side*(w/2-20);
  c.beginPath(); c.roundRect(-w/2,148,w,49,12);
  c.fillStyle='#fff1d4'; c.fill(); c.strokeStyle=ink; c.lineWidth=2.5; c.stroke();
  poly(c,'#fff1d4',[tail-10,152,tail-side*26,135,tail+10,152]);
  oval(c,-side*(w/2-11),172,3,11,color);
  label(c,line,0,181,27,ink,w-30);
  c.restore();
}

export function paintFaceoff(c,arena,r,images,t,clock,still) {
  const {ready,spam,close,contact,end}=clock;
  const { replay, charge, quiet, finish, result, clash, score, heat, pulses, lead, reversal } = replayState(r,t,clock);
  const phase=still?0:t/1000, shove=ease((t-end+500)/500);
  const impact=MID+Math.tanh(lead*.24)*(390+shove*200);
  const skid=still?0:sat(1-(replay-reversal)/650);
  c.drawImage(arena,0,0);
  const dash=ease((t-2070)/540);
  if((dash>0 && dash<1 || clash) && !still) {
    for(let i=0;i<30;i++) {
      const side=i%2?1:-1, y=noise(i+31)*H;
      const x=MID+side*(400+((noise(i)+phase*1.4)%1)*530);
      poly(c,'#ffedcc55',[x,y,x+side*(40+noise(i)*175),y+(y-94)*.08,x+side*24,y+2]);
    }
  }
  const positions=[];
  r.fighters.forEach((f,i)=>{
    const dir=i?-1:1, attacker=i===r.attacker;
    const travel=still?Number(t>=2050):dash;
    const intro=attacker?175:r.drop?250:mix(-120,250,still?1:ease(t/1500));
    let x=MID-dir*mix(intro,620,travel), y=FLOOR;
    const falling=r.drop && !attacker && t<760;
    if(falling && !still) y-=185*(1-sat(t/575)**2);
    const loser=lead*dir<0;
    if(loser) x-=dir*(skid*28+shove*35);
    if(result && !still) {
      const after=ease((t-finish)/550);
      if(quiet && !attacker) x-=dir*after*138;
      if(!quiet && (loser || !lead)) { x-=dir*after*20; y-=Math.sin(after*Math.PI)*12; }
    }
    y-=Math.sin(travel*Math.PI)*15;
    const outward=!attacker && (t<1530 || (result && quiet));
    if(result && !quiet) x=Math.max(276,Math.min(W-276,x));
    positions.push(x);
    const facing=outward?-dir:dir;
    let pose='stand';
    if(!attacker && !r.drop && t<1450 || quiet && result && !attacker) pose='walk';
    if(attacker && t>=640 && t<2050) pose='point';
    if(travel>0 && travel<1) pose='dash';
    if(charge) pose='windup';
    if(clash) pose='fire';
    if(clash && loser && skid>0) pose='brace';
    if(result && !quiet && lead*dir>0) pose='victory';
    let action=1, compression=0;
    if(!still) {
      if(pose==='point') action=ease((t-640)/190)*(1-ease((t-1770)/260));
      if(pose==='windup') action=ease((t-ready)/390);
      if(pose==='fire') action=ease(replay/175);
      if(pose==='victory') action=ease((t-finish)/360);
      const crouch=Math.sin(Math.PI*sat((t-1810)/300));
      const landing=Math.sin(Math.PI*sat((t-2600)/240));
      const dropSquat=falling?Math.sin(Math.PI*sat((t-575)/185)):0;
      const slump=result && !quiet && (loser || !lead) ? .9*ease((t-finish)/420) : 0;
      compression=Math.max(crouch,landing,dropSquat,slump,charge ? .25+.12*Math.sin(phase*4) : 0);
    }
    const shadow=1-sat((FLOOR-y)/160)*.65;
    oval(c,x,FLOOR+1,48*shadow,5*shadow,'#241e357f');
    if(!still && ((clash && loser && skid>0) || (falling && t>=575))) {
      const p=falling?sat((t-575)/185):1-skid;
      c.save(); c.globalAlpha=Math.sin(Math.PI*p);
      for(let j=0;j<11;j++) {
        const px=x-dir*(32+j*5+p*(10+j*3)), py=FLOOR-2-Math.sin(Math.PI*p)*(2+noise(j)*13);
        poly(c,j%3?'#c49783':'#f6c79f',[px-7,py,px-2,py-5,px+3,py-6,px+8,py+1]);
      }
      c.restore();
    }
    if(charge) aura(c,x,y,f.color,phase,Math.min(heat[i],3));
    if(travel>0 && travel<1 && !still) {
      for(const j of [2,1]) fighter(c,f,images[i],x+dir*j*34,y,facing,pose,phase,action,compression,.14+(2-j)*.1);
    }
    if(charge && heat[i]>0 && !still) {
      for(let j=0;j<Math.min(20,Math.ceil(heat[i]*9));j++) {
        const lift=(noise(j)+phase*1.9)%1, px=x+(noise(j+41)-.5)*143;
        poly(c,'#fff2ce',[px,y-lift*150,px+3,y-lift*150-11,px+5,y-lift*150-2,px+1,y-lift*150+5]);
      }
    }
    const palm=fighter(c,f,images[i],x,y,facing,pose,phase*10,action,compression);
    if(charge) {
      const size=7+ease((t-ready)/(close-ready))*12+Math.min(heat[i]*4,12);
      glow(c,palm.x,palm.y,size*2.2,f.color+'bb'); oval(c,palm.x,palm.y,size,size*.83,f.color); oval(c,palm.x,palm.y,size*.59,size*.56,'#fff9df');
    }
    if(clash) {
      const hand=palm.x;
      const tip=quiet?hand+dir*Math.sin(Math.PI*sat(replay/900))*102:mix(hand,impact,ease(replay/220));
      beam(c,hand,tip,palm.y,f.color,phase,heat[i],score[i],still?[]:pulses[i]);
    }
    plate(c,f,i);
  });
  if(clash && replay>=220 && !quiet) burst(c,impact,94,37+Math.min(22,(heat[0]+heat[1])*8)+skid*12,phase,r.fighters);
  let title='', subtitle='';
  let line, speaker=r.attacker;
  if(t>=600 && t<ready) line=ENTRANCES[r.taunt]?.[Number(r.drop)] || r.taunt;
  else if(charge || clash) {
    const cue=clash?'clash':'charge';
    const elapsed=clash?replay:t-ready;
    // Even at the shortest timer each speaker gets a complete reading beat.
    const rally=clash && r.rallySide!=null;
    const duration=clash?end-contact:close-ready;
    const beat=Math.min(2350,(duration-500)/(rally?3:2));
    const turn=Math.floor((elapsed-350)/beat);
    if(turn>=0 && turn<=1 && (elapsed-350)%beat<beat-90) {
      const pairs=DIALOGUE[cue];
      const pick=Math.floor(noise(Math.floor(r.start)+(clash?17:3))*pairs.length);
      speaker=(r.attacker+turn+(clash?0:1))%2;
      line=pairs[pick][turn];
    } else if(rally && turn===2 && (elapsed-350)%beat<beat-90) {
      speaker=r.rallySide;
      const code=r.fighters[speaker].code;
      const calls=[
        'Keep spamming me your energy! Send '+code+'!',
        'Chat! Lend me your '+code+'!',
        'More '+code+', chat! My arms are noodles!',
      ];
      line=calls[Math.floor(noise(Math.floor(r.start)+49)*calls.length)];
    }
  } else if(result && !lead) {
    speaker=1-r.attacker;
    const options=DIALOGUE[quiet?'quiet':'tie'];
    line=options[Math.floor(noise(Math.floor(r.start))*options.length)];
  }
  if(line) speech(c,line,positions[speaker],speaker===0?1:-1,r.fighters[speaker].color);
  if(clash && replay>540) {
    const remaining=Math.ceil((end-t)/1000);
    label(c,'SEND EMOTES   ·   '+remaining+'s',MID,26,18,'#fff4d9',320,true);
  }
  if(t>=ready && t<spam) title='Ready…';
  if(t>=spam && t<close) {
    // Leave the fighters and the bottom dialogue row clear.
    c.save(); c.translate(MID,0);
    poly(c,'#171b2ff2',[-318,34,328,34,308,150,-328,150],3);
    poly(c,'#ffd38c',[-322,145,312,145,309,150,-325,150]);
    label(c,'JOIN THE FIGHT, AND SPAM',0,59,25,'#fff0c9',594,true);
    for(let i=0;i<2;i++) {
      const x=i?135:-135, f=r.fighters[i], img=images[i];
      if(img?.naturalWidth) {
        const scale=36/Math.max(img.naturalWidth,img.naturalHeight);
        const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
        c.drawImage(img,x-w/2,65+(36-h)/2,w,h);
      } else label(c,'?',x,94,28,f.color,80);
      label(c,f.code,x,125,24,f.color,220,true);
    }
    label(c,'OR',0,94,22,'#fff1d9',68,true);
    const seconds=String(Math.ceil((close-t)/1000));
    label(c,seconds,0,130,25,'#fff1d9',52,true);
    c.restore();
  }
  if(t>=close && replay<540) title='NOW KITH!';
  if(result) title=quiet?'…ANYWAY.':lead?r.fighters[lead>0?0:1].name+' WINS!':'DOUBLE KNOCKBACK!';
  if(title) {
    c.save();
    if(title==='NOW KITH!' && !still) c.translate(Math.sin(t*.081)*5,Math.cos(t*.073)*3);
    if(clash && replay>=220) {
      const hole=ease((replay-220)/320)*365;
      c.beginPath(); c.rect(0,0,MID-hole,H); c.rect(MID+hole,0,MID-hole,H); c.clip();
    }
    const width=Math.min(620,Math.max(172,title.length*26));
    c.translate(MID,0);
    poly(c,'#1d2036cf',[-width/2-21,54,width/2+34,43,width/2+10,106,-width/2-35,118]);
    poly(c,'#ffd38c',[-width/2-24,114,width/2+12,104,width/2+6,108,-width/2-26,119]);
    label(c,title,0,98,title.length>15?40:52,'#fff1c5',width,true);
    c.restore();
  }
  if(subtitle) {
    poly(c,'#211f30',[MID-24,123,MID+29,121,MID+20,152,MID-29,154]);
    label(c,subtitle,MID,147,26,'#fff4d9',46);
  }
  if(clash || result) label(c,score.join('   :   '),MID,184,23,'#fff1da',200,true);
}
