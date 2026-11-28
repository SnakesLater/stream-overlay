import cassette from'./artwork/cassette-console.js';
import{normalizeConsoleTelemetry,localConsoleActivity}from'./console-adapters.js';
import{createConsoleDemo}from'./console-demo-source.js';
const canvas=document.querySelector('canvas'),frame=cassette({seed:17}),motion=matchMedia('(prefers-reduced-motion: reduce)');
let data={readings:[],status:'warming'},feed=localConsoleActivity(),manual=false,elapsed=0,last=performance.now(),job=null;
const at=Date.now();
for(const[kind,actor,amount,delay]of[['follow','NeonFern',null,180000],['gift','TheNightShift',5,120000],['raid','MidnightArcade',42,60000]])feed.push({kind,actor,amount,received_at:at-delay});
function paint(){frame.paint(canvas.getContext('2d'),canvas.width,canvas.height,elapsed);}
function update(received=false){frame.update({...data,activity:{...feed.snapshot(),received},reduced:motion.matches});if(!document.hidden)paint();}
function animate(now){job=null;if(document.hidden||motion.matches)return;if(now-last>=1000/30){elapsed+=Math.min(.1,(now-last)/1000);last=now;paint();}job=requestAnimationFrame(animate);}
function resize(){
 document.getElementById('stage').style.setProperty('--scale',Math.min(innerWidth/1920,innerHeight/1080));
 canvas.width=Math.round(1854*devicePixelRatio);canvas.height=Math.round(206*devicePixelRatio);update();
}
const demo=createConsoleDemo({onTelemetry:sample=>{data=sample;update();},onEvent:event=>{feed.push(event);update(true);}});
window.updateTelemetry=sample=>{
 if(sample===null){manual=false;demo.setActive(!document.hidden);return true;}
 const next=normalizeConsoleTelemetry(sample);if(!next)return false;
 manual=true;demo.setActive(false);data={...next,stream:data.stream};update();return true;
};
window.pushTwitchEvent=event=>{if(event===null)feed=localConsoleActivity();else if(!feed.push(event))return false;update(event!==null);return true;};
function visibility(){cancelAnimationFrame(job);job=null;last=performance.now();demo.setActive(!manual&&!document.hidden);if(!document.hidden){update();if(!motion.matches)job=requestAnimationFrame(animate);}}
document.addEventListener('visibilitychange',visibility);motion.addEventListener('change',visibility);window.addEventListener('resize',resize);
window.addEventListener('beforeunload',()=>{demo.destroy();cancelAnimationFrame(job);});
resize();visibility();
