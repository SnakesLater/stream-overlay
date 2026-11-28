import test from'node:test';import assert from'node:assert/strict';
import{createRadarContacts}from'../web/radar-contacts.js';
test('contacts reflect latest observed badges and positive events without exposing identities',()=>{
 let now=0;const store=createRadarContacts({now:()=>now});
 store.chat({user_id:'private-identity',user:'Never display me',badges:[{set_id:'moderator'},{set_id:'subscriber'}]});
 store.event({contact:{id:'private-identity',role:'follower'}});assert.equal(store.snapshot()[0].roles,11);
 const key=store.snapshot()[0].key;store.chat({user_id:'private-identity',badges:[]});assert.deepEqual(store.snapshot(),[{key,roles:8}]);
 store.event({contact:{id:'private-identity',role:'gifter'}});assert.equal(store.snapshot()[0].roles,12);
 assert.ok(!JSON.stringify(store.snapshot()).includes('private-identity'));assert.ok(!JSON.stringify(store.snapshot()).includes('Never display'));
 now+=15*60_000;assert.deepEqual(store.snapshot(),[]);
});
test('role evidence expires separately from later chatter activity; IRC badges use the same roles',()=>{
 let now=0;const store=createRadarContacts({now:()=>now,ttl:100});store.event({contact:{id:'u',role:'follower'}});
 now=90;store.chat({user_id:'u',badges:'moderator/1,subscriber/12,sub-gifter/10'});assert.equal(store.snapshot()[0].roles,15);
 now=101;assert.equal(store.snapshot()[0].roles,7);store.chat({user_id:'u',badges:[]});assert.equal(store.snapshot()[0].roles,0);
});
test('contacts are bounded and removable; anonymous or unsupported events never invent a role',()=>{
 const store=createRadarContacts({limit:4,shown:3});
 store.event({is_anonymous:true,contact:{id:'anonymous',role:'gifter'}});store.event({contact:{id:'u',role:'ban-evader'}});store.chat({user_id:''});assert.deepEqual(store.snapshot(),[]);
 for(let i=0;i<8;i++)store.chat({user_id:String(i)});assert.equal(store.snapshot().length,3);assert.equal(store.remove('0'),undefined);
 const key=store.remove('7');assert.ok(key);assert.ok(!store.snapshot().some(e=>e.key===key));store.clear();assert.deepEqual(store.snapshot(),[]);
});

test('MAGI keeps occupied slots through role changes, expiry and overcrowding',()=>{
 let now=0;const store=createRadarContacts({now:()=>now,ttl:900000});
 store.chat({user_id:'pinned',badges:[{set_id:'moderator'}]});
 const [before]=store.scope('stream');
 now=1000;
 store.event({contact:{id:'pinned',role:'subscriber'}});
 store.event({contact:{id:'pinned',role:'cheerer'}});
 for(let i=0;i<40;i++)store.chat({user_id:'chatter-'+i});
 const crowded=store.scope('stream'), after=crowded.find(row=>row.key===before.key);
 assert.equal(crowded.length,24);
 assert.equal(new Set(crowded.map(row=>row.x+','+row.y)).size,24);
 assert.deepEqual([after.x,after.y],[before.x,before.y]);
 assert.equal(after.roles,3);
 assert.equal(after.cheerUntil,4500);
 assert.equal(after.expiresAt,901000);
 assert.ok(!JSON.stringify(crowded).includes('chatter-'));
 now=4501;
 assert.ok(store.scope('stream').every(row=>row.cheerUntil===undefined));
 now=901001;
 assert.deepEqual(store.scope('stream'),[]);
});
