import assert from 'node:assert/strict';
import test from 'node:test';
import { createPromoRotation, paintPromo, promoReveal, PROMO_MS } from '../web/promo-banners.js';

test('support and raid phrases rotate independently without repeats at shuffle boundaries', () => {
  const rotate = createPromoRotation(() => .5);
  const support = [], raids = [];
  for (let i=0; i<20; i++) {
    support.push(rotate({kind:i%2 ? 'gift' : 'follow',amount:1}).prefix);
    raids.push(rotate({kind:'raid', viewers:42}).prefix);
  }
  for (const [list,size] of [[support,5],[raids,4]]) {
    for (let i=0; i<list.length; i+=size) assert.equal(new Set(list.slice(i,i+size)).size,size);
    assert.ok(list.every((item,i) => item !== list[i-1]));
  }
});

test('promos retain anonymous names, reward text, colors and singular/plural event counts', () => {
  const rotate = createPromoRotation();
  const anonymous = rotate({kind:'gift',amount:1,channel:'Anonymous',name_color:'#000000'});
  assert.equal(anonymous.name,'Anonymous');
  assert.notEqual(anonymous.color,'#000000');
  assert.equal(anonymous.detail,'gifted sub!');
  assert.equal(rotate({kind:'raid',viewers:1}).detail,'spectator enters the arena!');
  assert.equal(rotate({kind:'raid',viewers:42}).count,'42');
  assert.equal(rotate({kind:'resub',amount:1}).detail,'month of support!');
  assert.equal(rotate({kind:'bits',amount:1000}).count,'1,000');
  assert.equal(rotate({kind:'redemption',reward:'Stretch break'}).detail,'Stretch break');
  assert.equal(rotate({kind:'sub',name_color:'#ffeecc'}).color,'#ffeecc');
});

test('both banner docks fit long copy and leave the center clear with reduced motion', () => {
  assert.equal(promoReveal(0,false),0);
  assert.equal(promoReveal(500,false),1);
  assert.equal(promoReveal(PROMO_MS,false),0);
  assert.equal(promoReveal(0,true),1);
  const promo = createPromoRotation()({kind:'redemption',channel:'Z'.repeat(25),reward:'Stretch '.repeat(12)});
  for (const inset of [0,256]) {
    const lines=[];
    let offset=0;
    const saved=[];
    const ctx = new Proxy({canvas:{width:1854,height:206},
      save(){saved.push(offset);},restore(){offset=saved.pop();},translate(x){offset+=x;},
      measureText(text){return {width:text.length*14};},
      fillText(text,x,y,w){lines.push([offset+x,offset+x+w]);},
    },{get:(obj,key)=>obj[key] ?? (()=>{})});
    paintPromo(ctx,promo,1,{top:!!inset,inset});
    assert.equal(lines.length,3);
    assert.equal(offset,0);
    assert.ok(lines[0][1]<lines[1][0]);
    const width=inset ? 480 : 612;
    assert.ok(lines[0][0]>=inset && lines[1][1]<=inset+width);
    assert.ok(lines[2][0]>=1854-inset-width && lines[2][1]<=1854-inset);
  }
});
