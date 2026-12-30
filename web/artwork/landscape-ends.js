import { hash } from './scenic-details.js';

function path(ctx, points, color, width = 0.55) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
}
export function orbitEnds({cols,rows}) {
  return (ctx,w,h,t) => {
    ctx.save();
    ctx.scale(w/cols,h/rows);
    ctx.fillStyle='#657086';
    for(let i=0;i<12;i++) {
      const px=cols-71+hash(i,4)*68, py=4+hash(i,5)*34;
      ctx.fillRect(px+Math.sin(t*.025+i)*.6,py,.45,.5);
    }
    // Drift over the entire limb, with the wrap beyond both screen edges.
    const x=(t*1.25+41)%(cols+34)-17;
    ctx.translate(x,12+5*Math.sin(x*.047));
    ctx.rotate(-.23+.08*Math.sin(t*.22));
    ctx.fillStyle='#868387'; ctx.fillRect(-9,0,18,.6);
    for(const a of [-10,3]) {
      ctx.fillStyle='#7b8891';ctx.fillRect(a,-2,7,4);
      ctx.fillStyle='#193762';
      for(let i=0;i<3;i++) for(let y of [-1.7,.2])ctx.fillRect(a+.25+2.25*i,y,2,1.6);
      ctx.fillStyle='#ffbe75';ctx.fillRect(a,-2,7,.38);
    }
    ctx.fillStyle='#535869';ctx.fillRect(-2,-2,4,5);
    ctx.fillStyle='#c5c6b5';ctx.fillRect(-2,-2,1,4);
    path(ctx,[[-2,-3],[0,-2],[2,-3]],'#fff1ca',.7);
    if(t%3<.35) {ctx.fillStyle='#ffa24f';ctx.fillRect(-.5,-3.8,1,.9);}
    ctx.restore();
  };
}
