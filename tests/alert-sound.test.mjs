import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../web/alert-sound.js',import.meta.url),'utf8');
function setup({state='running',muted=false}={}){
  let now=0,ctx;
  const starts=[],notes=[],stops=[],listeners=new Map(),changes=new Map(),resumes=[];
  class AudioContext {
    constructor(){ctx=this;this.state=state;this.currentTime=12;this.destination={};this.resumes=0;}
    addEventListener(name,fn){changes.set(name,fn);}
    removeEventListener(name){changes.delete(name);}
    resume(){this.resumes++;return new Promise((resolve,reject)=>resumes.push({resolve,reject}));}
    close(){this.state='closed';return Promise.resolve();}
    createOscillator(){
      const pitch=[];
      return {frequency:{setValueAtTime:(...args)=>pitch.push(args),exponentialRampToValueAtTime:(...args)=>pitch.push(args)},
        connect:gain=>gain,start(time){starts.push(time);notes.push([this.type,pitch]);},stop:time=>stops.push(time)};
    }
    createGain(){return{gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){return{};}};}
  }
  const window={AudioContext,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)};
  const sound=vm.runInNewContext(source.replace('export function','function')+';alertSound()',{
    AudioContext,window,location:{search:muted?'?sound=off':''},URLSearchParams,performance:{now:()=>now},
  });
  return{sound,starts,notes,stops,listeners,context:()=>ctx,advance:ms=>{now+=ms;},
    async resume(){
      if(ctx.state!=='closed')ctx.state='running';
      changes.get('statechange')?.();
      resumes.splice(0).forEach(request=>request.resolve());
      await Promise.resolve();
    },
    async reject(){resumes.splice(0).forEach(request=>request.reject(new Error('blocked')));await Promise.resolve();}
  };
}

test('running cues schedule immediately; suspended contexts resume before scheduling',async()=>{
  const running=setup();running.sound.play('lounge');assert.equal(running.starts.length,2);assert.equal(running.context().resumes,0);
  const suspended=setup({state:'suspended'});suspended.sound.play('lounge');assert.equal(suspended.starts.length,0);assert.equal(suspended.context().resumes,1);
  await suspended.resume();assert.equal(suspended.starts.length,2);
});
test('late resumes do not replay expired exclamations or hidden/replaced scenes',async()=>{
  for(const mode of ['expired','window-ended','hidden','destroyed']){
    const p=setup({state:'suspended'});let visible=true;
    p.sound.play('lounge',{isCurrent:()=>visible,maxDelayMs:mode==='window-ended'?10:250});
    if(mode==='expired')p.advance(251);
    if(mode==='window-ended')p.advance(11);
    if(mode==='hidden')visible=false;
    if(mode==='destroyed')p.sound.destroy();
    await p.resume();assert.equal(p.starts.length,0,mode);
  }
});
test('muted/ineligible cues remain silent; rejected resumes allow a fresh later cue',async()=>{
  const muted=setup({muted:true});muted.sound.play('lounge');assert.equal(muted.context(),undefined);
  const hidden=setup({state:'suspended'});hidden.sound.play('lounge',{isCurrent:()=>false});assert.equal(hidden.context(),undefined);
  const blocked=setup({state:'suspended'});blocked.sound.play('lounge');await blocked.reject();assert.equal(blocked.starts.length,0);
  blocked.sound.play('lounge');await blocked.resume();assert.equal(blocked.starts.length,2);
});

test('the active takeover survives a late gesture and plays once',async()=>{
  const p=setup({state:'suspended'});
  p.sound.play('follow',{maxDelayMs:6800});
  p.advance(3000);
  p.listeners.get('pointerup')();
  await p.resume();
  assert.equal(p.starts.length,2,'state changes and both resume promises coalesce');
  p.listeners.get('keydown')();
  assert.equal(p.starts.length,2);
});

test('hiding cancels pending audio and cuts already scheduled notes',async()=>{
  const before=setup({state:'suspended'});
  before.sound.play('raid',{maxDelayMs:6800});
  before.sound.stop();
  await before.resume();
  assert.equal(before.starts.length,0);
  const playing=setup();
  playing.sound.play('raid');
  const stops=playing.stops.length;
  playing.sound.stop();
  assert.deepEqual(playing.stops.slice(stops),Array(4).fill(undefined));
});

test('takeovers and radar cues have distinct wave, pitch and timing signatures',()=>{
  const kinds=['follow','sub','resub','gift','bits','redemption','raid','radar-follow','radar-sub','radar-cheer','radar-gift'];
  const signatures=kinds.map(kind=>{
    const p=setup();
    p.sound.play(kind);
    assert.ok(p.notes.length>=2,kind);
    return JSON.stringify([p.notes,p.stops]);
  });
  assert.equal(new Set(signatures).size,kinds.length);
});
test('gesture unlocks retain their listeners until destroy, which prevents future playback',async()=>{
  const p=setup({state:'suspended'});p.listeners.get('pointerdown')();await p.resume();
  p.sound.play('lounge');assert.equal(p.starts.length,2);p.sound.destroy();assert.equal(p.listeners.size,0);
  p.sound.play('lounge');assert.equal(p.starts.length,2);
});

test('compact promo cues keep the same pitches and finish sooner even after unlocking',async()=>{
  const standard=setup(), compact=setup({state:'suspended'});
  standard.sound.play('raid');
  compact.sound.play('raid',{compact:true});
  await compact.resume();
  assert.equal(compact.starts.length,standard.starts.length);
  assert.deepEqual(compact.notes.map(n=>n[1][0][0]),standard.notes.map(n=>n[1][0][0]));
  assert.ok(Math.max(...compact.stops)-compact.starts[0] < .55);
  assert.ok(Math.max(...standard.stops)-standard.starts[0] > .9);
});
