import { visitInks } from './scene-ink.js';
import * as city from 'ascii.rest/pieces/tokyo-rain';
import { surface, hash } from './scenic-details.js';

const SIDE=350,COLS=900,ROWS=100;
function shopEnds({options}){
  const [rental, skate] = options?.seed ? visitInks(options) : ['#8ef3ec','#ff9fe0'];
  // Build the street at the alley's pixel pitch, including the source
  // for the moving road reflections. Bake it once on the first paint.
  function street() {
    const wall = surface(COLS, ROWS);
    const ctx = wall.getContext('2d');
    ctx.translate(SIDE,0);
    const line=(a,b,color,width=.5)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();};
    function neon(text,x,y,size,color,width){
      ctx.save();ctx.font=`700 ${size}px monospace`;ctx.textAlign='center';ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=5;
      ctx.fillText(text,x,y,width);ctx.shadowBlur=0;ctx.fillText(text,x,y,width);ctx.restore();
    }
    // Front-facing façades: only the short inner returns turn into the alley.
    for(const [a,b]of [[-SIDE,0],[200,200+SIDE]]){
      ctx.fillStyle='#11182a';ctx.fillRect(a,0,b-a,76);
      for(let y=6;y<76;y+=5){line([a,y],[b,y],'#283044',.28);for(let x=a+(y%10?0:5);x<b;x+=11)line([x,y-5],[x,y],'#1b2235',.3);}
      ctx.fillStyle='#283047';ctx.fillRect(a,11,b-a,3);ctx.fillRect(a,36,b-a,2);ctx.fillRect(a,72,b-a,3);
      ctx.fillStyle='#060c18';ctx.fillRect(a+17,41,b-a-36,29);
      line([a,75],[b,75],'#76818d',.6);line([a,79],[b,79],'#46536b',.45);
      for(let x=a+14;x<b;x+=34)line([x,80],[x-9,100],'#23334c',.28);
    }
    // Rental cases and three original posters under a warm display light.
    ctx.fillStyle='#172b34';ctx.fillRect(-328,41,241,29);
    for(let y=46;y<=66;y+=5.5){
      ctx.fillStyle='#33404a';ctx.fillRect(-325,y+3.8,181,.7);
      for(let x=-322;x<-146;x+=5){ctx.fillStyle=['#865767','#425f88','#927b4a','#537a70'][Math.floor((x+322)/5+y)%4];ctx.fillRect(x,y,3.3,3.8);ctx.fillStyle='#cad3c2';ctx.fillRect(x+.5,y+.5,2,.3);}
    }
    for(let i=0;i<3;i++){
      const x=-139+i*15;ctx.fillStyle=['#3b4967','#704f64','#42696a'][i];ctx.fillRect(x,44,12,20);
      ctx.fillStyle=['#f0cc7f','#b2dcbd','#db9cce'][i];ctx.beginPath();ctx.arc(x+6,50,3,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#111c32';ctx.beginPath();ctx.moveTo(x,63);ctx.lineTo(x+4,54);ctx.lineTo(x+8,59);ctx.lineTo(x+12,55);ctx.lineTo(x+12,64);ctx.closePath();ctx.fill();
      ctx.fillStyle='#d2d0c7';ctx.fillRect(x+1,65,10,.5);
    }
    ctx.fillStyle='#223447';ctx.fillRect(-66,40,43,32);ctx.fillStyle='#0b1425';ctx.fillRect(-62,43,35,28);
    line([-45,44],[-45,70],'#76959b',.4);ctx.fillStyle='#c7b185';ctx.fillRect(-48,57,1,4);
    ctx.fillStyle='#152434';ctx.fillRect(-324,17,289,16);
    line([-324,17],[-35,17],rental,.6);line([-324,33],[-35,33],rental,.6);
    neon('VIDEO / GAME RENTAL',-180,29,13,rental,270);
    neon('VHS  ·  GAMES  ·  RETURNS',-180,39,4,'#ecc188',240);
    neon('OPEN',-45,48,5,'#edba7f',28);
    // Skateboard decks with trucks/wheels and a checker display sill.
    ctx.fillStyle='#2b1f36';ctx.fillRect(286,41,245,29);
    for(let i=0;i<9;i++){
      const x=304+i*24;ctx.save();ctx.translate(x,55);ctx.rotate((i%3-1)*.1);
      ctx.fillStyle=['#c37672','#7bc8ba','#ad95d4','#d9b473'][i%4];
      ctx.beginPath();ctx.roundRect(-4,-10,8,20,3);ctx.fill();
      ctx.fillStyle='#202238';ctx.fillRect(-3,-1,6,2);ctx.fillRect(-2.5,-7,5,.8);ctx.fillRect(-2.5,6,5,.8);
      for(const y of [-6,6]){ctx.fillStyle='#d2cabc';ctx.fillRect(-5,y,2,1.2);ctx.fillRect(3,y,2,1.2);}
      ctx.restore();
    }
    for(let i=0;i<10;i++){ctx.fillStyle=i%2?'#9da1a0':'#151b2a';ctx.fillRect(290+i*23,68,22,2);}
    ctx.fillStyle='#34283e';ctx.fillRect(224,40,43,32);ctx.fillStyle='#111727';ctx.fillRect(229,43,33,28);ctx.fillStyle='#c4a2bb';ctx.fillRect(251,57,1,4);
    ctx.fillStyle='#26182e';ctx.fillRect(234,17,285,16);line([234,17],[519,17],skate,.6);line([234,33],[519,33],skate,.6);
    neon('SKATE SHOP',377,30,15,skate,266);neon('DECKS  ·  TRUCKS  ·  WHEELS',377,39,4,'#a6d5df',240);
    // Floors above the shops, balconies, backlit glass and roller boxes.
    for (const [a,b,light,door] of [[-350,0,rental,-45],[200,550,skate,245]]) {
      const left = a < 0;
      for (let x=a+5; x<b-24; x+=24) {
        ctx.fillStyle='#080d19';ctx.fillRect(x,0,22,10);
        for (let i=0;i<3;i++) {
          ctx.fillStyle=hash(x,i)>.65 ? (hash(i,x)>.4?'#bc7952':'#738fa6') : '#253048';
          ctx.fillRect(x+1+i*7,0,6,9);
        }
        for (let i=0;i<5;i++) {
          ctx.fillStyle='#111024ad';ctx.fillRect(x,1+i*2,21,1);
        }
      }
      ctx.fillStyle='#030a15';ctx.fillRect(a,10,b-a,3);
      for(let x=a+12; x<b; x+=35) {
        ctx.fillStyle='#44516b';ctx.fillRect(x,1,2,12);
        ctx.fillStyle=light;ctx.fillRect(x-5,13,9,1);
        ctx.fillStyle=light+'35';ctx.fillRect(x-6,14,11,1);
      }
      const glass = left ? a+22 : a+86;
      const spill=ctx.createLinearGradient(0,41,0,71);
      spill.addColorStop(0,light+'99');spill.addColorStop(.22,light+'17');
      spill.addColorStop(.6,light+'03');spill.addColorStop(1,light+'55');
      ctx.fillStyle=spill;ctx.fillRect(glass,41,242,30);
      for(let x=glass; x<glass+240; x+=40) {
        ctx.fillStyle='#090c1b';ctx.fillRect(x,41,2,31);
        ctx.fillStyle=light+'99';ctx.fillRect(x+2,41,1,30);
        ctx.fillStyle='#ffe9c3';ctx.fillRect(x+6,42,29,1);
        for(let j=0;j<2;j++) line([x+21+j*5,44],[x+7+j*5,68],'#e4fcff1c',j?2:5);
      }
      for(let x=door-15;x<=door+15;x+=17){
        ctx.fillStyle=light+'42';ctx.fillRect(x,44,14,24);
        for(let i=0;i<6;i++){
          ctx.fillStyle=i%3?'#0b122b':'#ad725a';
          ctx.fillRect(x+1,51+i*3,12,2);
        }
      }
      neon('OPEN',door,49,5,'#ffbc7b',27);
      for(const x of [door-20,door+19]) {
        ctx.fillStyle=light;ctx.fillRect(x,42,1,28);
        ctx.fillStyle='#c28e5c';ctx.fillRect(x-2,72,4,1);
      }
      for(let y=0;y<3;y++){
        ctx.fillStyle=['#081120','#61708a','#212436'][y];
        ctx.fillRect(door-25-y*3,71+y*2,50+y*6,2);
      }
      // The wet curb recedes toward the two corners at the alley mouth.
      ctx.fillStyle='#0c1121';ctx.fillRect(a,76,b-a,24);
      for(let x=a;x<b;x+=19){
        ctx.fillStyle=hash(x,11)>.6?'#475269':'#323849';ctx.fillRect(x,76,Math.min(18,b-x),2);
        ctx.fillStyle=light+'ad';ctx.fillRect(x,76,Math.min(9,b-x),1);
      }
      for (const x of [a+12,b-16]) {
        // A glowing street lantern and a ribbed drainpipe.
        ctx.fillStyle='#080f1b';ctx.fillRect(x-2,0,5,75);
        ctx.fillStyle='#45506a';ctx.fillRect(x-1,0,1,74);
        for(let y=5;y<74;y+=15){ctx.fillStyle='#65708c';ctx.fillRect(x-2,y,4,1);}
        ctx.fillStyle='#080c13';ctx.fillRect(x-5,19,11,20);
        ctx.fillStyle='#ff894f';ctx.fillRect(x-4,21,9,16);
        ctx.fillStyle='#ffe398';ctx.fillRect(x-2,22,4,14);
        for(let y=23;y<37;y+=3){ctx.fillStyle='#8c274177';ctx.fillRect(x-4,y,9,1);}
      }
      // Cables, lit awning and eaves.
      for (let i=0;i<3;i++){
        ctx.strokeStyle='#050916';ctx.lineWidth=.9;ctx.beginPath();
        ctx.moveTo(a,-2+i*2);ctx.quadraticCurveTo(a+130,21+i*2,b,1-i*2);ctx.stroke();
      }
      ctx.fillStyle=light+'ac';ctx.fillRect(a+25,34,294,1);
      for(let x=a+26;x<b-30;x+=6){
        if(Math.abs(x-(a+174))<45) continue;
        ctx.fillStyle=hash(x,5)>.5?light+'50':'#feb17859';ctx.fillRect(x,36,4,3);
      }
      for(let i=0;i<1850;i++){
        const px=a+Math.floor(hash(i,a)*350), y=Math.floor(hash(i,b)*76);
        ctx.fillStyle=i%3?'#0305186b':light+'36';ctx.fillRect(px,y,1,1);
      }
    }
    // Short illuminated returns meet the original alley at right angles.
    ctx.fillStyle='#182039';ctx.beginPath();ctx.moveTo(-15,16);ctx.lineTo(0,22);ctx.lineTo(0,76);ctx.lineTo(-15,73);ctx.closePath();ctx.fill();
    ctx.fillStyle='#211a33';ctx.beginPath();ctx.moveTo(200,22);ctx.lineTo(215,16);ctx.lineTo(215,73);ctx.lineTo(200,76);ctx.closePath();ctx.fill();
    line([-15,16],[-15,73],'#57b7c2',.45);line([215,16],[215,73],'#c677bd',.45);
    ctx.save();ctx.translate(204,11);ctx.transform(1,-.16,0,1,0,0);ctx.fillStyle='#cf8cd0';ctx.font='700 4px monospace';ctx.fillText('Neon Rentals',0,0,73);ctx.restore();
    // Light wrapping around the recesses gives the alley two real corners.
    for (const [x,light] of [[-12,rental],[201,skate]]) {
      for(let y=25; y<72; y+=3){
        ctx.fillStyle=y%2 ? '#050919' : light+'42';
        ctx.fillRect(x,y,11,1);
      }
      ctx.fillStyle='#ffbd6a';ctx.fillRect(x+4,25,1,41);
      ctx.fillStyle=light;ctx.fillRect(x+7,46,2,17);
    }
    return wall;
  }

  let wall;
  return (ctx,w,h,t) => {
    wall ??= street();
    ctx.save();
    ctx.scale(w/COLS,h/ROWS);
    // Never draw across the original alley, including its overhead signs.
    ctx.beginPath();ctx.rect(0,0,SIDE,ROWS);ctx.rect(COLS-SIDE,0,SIDE,ROWS);ctx.clip();
    ctx.drawImage(wall,0,0);
    for (const x of [0,COLS-SIDE]) {
      const light=x?skate:rental;
      for(let y=78;y<100;y++){
        const depth=y-78;
        const shift=Math.round((1+depth*.18)*Math.sin(y*21+t*2.5));
        ctx.globalAlpha=.65-depth*.014;
        ctx.drawImage(wall,x,72-depth*2,350,2,x+shift,y,350,1);
        ctx.globalAlpha=.16+.24*hash(y,5);
        ctx.fillStyle=light;ctx.fillRect(x+32+hash(y,9)*250+shift,y,2+hash(y,12)*15,1);
      }
      for(let i=0;i<360;i++){
        const u=x+Math.floor(hash(i,x)*350);
        const y=Math.floor((hash(i,12)*104+t*(50+hash(i,79)*38))%104);
        ctx.fillStyle=i%3 ? light : '#ffce9b';
        ctx.globalAlpha=.09+hash(i,8)*.32;
        ctx.fillRect(u,y,1,1+Math.floor(hash(i,29)*4));
        const row=78+Math.floor(hash(i,49)*22);
        ctx.fillStyle=i%2 ? '#060814' : light;
        ctx.fillRect(u+Math.round(Math.sin(row+t*2+i)*3),row,1+Math.floor(hash(i,23)*6),1);
      }
    }
    ctx.restore();
  };
}

export const meta = {...city.meta, cols:COLS, rows:ROWS, halftone:true, fullSource:true,
  sourceColumns:{left:SIDE,width:city.meta.cols}};
export default function tokyo(options) {
  const alley = city.default(options), field = new Uint8Array(city.meta.cols*ROWS);
  const padding = ' '.repeat(SIDE);
  const render = (time,{color}={}) => {
    const lines = alley(time,{color:field}).split('\n');
    for (let y=0;y<ROWS;y++) {
      const start=y*city.meta.cols;
      color?.set(field.subarray(start,start+city.meta.cols),y*COLS+SIDE);
      lines[y]=padding+lines[y]+padding;
    }
    return lines.join('\n');
  };
  render.paint=shopEnds({options});
  return render;
}
