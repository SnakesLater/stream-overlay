import test from'node:test';import assert from'node:assert/strict';
import{createActivityFeed}from'../web/activity-feed.js';
const entry=(sequence,kind='follow',extra={})=>({id:'event-'+sequence,sequence,received_at:Date.UTC(2026,10,18,12,sequence),kind,actor:'NeonFern',...extra});
test('COMM restores a session snapshot, orders replayed events and keeps only the latest three display rows',()=>{
 const feed=createActivityFeed();assert.equal(feed.snapshot().status,'waiting');
 feed.update({entries:[entry(1),entry(2,'gift',{actor:'TheNightShift',amount:5}),entry(3,'raid',{actor:'MidnightArcade',amount:42})]});
 assert.deepEqual(feed.snapshot().rows.map(r=>r.tag),['RAID','GIFT','FOLLOW']);assert.match(feed.snapshot().rows[0].text,/42 raiders/);
 const view=feed.snapshot();assert.equal(feed.update({event:entry(3,'raid',{actor:'MidnightArcade',amount:42})}),false);assert.equal(feed.snapshot(),view);
 feed.update({event:entry(4,'bits',{amount:375})});feed.update({event:entry(1)});
 assert.deepEqual(feed.snapshot().rows.map(r=>r.tag),['BITS','RAID','GIFT']);assert.match(feed.snapshot().rows[0].text,/\+375 bits/);
 feed.reset();assert.equal(feed.snapshot().status,'waiting');feed.update({entries:[]});assert.deepEqual(feed.snapshot(),{status:'ok',rows:[]});
});
test('COMM safely fits long Unicode labels, excludes raw fields, and marks local previews',()=>{
 const feed=createActivityFeed(),family='👨‍👩‍👧‍👦';
 feed.update({preview:true,entries:[entry(1,'redemption',{actor:'Anonymous',detail:family.repeat(150),contact:{id:'not-for-rendering'},access_token:'private-token'})]});
 const snapshot=feed.snapshot();assert.equal(snapshot.status,'preview');assert.ok(snapshot.rows[0].text.endsWith('…'));
 assert.ok(Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(snapshot.rows[0].text)).length<=78);
 assert.ok(!JSON.stringify(snapshot).includes('private-token'));assert.ok(!JSON.stringify(snapshot).includes('not-for-rendering'));
 assert.match(snapshot.rows[0].time,/^\d{2}:\d{2}$/);
 assert.equal(feed.update({event:entry(2,'chat')}),false);assert.equal(feed.update(null),false);
 assert.equal(feed.update({event:entry(2,'follow',{received_at:Infinity})}),false);
});
test('COMM bounds replay memory and does not resurrect evicted activity',()=>{
 const feed=createActivityFeed();for(let i=1;i<=30;i++)feed.update({event:entry(i)});
 const view=feed.snapshot();assert.equal(feed.update({event:entry(1)}),false);assert.equal(feed.snapshot(),view);
 feed.update({entries:[entry(31,'resub',{amount:6})]});assert.equal(feed.snapshot().rows.length,1);assert.match(feed.snapshot().rows[0].text,/6 months/);
});

test('a comeback remains chronological beside a refreshed COMM snapshot',()=>{
 const feed=createActivityFeed();
 const duel=entry(15,'faceoff',{id:'duel-1',sequence:900000,detail:'5–3 · took lead with 0.8s left'});
 feed.update({event:duel});
 feed.update({entries:[entry(20),entry(10)]});
 assert.deepEqual(feed.snapshot().rows.map(r=>r.tag),['FOLLOW','DUEL','FOLLOW']);
 assert.equal(feed.snapshot().rows[1].detail,duel.detail);
});
