// Session events arrive over the existing control connection. No polling clock.
const TAGS=Object.freeze({follow:'FOLLOW',sub:'SUB',resub:'RESUB',gift:'GIFT',bits:'BITS',redemption:'REDEEM',raid:'RAID',faceoff:'DUEL'});
const KINDS=new Set(Object.keys(TAGS));
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
function clip(value,limit){
 const text=String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/gu,' ').trim();
 const parts=segmenter?Array.from(segmenter.segment(text),s=>s.segment):Array.from(text);
 return parts.length>limit?parts.slice(0,limit-1).join('')+'…':text;
}
function normalize(value){
 if(!value||typeof value.id!=='string'||!value.id||value.id.length>256||!KINDS.has(value.kind)
  ||!Number.isSafeInteger(value.sequence)||value.sequence<1||!Number.isFinite(value.received_at)||value.received_at<0||value.received_at>8.64e15)return null;
 return{id:value.id,sequence:value.sequence,received_at:value.received_at,kind:value.kind,actor:clip(value.actor||'Anonymous',80),
  amount:Number.isSafeInteger(value.amount)&&value.amount>=0?value.amount:null,detail:clip(value.detail,120)};
}
function row(event){
 const at=new Date(event.received_at),time=[at.getHours(),at.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
 const n=event.amount;
 const extra=(event.kind==='redemption'||event.kind==='faceoff')?event.detail:n===null?'':event.kind==='resub'?`${n} months`:event.kind==='gift'?`${n} subs`:event.kind==='bits'?`+${n} bits`:event.kind==='raid'?`${n} raiders`:'';
 return{time,tag:TAGS[event.kind],text:clip(event.actor+(extra?' · '+extra:''),78),actor:event.actor,detail:extra,sequence:event.sequence};
}
export function createActivityFeed(){
 let events=[],view={status:'waiting',rows:[]};
 return{
  update(data={}){
   if(!data||typeof data!=='object')return false;
   const snapshot=Array.isArray(data.entries);
   const incoming=(snapshot?data.entries.slice(-20):[data.event]).map(normalize).filter(Boolean);
   if(!snapshot&&!incoming.length)return false;
   const merged=new Map((snapshot?events.filter(e=>e.kind==='faceoff'):events).map(event=>[event.id,event]));
   for(const event of incoming)if(!merged.has(event.id))merged.set(event.id,event);
   const next=[...merged.values()].sort((a,b)=>a.received_at-b.received_at||a.sequence-b.sequence).slice(-20);
   const status=data.preview===true?'preview':'ok';
   if(status===view.status&&JSON.stringify(next)===JSON.stringify(events))return false;
   events=next;view={status,rows:events.slice(-3).reverse().map(row)};return true;
  },
  reset(){events=[];view={status:'waiting',rows:[]};},
  snapshot(){return view;},
 };
}
