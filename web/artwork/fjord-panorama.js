import * as fjord from './aurora-fjord.js';
import { panorama } from './scenic-panorama.js';
import { cachedOverlay, noise, hash, surface } from './scenic-details.js';

function fjordEnds(c){
  const field=surface(c.cols,c.rows),ink=field.getContext('2d'),image=ink.createImageData(c.cols,c.rows);
  const columns=Array.from({length:c.cols},(_,i)=>{
    const x=i-c.left,side=x<0||x>=200,terrain=fjord.terrain(x);
    return{x,side,terrain};
  });
  function land(x,y,terrain){
    const depth=y-terrain.top,g=noise(x*.3,y*.28),snow=depth<2.5+g*7;
    const v=snow?.27+hash(x,y)*.16:.055+g*.085;
    return[v*.78,v*.95,v*1.3];
  }
  const foreground=cachedOverlay(ctx=>{
    ctx.scale(1854/c.cols,206/c.rows);ctx.translate(c.left,-c.top);
    for(const x of [-73,-64,-14,229,247,269]){
      const base=61,h=6+hash(x,9)*5;ctx.fillStyle='#10272d';
      ctx.beginPath();ctx.moveTo(x,base-h);ctx.lineTo(x-2.2,base-1);ctx.lineTo(x+2.2,base-1);ctx.closePath();ctx.fill();
      ctx.fillStyle='#638e97';ctx.fillRect(x-.4,base-h+.7,.7,.35);
    }
    ctx.fillStyle='#283e48';ctx.fillRect(-54,62,24,1.2);ctx.fillRect(-51,63,1,6);ctx.fillRect(-33,63,1,5);
    ctx.fillStyle='#738f94';ctx.fillRect(-54,61.8,24,.3);
  });
  return{
    sample(x,y){const terrain=fjord.terrain(x);return y<terrain.top?[.025,.05,.1]:y<62?land(x,y,terrain):[.025,.055,.085];},
    paint(ctx,w,h,t){
      const light=c.frame.light;light.update(t);
      for(let y=0;y<c.rows;y++)for(let i=0;i<c.cols;i++){
        const col=columns[i],at=(y*c.cols+i)*4;if(!col.side){image.data[at+3]=0;continue;}
        const worldY=y+c.top;
        let rgb;
        if(worldY<col.terrain.top)rgb=light.at(col.x,worldY);
        else if(worldY<62){rgb=land(col.x,worldY,col.terrain);const glow=light.column(col.x).envelope;rgb=rgb.map((v,k)=>v+glow*[.008,.025,.019][k]);}
        else{
          const ry=123-worldY-Math.round(.4*Math.sin(worldY*.9+t*.6)),sx=col.x+Math.sin(worldY*1.3+t*1.6)*.8;
          rgb=ry<col.terrain.top?light.at(sx,ry):land(sx,ry,col.terrain);
          const ripple=.45+.14*Math.sin(worldY*1.4+t*.7+col.x*.15);rgb=rgb.map((v,k)=>v*ripple+[.012,.022,.035][k]);
        }
        const display=c.frame.shade(rgb,col.x,worldY,worldY>=62?.07:worldY<col.terrain.top?.1:.05);
        for(let ch=0;ch<3;ch++)image.data[at+ch]=Math.max(0,Math.min(255,display[ch]*255));image.data[at+3]=255;
      }
      ink.putImageData(image,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(field,0,0,w,h);foreground(ctx,w,h);
    },
  };
}
const scene=panorama(fjord,{kind:'fjord',top:18,rows:59,makeEnds:fjordEnds});
export const meta=scene.meta;
export default scene.default;
