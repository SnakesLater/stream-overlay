import { random } from './scenic-details.js';
export const LOUNGE_SECONDS=72;
export const LOUNGE_RARITY=.05;
export const LOUNGE_COOLDOWN=3; // At least three intervening lava appearances.
const FIRST=['Neon','Mango','Cosmic','Velvet','Electric','Midnight','Forbidden','Quantum'];
const MIDDLE=['Pickle','USB-C','Garlic','Bubblegum','Wasabi','Printer Ink','Coconut','Mushroom'];
const LAST=['Cheesecake','Aftershave','Custard','Espresso','Soda','Noodles','Sorbet','Lasagna'];
export function loungePlan({seed=0,reaction,allowRare=true}={}){
  const rng=random(seed),pick=list=>list[Math.floor(rng()*list.length)];
  const flavor=[pick(FIRST),pick(MIDDLE),pick(LAST)].join(' '),starter=Math.floor(rng()*2);
  const selected=['enthusiastic','disapproving'].includes(reaction)?reaction:allowRare&&rng()<LOUNGE_RARITY?(rng()<.5?'enthusiastic':'disapproving'):'normal';
  return{seed,flavor,starter,responder:1-starter,reaction:selected};
}
export function loungeFrame(plan,time){
  const base={phase:'idle',text:'',speaker:null,exclamation:false,front:false,shake:false};
  if(time<18||time>=52)return base;
  if(time<24)return{...base,phase:'question',text:'What flavor are you vaping?',speaker:plan.starter};
  if(time<32)return{...base,phase:'answer',text:plan.flavor,speaker:plan.responder};
  if(plan.reaction==='normal')return base;
  if(time<33)return{...base,phase:'exclamation',speaker:plan.starter,exclamation:true,front:plan.reaction==='disapproving'};
  // The patron who asked the question reacts to the other's flavor.
  if(plan.reaction==='enthusiastic'){
    if(time<39)return{...base,phase:'enthusiastic',text:'fuck yeah, dude. Vape Nation!',speaker:plan.starter};
    if(time<44)return{...base,phase:'reply',text:'VAPE NAYSH!',speaker:plan.responder};
    return base;
  }
  if(time<41)return{...base,phase:'repeat',text:plan.flavor.slice(0,Math.min(plan.flavor.length,Math.ceil((time-33)/8*plan.flavor.length))),speaker:plan.starter,front:true,shake:true};
  if(time<46)return{...base,phase:'ellipsis',text:'.'.repeat(Math.min(3,1+Math.floor((time-41)/1.5))),speaker:plan.starter,front:time<44};
  return{...base,phase:'disapproving',text:'What the fu-... Why?...',speaker:plan.starter};
}
