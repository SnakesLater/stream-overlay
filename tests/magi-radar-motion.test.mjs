import test from 'node:test';
import assert from 'node:assert/strict';
import {createRadarMotion,RADAR_PERIOD,RADAR_SPEED} from '../web/artwork/magi-radar-motion.js';

const contact = {key:1,tier:'VIEWER',x:Math.cos(.16)*.55,y:Math.sin(.16)*.55,acquiredAt:1000,lastSeen:1000};
const point = ({x,y}) => [x,y];
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const first = RADAR_PERIOD+.2;
const pingAt = (sweep,step) => first+sweep*RADAR_PERIOD+Math.atan2(.12*step,.55)/RADAR_SPEED;

test('spawn stays fixed, then motion spans the full time between sweep crossings',()=>{
 const radar=createRadarMotion();
 radar.update([contact],0,1000,false,'stream');
 const state=t=>radar.sample(t,1000,false)[0];
 assert.equal(state(0).spawn,0);
 assert.deepEqual(point(state(.2)),point(contact));
 assert.deepEqual(point(state(.4)),point(contact));
 assert.deepEqual(point(state(first)),point(contact));
 const next=pingAt(1,1);
 const midway=state((first+next)/2);
 assert.ok(Math.abs(distance(midway,contact)-.06)<1e-8);
 assert.equal(midway.trail.length,0);
 const landed=state(next+1e-8);
 assert.ok(Math.abs(distance(landed,contact)-.12)<1e-8);
 assert.deepEqual(point(landed.trail[0].from),point(contact));
});

test('reversal holds through one full sweep and drops the longer trail when motion resumes',()=>{
 const radar=createRadarMotion();
 radar.update([contact],0,1000,false,'stream');
 const state=t=>radar.sample(t+1e-8,1000,false)[0];
 state(first);
 state(pingAt(1,1));
 const turn=state(pingAt(2,2));
 assert.ok(Math.abs(distance(turn,contact)-.24)<1e-8);
 assert.equal(turn.trail.length,2);
 assert.ok(turn.trail[0].alpha<turn.trail[1].alpha);
 const still=state(pingAt(3,2)-.1);
 assert.deepEqual(point(still),point(turn));
 assert.ok(still.trail[0].alpha<turn.trail[0].alpha);
 assert.equal(state(pingAt(3,2)).trail.length,0);
 const returning=state((pingAt(3,2)+pingAt(4,1))/2);
 assert.ok(Math.abs(distance(returning,contact)-.18)<1e-8);
});

test('quiet trails fade over four sweeps and expire',()=>{
 const radar=createRadarMotion();
 radar.update([contact],0,1000,false,'stream');
 radar.sample(first,1000,false);
 const next=pingAt(1,1)+1e-8;
 radar.sample(next,27000,false);
 assert.ok(radar.sample(next+RADAR_PERIOD*3,51000,false)[0].trail[0].alpha>.2);
 assert.equal(radar.sample(next+RADAR_PERIOD*4,59000,false)[0].trail.length,0);
});

test('a blocked second step holds for one sweep, then takes the open reverse lane',()=>{
 const radar=createRadarMotion();
 const obstacle={...contact,key:2,x:contact.x-Math.sin(.16)*.34,y:contact.y+Math.cos(.16)*.34};
 radar.update([contact,obstacle],0,1000,false,'stream');
 const state=t=>radar.sample(t+1e-8,1000,false)[0];
 state(first);
 const blocked=state(pingAt(1,1));
 assert.ok(Math.abs(distance(blocked,contact)-.12)<1e-8);
 assert.deepEqual(point(state(pingAt(2,1)-.1)),point(blocked));
 state(pingAt(2,1));
 assert.ok(distance(state(pingAt(2,1)+1),contact)<.12);
});

test('a role morph preserves the glide and reduced motion settles the current role and clears trails',()=>{
 const radar=createRadarMotion();
 radar.update([contact],0,1000,false,'stream');
 radar.sample(first,1000,false);
 const next=pingAt(1,1)+1e-8;
 radar.sample(next,1000,false);
 const during=radar.sample(next+1,1000,false)[0];
 radar.update([{...contact,tier:'FOLLOW'}],next+1,1000,false,'stream');
 const changing=radar.sample(next+1,1000,false)[0];
 assert.deepEqual(point(changing),point(during));
 assert.equal(changing.morph,0);
 assert.equal(changing.oldRole,'VIEWER');
 const steady=radar.sample(next+1.01,1000,true)[0];
 assert.equal(steady.morph,1);
 assert.equal(steady.trail.length,0);
 assert.ok(Math.abs(distance(steady,contact)-.24)<1e-8);
 assert.deepEqual(point(radar.sample(next+1.02,1000,false)[0]),point(steady));
});

test('quiet contacts and contacts with a blocked route hold their position',()=>{
 const radar=createRadarMotion();
 radar.update([contact],0,1000,false,'stream');
 radar.sample(first,26000,false);
 const quiet=radar.sample(first+.5,26500,false)[0];
 assert.deepEqual(point(quiet),point(contact));
 assert.ok(quiet.quietFor>0);
 const crowded=createRadarMotion();
 const blocker={...contact,key:2,x:contact.x-Math.sin(.16)*.22,y:contact.y+Math.cos(.16)*.22};
 crowded.update([contact,blocker],0,1000,false,'stream');
 crowded.sample(first,1000+first*1000,false);
 assert.deepEqual(point(crowded.sample(first+.5,1000+(first+.5)*1000,false)[0]),point(contact));
});
