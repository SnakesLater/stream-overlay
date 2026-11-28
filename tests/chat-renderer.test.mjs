import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const source=readFileSync(new URL('../web/chat-renderer.js',import.meta.url),'utf8').replace('export function','function');
function chat() {
  let now=0,sequence=0;const jobs=new Map();
  class Node {
    constructor(tag='',text='') {this.tag=tag;this.data=text;this.children=[];this.style={};this.hidden=false;this.parentNode=null;
      const classes=new Set();this.classList={add:key=>classes.add(key),remove:key=>classes.delete(key),contains:key=>classes.has(key),toggle:(key,on)=>{const add=on??!classes.has(key);add?classes.add(key):classes.delete(key);return add;}};
    }
    set textContent(text) {this.children=[];this.data=String(text);}
    get textContent() {return this.data+this.children.map(node=>node.textContent).join('');}
    append(node) {node.remove();node.parentNode=this;this.children.push(node);}
    insertBefore(node,before) {node.remove();node.parentNode=this;this.children.splice(this.children.indexOf(before),0,node);}
    remove() {if(!this.parentNode)return;const nodes=this.parentNode.children;nodes.splice(nodes.indexOf(this),1);this.parentNode=null;}
    get isConnected() {return !!this.parentNode;}
    setAttribute() {} removeAttribute() {} addEventListener() {}
    getBoundingClientRect() {return {height:34};}
    get scrollHeight() {return this.children.length*34;}
  }
  const document={hidden:false,createElement:tag=>new Node(tag),createTextNode:text=>new Node('',text)};
  const log=new Node('div');log.ownerDocument=document;
  const motion={matches:false,addEventListener() {},removeEventListener() {}};
  const DateClock={now:()=>now};
  const context=vm.createContext({Intl,Date:DateClock,performance:{now:()=>now},matchMedia:()=>motion,
    setTimeout:(fn,delay)=>{const id=++sequence;jobs.set(id,{fn,at:now+delay});return id;},clearTimeout:id=>jobs.delete(id)});
  const api=vm.runInContext(source+';mountChat',context)(log);
  function advance(ms) {
    const end=now+ms;
    for(let safety=0;;safety++) {
      const due=[...jobs].filter(([,job])=>job.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
      if(!due)break;assert.ok(safety<20000,'bounded timers');
      const [id,job]=due;jobs.delete(id);now=job.at;job.fn();
    }now=end;
  }
  const rows=()=>log.children.filter(node=>node.className==='chat-row');
  return {api,log,motion,advance,rows,jobs,prompt:()=>log.children.find(node=>node.className==='chat-prompt')};
}

test('one cursor follows typing, then sits below the newest complete message',()=>{
  const c=chat();assert.equal(c.prompt().textContent,'▌');
  c.api.append({user:'Viewer',text:'Hello chat'});
  assert.equal(c.prompt().hidden,true);assert.equal(c.rows()[0].textContent,'Viewer: ▌');
  c.advance(1000);assert.equal(c.rows()[0].textContent,'Viewer: Hello chat');
  assert.equal(c.prompt().hidden,false);assert.equal(c.prompt().textContent,'▌');
  assert.equal(c.jobs.size,2,'only the slow blink and expiry deadline stay scheduled');
});

test('five-minute retention has no early fade, then frees the chat area',()=>{
  const c=chat();c.api.append({text:'Stay while I play'});c.advance(299999);
  assert.equal(c.rows().length,1);assert.equal(c.rows()[0].classList.contains('chat-expired'),false);
  c.advance(1);assert.equal(c.rows()[0].classList.contains('chat-expired'),true);
  c.advance(800);assert.equal(c.rows().length,0);assert.equal(c.prompt().textContent,'▌');
});

test('a burst finishes prior text without queuing reveals and retains the history cap',()=>{
  const c=chat();c.api.append({text:'First full message'});c.advance(32);
  c.api.append({text:'Second'});assert.equal(c.rows()[0].textContent,'anon: First full message');
  for(let i=0;i<100;i++)c.api.append({text:String(i)});
  assert.equal(c.rows().length,80);assert.ok(c.jobs.size<=2);c.advance(1000);
  assert.equal(c.rows().at(-1).textContent,'anon: 99');
});

test('hidden chat completes current typing and stops all timers until visible',()=>{
  const c=chat();c.api.append({text:'In progress'});c.api.setVisible(false);
  assert.equal(c.rows()[0].textContent,'anon: In progress');assert.equal(c.jobs.size,0);
  c.advance(301000);c.api.append({text:'Fresh while hidden'});assert.equal(c.jobs.size,0);
  c.api.setVisible(true);assert.equal(c.rows().length,1);
  assert.equal(c.rows()[0].textContent,'anon: Fresh while hidden');assert.equal(c.jobs.size,2);
  c.api.destroy();assert.equal(c.jobs.size,0);assert.equal(c.log.children.length,0);
});

test('Unicode graphemes remain whole, and an emote reveals as a single element',()=>{
  const c=chat(),body='ä👍🏽👨‍👩‍👧‍👦';
  c.api.append({segments:[{type:'text',value:body},{type:'emote',code:'Kappa',url:'https://example.com/emote.png'}]});
  const ink=c.rows()[0].children[0],text=ink.children[1],image=ink.children[2];
  const prefixes=['','ä','ä👍🏽',body];
  for(let i=0;i<9;i++){c.advance(32);assert.ok(prefixes.includes(text.data));}
  assert.equal(image.hidden,false);assert.equal(image.alt,'Kappa');assert.equal(c.prompt().hidden,false);
});

test('reduced motion keeps a steady cursor and instant text',()=>{
  const c=chat();c.motion.matches=true;c.api.append({user:'<script>',text:'<img onerror=alert(1)>'});
  assert.equal(c.rows()[0].textContent,'<script>: <img onerror=alert(1)>');
  assert.equal(c.jobs.size,1,'only message expiry is scheduled');
});

test('message IDs deduplicate, and moderation removes active typing immediately',()=>{
  const c=chat();
  c.api.append({id:'a',user_id:'u',text:'First'});c.api.append({id:'a',user_id:'u',text:'Duplicate'});
  assert.equal(c.rows().length,1);
  c.api.remove('a');assert.equal(c.rows().length,0);assert.equal(c.prompt().textContent,'▌');
  c.api.append({id:'b',user_id:'u',text:'Second'});c.api.append({id:'c',user_id:'other',text:'Third'});
  c.api.clearUser('u');assert.equal(c.rows().length,1);assert.ok(c.rows()[0].textContent.includes('anon:'));
  c.api.clear();assert.equal(c.rows().length,0);assert.equal(c.prompt().textContent,'▌');
  assert.equal(c.jobs.size,1,'only the idle cursor remains after a clear');
});
