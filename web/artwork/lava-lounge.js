import * as lava from './lava-wall.ts';
import { panorama } from './scenic-panorama.js';
import { cachedOverlay, surface } from './scenic-details.js';
import { loungePlan, loungeFrame, LOUNGE_SECONDS } from './lounge-dialogue.js';

function lounge(c){
  const plan=c.options.plan||loungePlan(c.options),bubbles=new Map();let fired=false;
  const counter=cachedOverlay(ctx=>{
    ctx.fillStyle='#342126';ctx.fillRect(0,184,1854,22);ctx.fillStyle='#886153';ctx.fillRect(0,183,1854,3);
    ctx.fillStyle='#bf8f66';ctx.fillRect(0,183,1854,.7);
    for(let x=4;x<1854;x+=31){ctx.fillStyle='#231a22';ctx.fillRect(x,188,1,18);ctx.fillStyle='#51322e';ctx.fillRect(x+4,193,23,1);}
  });
  const sign=cachedOverlay(ctx=>{
    ctx.fillStyle='#171126';ctx.fillRect(1420,49,315,63);ctx.strokeStyle='#df68b6';ctx.lineWidth=1.5;ctx.strokeRect(1420,49,315,63);
    ctx.textAlign='center';ctx.font='700 23px monospace';ctx.shadowColor='#aa40b2';ctx.shadowBlur=5;ctx.fillStyle='#f3a0d7';
    ctx.fillText('L^v^ fL0oR',1577,75);ctx.fillStyle='#78d7d4';ctx.shadowColor='#2fa1ad';ctx.fillText('V@?3 S#0r3',1577,102);ctx.shadowBlur=0;
  },{x:1416,y:45,width:323,height:71});
  function person(ctx,index,state,t){
    const x=index?1720:132,flip=index?-1:1,shake=state.speaker===index&&state.shake?Math.sin(t*3)*2:0;
    ctx.save();ctx.translate(x,0);ctx.scale(flip,1);
    // Pixel-edged hood, jacket, face and a restrained nod/drink pose.
    ctx.fillStyle='#12121d';ctx.fillRect(-41,137,82,47);ctx.fillRect(-35,126,67,30);ctx.fillRect(-26,108,47,29);
    ctx.fillStyle=index?'#46333f':'#2c3c45';ctx.fillRect(-31,140,12,42);ctx.fillRect(19,141,11,40);
    ctx.fillStyle='#64524b';ctx.fillRect(-17+shake,114,30,25);ctx.fillStyle='#a08068';ctx.fillRect(-11+shake,116,23,21);
    ctx.fillStyle='#151721';ctx.fillRect(-21+shake,108,40,9);ctx.fillRect(-24+shake,114,8,20);
    const front=state.speaker===index&&state.front;
    ctx.fillStyle='#171922';ctx.fillRect((front?-8:0)+shake,122,4,3);ctx.fillRect((front?6:10)+shake,122,4,3);
    ctx.fillStyle='#8c7390';ctx.fillRect(-9+shake,120,26,1);
    ctx.fillStyle='#3c2a2e';ctx.fillRect(7+shake,132,7,2);
    ctx.fillStyle='#886d59';ctx.fillRect(24,159,18,7);ctx.fillRect(-28,159,12,7);
    const lift=Math.max(0,Math.sin(t*.55+index*2))> .93?7:0;
    ctx.fillStyle='#c2a58c';ctx.fillRect(-30,160-lift,12,15);ctx.fillStyle='#9a663b';ctx.fillRect(-28,164-lift,8,8);ctx.fillStyle='#e4cab0';ctx.fillRect(-28,160-lift,8,2);
    ctx.fillStyle='#6a7d81';ctx.fillRect(33,150,4,13);ctx.fillStyle='#bbcfcb';ctx.fillRect(33,149,4,2);
    const puff=(t+index*3)%9;
    if(puff>2&&puff<5){ctx.fillStyle='#abc2c4';ctx.globalAlpha=.15*(1-(puff-2)/3);for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(27+(puff-2)*8+i*7,137-(puff-2)*10-i*5,3+i*2,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;}
    ctx.restore();
    if(state.speaker===index&&state.exclamation){ctx.fillStyle='#ffd57c';ctx.font='700 39px monospace';ctx.textAlign='center';ctx.fillText('!',x,102);}
  }
  function cat(ctx,t){
    ctx.save();ctx.translate(1242,146);const blink=t%6<.16;
    ctx.fillStyle='#302a35';ctx.fillRect(-27,9,54,30);ctx.fillRect(-22,-12,44,28);
    ctx.beginPath();ctx.moveTo(-22,-10);ctx.lineTo(-20,-23);ctx.lineTo(-7,-12);ctx.lineTo(10,-12);ctx.lineTo(23,-23);ctx.lineTo(22,-8);ctx.closePath();ctx.fill();
    ctx.fillStyle='#a08b85';ctx.fillRect(-18,-13,5,5);ctx.fillRect(14,-13,5,5);
    ctx.fillStyle='#b3d583';ctx.fillRect(-14,-3,9,blink?1:4);ctx.fillRect(6,-3,9,blink?1:4);
    if(!blink){ctx.fillStyle='#11151c';ctx.fillRect(-10,-3,2,4);ctx.fillRect(9,-3,2,4);}
    ctx.fillStyle='#c895a3';ctx.fillRect(-1,5,3,2);ctx.fillStyle='#8f8184';ctx.fillRect(-24,6,14,1);ctx.fillRect(12,6,14,1);
    ctx.fillStyle='#c1b4aa';ctx.fillRect(-17,31,11,8);ctx.fillRect(8,31,11,8);ctx.fillStyle='#413340';
    ctx.strokeStyle='#413340';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(20,27);ctx.quadraticCurveTo(54,28+Math.sin(t*.8)*3,47,8);ctx.stroke();ctx.restore();
  }
  function bubble(text,speaker){
    const key=speaker+'/'+text;if(bubbles.has(key))return bubbles.get(key);
    const lines=[];for(const word of text.split(' ')){const i=lines.length-1;if(i<0||lines[i].length+word.length+1>40)lines.push(word);else lines[i]+=' '+word;}
    const canvas=surface(570,lines.length*25+18),ink=canvas.getContext('2d');ink.fillStyle='#16151fe8';ink.fillRect(0,0,canvas.width,canvas.height);
    ink.strokeStyle=speaker?'#c595c2':'#85c6c2';ink.lineWidth=1.5;ink.strokeRect(1,1,canvas.width-2,canvas.height-2);
    ink.font='20px monospace';ink.fillStyle='#f1e0c9';ink.textAlign='center';lines.forEach((line,i)=>ink.fillText(line,285,26+i*25));
    if(bubbles.size>=8)bubbles.delete(bubbles.keys().next().value);bubbles.set(key,canvas);return canvas;
  }
  return{sample:()=>undefined,seam:6,
    paint(ctx,w,h,t){
      const state=loungeFrame(plan,t);sign(ctx,w,h);ctx.save();ctx.scale(w/1854,h/206);
      person(ctx,0,state,t);person(ctx,1,state,t);cat(ctx,t);ctx.restore();counter(ctx,w,h);
      if(state.text){const image=bubble(state.text,state.speaker);ctx.save();ctx.scale(w/1854,h/206);ctx.drawImage(image,state.speaker?1205:52,4);ctx.restore();}
    },
    events(t){if(!fired&&t>=32&&t<33&&plan.reaction!=='normal'){fired=true;return[{cue:'lounge',remainingMs:(33-t)*1000}];}return[];},
  };
}
const source={...lava,default:options=>lava.default({...options,lounge:true})};
const scene=panorama(source,{kind:'lava',top:28,rows:72,makeEnds:lounge});
export const meta={...scene.meta,aliases:['lava-lounge'],lounge:true,seconds:LOUNGE_SECONDS};
export default scene.default;
