// Shared curtain field for the native picture, authored ends and reflections.
// Adapted from ascii.rest's MIT aurora-fjord (see artwork/LICENSE).
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=(a,b,v)=>{const u=clamp((v-a)/(b-a));return u*u*(3-2*u);};
function hash(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}
function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y),u=smooth(0,1,x-ix),v=smooth(0,1,y-iy);return hash(ix,iy)*(1-u)*(1-v)+hash(ix+1,iy)*u*(1-v)+hash(ix,iy+1)*(1-u)*v+hash(ix+1,iy+1)*u*v;}
function fbm(x,y,n){let sum=0,total=0,a=.5;for(let i=0;i<n;i++){sum+=a*noise(x,y);total+=a;a*=.5;x*=2;y*=2;}return sum/total;}
export function createFjordLight(min=-80,max=280){
  const columns=Array.from({length:max-min+1},()=>({}));
  const rayMin=min-60,rayMax=max+65,size=(rayMax-rayMin)*4+2,A=new Float32Array(size),B=new Float32Array(size);
  const ray=(array,x)=>{const p=(x-rayMin)*4,i=Math.max(0,Math.min(size-2,Math.floor(p))),f=p-Math.floor(p);return array[i]*(1-f)+array[i+1]*f;};
  let time=-1;
  const column=x=>columns[Math.max(0,Math.min(columns.length-1,Math.round(x)-min))];
  function update(t){
    if(time===t)return;time=t;
    for(let i=0;i<size;i++){const x=rayMin+i/4;A[i]=.14+Math.pow(fbm(x*.6+t*.35,t*.12,3),2.4)*2.5;B[i]=.1+Math.pow(fbm(x*.45-t*.2,5+t*.1,3),2.2)*2;}
    for(let x=min;x<=max;x++){
      const u=x/200,wide=(x-min)/(max-min),c=column(x);
      c.base=5+40*Math.pow(Math.sin(clamp(u/.6)*Math.PI/2),1.5)-13*smooth(.6,.95,u)
        +2.6*Math.sin(x*.07-t*.55)+1.4*Math.sin(x*.17+t*.9+1.3)+2.2*Math.sin(x*.22+t*1.2)+4*(fbm(x*.015+t*.03,4.2,2)-.5)
        +(x<0?25*(1-Math.exp(x/28)):0);
      c.height=11+8*fbm(x*.03-t*.05,1.7,2);
      c.envelope=(.35+.65*smooth(0,.2,wide)*smooth(1,.8,wide))*(.4+.8*fbm(x*.022-t*.07,8.8,3));
      c.behind=14+4*Math.sin(x*.035+t*.3+2)+1.6*Math.sin(x*.11-t*.7);
      c.rear=(.18+.82*smooth(.32,.7,wide))*(.25+.5*fbm(x*.03+t*.05,3.3,2));
    }
  }
  function at(x,y){
    const c=column(x),v=clamp(y/62),d=c.base-y,up=clamp(d/(c.height*1.6));
    let r=.025+.03*v*v,g=.04+.07*v*v,b=.1+.11*v*v;
    if(d>-4&&d<46){
      const lean=ray(A,x+d*.22),profile=d<0?Math.exp(-d*d*.9):(1-Math.exp(-(d+.4)*1.1))*Math.exp(-d/c.height);
      const band=d<0?Math.exp(-d*d):Math.exp(-d/3),bend=Math.abs(column(x+1).base-column(x-1).base);
      const a=(profile*lean+.3*band*(.55+.45*Math.min(1.4,lean)))*c.envelope*(1.15+.35*bend);
      const green=1-smooth(0,.5,up),violet=smooth(.4,.9,up),teal=1-green-violet;
      r+=a*(.18*green+.06*teal+.42*violet);g+=a*(green+.78*teal+.16*violet);b+=a*(.48*green+.7*teal+.75*violet);
      const hem=Math.exp(-((d+.6)**2)*1.2)*smooth(.3,.8,a)*.8*(.45+.55*Math.min(1,lean));r+=hem*.95;g*=1-.55*Math.min(1,hem*1.6);b+=hem*.4;
    }
    const db=c.behind-y;
    if(db>-3&&db<30){const profile=db<0?Math.exp(-db*db):(1-Math.exp(-(db+.4)))*Math.exp(-db/9),a=profile*ray(B,x+db*.18)*c.rear*.85*smooth(0,8,y),u=clamp(db/12);r+=a*(.1+.4*u);g+=a*(.75-.5*u);b+=a*(.7+.2*u);}
    const glow=c.envelope*(y>c.base?Math.exp(-(y-c.base)/6)*.1:Math.exp((y-c.base)/8)*.18);r+=glow*.12;g+=glow*.62;b+=glow*.52;
    return[r,g,b];
  }
  return{update,column,at};
}
