import test from 'node:test';
import assert from 'node:assert/strict';
import { faceoffChat } from '../web/emote-faceoff.js';

test('side commands lock the latest target and replay exclusive messages in order', () => {
  for (const [command, side] of [['!3VE',0],['!EV3',1]]) {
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
