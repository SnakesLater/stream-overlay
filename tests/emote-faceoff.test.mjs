import test from 'node:test';
import assert from 'node:assert/strict';
import { faceoffChat } from '../web/emote-faceoff.js';

test('side commands lock the latest target and replay exclusive messages in order', () => {
  for (const [command, side] of [['!3VE',0],['!3V3',0],['!EV3',1]]) {
    const game = faceoffChat();
    const emote = code => ({type:'emote',code});
    const send = (user, time, ...segments) => game.observe({user, segments}, time);
    send('Rival',0,emote('Old'),emote('Moon'));
    send('Me',10,{value:command+' '},emote('Star'),{value:' @rIvAl'});
    const round = game.round;
    assert.equal(round.attacker,side);
    assert.equal(round.fighters[1-side].code,'Moon');
    send('Rival',20,emote('New'));
    send('Fan',2709,emote('Star'));
    send('Fan',2710,emote('Star'),emote('Star'));
    send('Fan',4000,emote('Star'),emote('Moon'));
    send('Fan',13109,emote('Moon'));
    send('Fan',13110,emote('Moon'));
    assert.deepEqual(round.votes,[{time:0,side},{time:10399,side:1-side}]);
  }
});

test('accepted challenges rotate taunts and entrances and keep costumes tied to chatters', () => {
  const game = faceoffChat();
  const lines = [];
  let lastEntrance;
  for (let n=0;n<12;n++) {
    const time=n*60000;
    game.observe({user:'Rival', color:'#001122', segments:[{type:'emote',code:'Moon'}]},time);
    game.observe({user:'Me',color:'#ffbb99',segments:[{value:'!EV3 '},{type:'emote',code:'Star'},{value:' @Rival'}]},time);
    const {fighters,drop,taunt}=game.round;
    assert.deepEqual(fighters.map(f=>[f.color,f.outfit]),[['#001122','armor'],['#ffbb99','gi']]);
    assert.notEqual(drop,lastEntrance);
    assert.notEqual(taunt,lines.at(-1));
    lines.push(taunt);
    lastEntrance=drop;
  }
  assert.equal(new Set(lines.slice(0,6)).size,6);
  assert.equal(new Set(lines.slice(6)).size,6);
});

test('live support merges with recorded support and a last-instant vote can win',async()=>{
  const {timing}=await import('../web/emote-faceoff.js');
  const {replayState}=await import('../web/faceoff-replay.js');
  const clock=timing(3), game=faceoffChat(clock);
  const emote=code=>({type:'emote',code});
  const send=(t,...segments)=>game.observe({user:'Fan',segments},t);
  game.observe({user:'Rival',segments:[emote('Moon')]},0);
  send(0,{value:'!3VE '},emote('Star'),{value:' @Rival'});
  const r=game.round;
  send(clock.ready+400,emote('Star'));
  send(clock.close,emote('Moon'));
  send(clock.contact+500,emote('Star'),emote('Star'));
  send(clock.end-2,emote('Moon'),emote('Star'));
  send(clock.end-1,emote('Moon'));
  send(clock.end-.5,emote('Moon'));
  send(clock.end,emote('Star'));
  assert.deepEqual(replayState(r,clock.contact+320,clock).score,[0,1]);
  assert.deepEqual(replayState(r,clock.contact+820,clock).score,[2,1]);
  assert.deepEqual(replayState(r,clock.end,clock).score,[2,3]);
  const empty={votes:[],liveVotes:[]};
  assert.equal(replayState(empty,clock.end-1,clock).clash,true);
  assert.equal(replayState(empty,clock.end,clock).quiet,true);
});

test('server vote offsets and the record bar agree on the final score',async()=>{
  const {updatedRecords}=await import('../web/artwork/faceoff-overdrive.js');
  const {timing}=await import('../web/emote-faceoff.js');
  const {replayState}=await import('../web/faceoff-replay.js');
  const clock=timing(), game=faceoffChat(clock);
  const records={lifetime:[[18,9,2],[14,11,1]],pair:[4,3,1]};
  game.serverEvent({fighters:[{name:'Echo'},{name:'Relay'}],attacker:0,records},0);
  for(const [elapsed,side] of [[2700,0],[13100,1],[24919,1]]) game.serverEvent({elapsed,side});
  const {score}=replayState(game.round,clock.end,clock);
  assert.deepEqual(score,[1,2]);
  assert.deepEqual(updatedRecords(records,score),{lifetime:[[18,10,2],[15,11,1]],pair:[4,4,1]});
  assert.deepEqual(updatedRecords(records,[2,1]).pair,[5,3,1]);
  assert.deepEqual(updatedRecords(records,[2,2]),{lifetime:[[18,9,3],[14,11,2]],pair:[4,3,2]});
  assert.equal(updatedRecords(records,[0,0]),records);
  assert.deepEqual(records.pair,[4,3,1]);
});

test('Overdrive chooses two stable builds per challenge and tails are optional',async()=>{
  const {fighterBodies}=await import('../web/artwork/faceoff-overdrive.js');
  const pairs=new Set(), tails=new Set();
  for(let n=0;n<500;n++){
    const id='challenge-'+n;
    const pair=fighterBodies(id);
    assert.deepEqual(fighterBodies(id),pair);
    assert.notEqual(pair[0].build,pair[1].build);
    assert.ok(!pair.every(f=>f.tail));
    pairs.add(pair.map(f=>f.build).join('/'));
    tails.add(pair.findIndex(f=>f.tail));
  }
  assert.equal(pairs.size,12);
  assert.deepEqual(tails,new Set([-1,0,1]));
  assert.equal(fighterBodies(null,'armor').some(f=>f.tail),false);
  assert.equal(fighterBodies(null,'tail')[0].tail,true);
});

test('loop changes both emotes and builds, rotates wins, and keeps only local history',async()=>{
  const {faceoffPreview,timing}=await import('../web/emote-faceoff.js');
  const {replayState}=await import('../web/faceoff-replay.js');
  const {updatedRecords}=await import('../web/artwork/faceoff-overdrive.js');
  for(const seconds of [3,9,30]){
    const clock=timing(seconds),next=faceoffPreview(clock,true);
    const final=r=>replayState(r,clock.end,clock);
    let last,wins=0;
    for(let n=0;n<32;n++){
      const r=next(last);
      assert.notEqual(r.fighters[0].code,r.fighters[1].code);
      assert.notEqual(r.bodies[0].build,r.bodies[1].build);
      if(last){
        assert.ok(r.fighters.every(f=>last.fighters.every(g=>g.code!==f.code)));
        assert.ok(r.bodies.every((body,i)=>last.bodies[i].build!==body.build));
        assert.deepEqual(r.records,updatedRecords(last.records,final(last).score));
      }
      const {lead}=final(r);
      assert.notEqual(lead,0);
      if(lead>0)wins++;
      if(n%4===3){assert.equal(wins,2);wins=0;}
      last=r;
    }
    const single=faceoffPreview(clock,false)();
    assert.deepEqual(single.records.pair,[4,3,1]);
    assert.deepEqual(final(single).score,[6,9]);
  }
});

test('preview visits every arena once before reshuffling and keeps pins independent',async()=>{
  const {ARENAS,faceoffLandscape}=await import('../web/artwork/faceoff-landscape.js');
  const {faceoffPreview,timing}=await import('../web/emote-faceoff.js');
  const clock=timing(), next=faceoffPreview(clock,true);
  let previous;
  for(let cycle=0;cycle<10;cycle++){
    const seen=new Set();
    for(let i=0;i<ARENAS.length;i++){
      const round=next(previous);
      assert.notEqual(round.arenaName,previous?.arenaName);
      seen.add(round.arenaName);
      previous=round;
    }
    assert.deepEqual(seen,new Set(ARENAS));
  }
  assert.equal(faceoffPreview(clock,false)().arenaName,'sunset-canyon');
  assert.equal(faceoffLandscape('unknown'),null);
  for(const name of ARENAS.slice(1)){
    assert.equal(typeof faceoffLandscape(name),'function');
    const pin=faceoffPreview(clock,true,null,name);
    assert.equal(pin(pin()).arenaName,name);
  }
});

test('only the loop carries a belt, extending defenses and restarting streaks on a transfer',async()=>{
  const {faceoffPreview,timing}=await import('../web/emote-faceoff.js');
  const {replayState}=await import('../web/faceoff-replay.js');
  const clock=timing(3), next=faceoffPreview(clock,true);
  let previous, transfers=0;
  for(let n=0;n<4;n++){
    const round=next(previous);
    const winner=replayState(round,clock.end,clock).lead>0?0:1;
    if(!previous)assert.deepEqual(round.title,{holder:winner,streak:3});
    else assert.deepEqual(round.title,previous.resultTitle);
    const defense=winner===round.title.holder;
    if(!defense)transfers++;
    assert.deepEqual(round.resultTitle,{holder:winner,streak:defense?round.title.streak+1:1});
    previous=round;
  }
  assert.ok(transfers>0);
  const single=faceoffPreview(clock,false)();
  assert.equal(single.title,undefined);
  assert.equal(single.resultTitle,undefined);
});
