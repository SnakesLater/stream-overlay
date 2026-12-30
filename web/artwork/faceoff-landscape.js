import ARENAS from './faceoff-arenas.json' with { type: 'json' };
import { scenes } from '../art-scenes.js';
import { createScenicRenderer } from '../scenic-renderer.js';
import { ART_VIEW } from '../panel-layout.js';
import { surface, hash } from './scenic-details.js';

const { width: W, height: H } = ART_VIEW;
export { ARENAS };

// Arena-specific additions stay off the original landscape panels.
function stageDetails(ctx, name) {
  function bar(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  if (name === 'edge-orbit') {
    // Two cantilevered docking platforms leave the planetary limb visible.
    for (const side of [0,1]) {
      ctx.save();
      if (side) { ctx.translate(W,0); ctx.scale(-1,1); }
      bar(0,171,614,35,'#0d1522');
      bar(0,171,614,3,'#8398ad');
      bar(0,184,614,3,'#47596e');
      for (let x=0;x<610;x+=76) {
        bar(x,174,2,30,'#030914');
        bar(x+12,194,42,4,'#85ecff');
        bar(x+56,194,6,4,'#43879e');
      }
      for (let j=0;j<4;j++) bar(614+j*7,171,5,12,'#ffad54');
      ctx.restore();
    }
  } else if (name === 'caldera-prism') {
    for (let x=0;x<W;x+=6) {
      const y=171+Math.floor(5*hash(x,5)+3*Math.sin(x/24));
      bar(x,y,6,H-y,'#110f19');
      bar(x,y,6,2,'#ec6137');
      bar(x,189+Math.floor(Math.sin(x/14)*3),6,2,hash(x,1)>.7?'#ff993e':'#722526');
    }
  } else {
    const ice=name==='aurora-fjord';
    bar(0,171,W,35,ice?'#213a4a':'#090e1abf');
    bar(0,171,W,2,ice?'#bbeffe':'#72839b');
    for (let j=0;j<180;j++) {
      const x=Math.floor(hash(j,5)*W), y=174+Math.floor(hash(j,2)*31);
      bar(x,y,4+Math.floor(hash(j,3)*54),2,ice?'#93e2eb53':j%2?'#f463ab63':'#41d9ff60');
    }
    if (!ice) {
      // The HUD cuts through the two shop names. Cap the storefronts
      // with matching neon awnings, leaving the center alley untouched.
      for (const [x,light] of [[0,'#58cfcf'],[W-690,'#f463ab']]) {
        bar(x,34,690,39,'#0c1525');
        bar(x,66,690,2,light);
        for (let j=0;j<23;j++) bar(x+j*30,54,25,7,light+'55');
      }
      for (let x=0;x<W;x+=115) bar(x,189,63,3,'#ffc670ad');
    }
  }
}

// The faceoff clock drives both the fighters and the scenery. Cache the last
// painted frame at the normal landscape cadence, without a second timer.
export function faceoffLandscape(name) {
  if (!ARENAS.includes(name) || name === 'sunset-canyon') return null;
  const scene = scenes.find(s => s.meta.name.replaceAll(' ','-') === name || s.meta.aliases?.includes(name));
  if (!scene) return null;
  let canvas, renderer, last=-1;
  return (ctx, seconds, still) => {
    if (!canvas) {
      canvas=surface(W,H);
      renderer=createScenicRenderer(canvas,scene,{width:W,height:H});
    }
    const frame=still ? Math.max(0,last) : Math.floor(Math.max(0,seconds)*12);
    if (frame!==last) {
      renderer.render(frame/12);
      const ink=canvas.getContext('2d');
      ink.save();
      // Subdue neon signs and ice highlights behind the HUD and beams.
      ink.fillStyle=name==='tokyo-rain'?'#050b204d':'#050b2029';
      ink.fillRect(0,0,W,H);
      stageDetails(ink,name);
      ink.restore();
      last=frame;
    }
    ctx.drawImage(canvas,0,0);
  };
}
