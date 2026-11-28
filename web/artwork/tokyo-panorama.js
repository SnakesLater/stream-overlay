import * as city from 'ascii.rest/pieces/tokyo-rain';
import { panorama } from './scenic-panorama.js';
import { cachedOverlay, hash, noise } from './scenic-details.js';

const SIDE=350,COLS=900,ROWS=100;
function shopEnds(){
  const overlay=cachedOverlay(ctx=>{
    ctx.scale(1854/COLS,206/ROWS);ctx.translate(SIDE,0);
    const line=(a,b,color,width=.5)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();};
    function neon(text,x,y,size,color,width){
      ctx.save();ctx.font=`700 ${size}px monospace`;ctx.textAlign='center';ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=2;
      ctx.fillText(text,x,y,width);ctx.restore();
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
    line([-324,17],[-35,17],'#51c9d4',.6);line([-324,33],[-35,33],'#51c9d4',.6);
    neon('VIDEO / GAME RENTAL',-180,29,13,'#8ef3ec',270);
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
    ctx.fillStyle='#26182e';ctx.fillRect(234,17,285,16);line([234,17],[519,17],'#c854b3',.6);line([234,33],[519,33],'#c854b3',.6);
    neon('SKATE SHOP',377,30,15,'#ff9fe0',266);neon('DECKS  ·  TRUCKS  ·  WHEELS',377,39,4,'#a6d5df',240);
    // Short illuminated returns meet the original alley at right angles.
    ctx.fillStyle='#182039';ctx.beginPath();ctx.moveTo(-15,16);ctx.lineTo(0,22);ctx.lineTo(0,76);ctx.lineTo(-15,73);ctx.closePath();ctx.fill();
    ctx.fillStyle='#211a33';ctx.beginPath();ctx.moveTo(200,22);ctx.lineTo(215,16);ctx.lineTo(215,73);ctx.lineTo(200,76);ctx.closePath();ctx.fill();
    line([-15,16],[-15,73],'#57b7c2',.45);line([215,16],[215,73],'#c677bd',.45);
    ctx.save();ctx.translate(204,11);ctx.transform(1,-.16,0,1,0,0);ctx.fillStyle='#cf8cd0';ctx.font='700 4px monospace';ctx.fillText('Neon Rentals',0,0,73);ctx.restore();
  });
  return{
    sample(x,y){
      const grain=noise(x*.4,y*.5),side=x<0?0:1;
      if(y<76)return[.025+grain*.02,.028+grain*.02,.06+grain*.035];
      const center=side?377:-180,spread=Math.exp(-Math.abs(x-center)/160),ripple=.3+.7*hash(x,y);
      return[.025+grain*.025+spread*ripple*(side?.14:.035),.04+grain*.025+spread*ripple*(side?.025:.11),.075+grain*.04+spread*ripple*.13];
    },
    paint(ctx,w,h,t){overlay(ctx,w,h);ctx.save();ctx.scale(w/COLS,h/ROWS);ctx.translate(SIDE,0);ctx.globalAlpha=.22;ctx.fillStyle='#8bb6cb';
      for(let i=0;i<19;i++){const side=i%2,x=side?208+hash(i,9)*330:-345+hash(i,9)*330,y=80+((hash(i,3)*20+t*.3)%20);ctx.fillRect(x+Math.sin(t*.8+i)*.5,y,2+hash(i,5)*8,.2);}
      ctx.restore();},
  };
}
const scene=panorama(city,{kind:'city',top:0,rows:ROWS,capColumns:SIDE,makeEnds:shopEnds});
export const meta={...scene.meta,fullSource:true};
export default scene.default;
