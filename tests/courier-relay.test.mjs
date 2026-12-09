import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {updateIntercept,moveCourier,moveCourierRelay,settleIntercept} from '../dist/intercept-mission.mjs';
const make=()=>{const g=new Game({stage:1,orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});g.campaignScreen.ready=true;g.stageTime=g.time=3;updateIntercept(g);return g;};
test('extended messenger has a finite route with lateral deviations and leaves the carrier coordinates alone',()=>{
 const g=make(),m=g.interceptMission,c=m.courier,h=m.destination;
 assert.equal(m.route.length,2);
 const dx=h.x-c.x,dy=h.y-c.y;
 assert.ok(m.route.every(p=>Math.abs((p.x-c.x)*dy-(p.y-c.y)*dx)/Math.hypot(dx,dy)>100));
 const before=[h.x,h.y];c.warning=0;moveCourier(g,c,1/60);assert.deepEqual([h.x,h.y],before);
});
test('handoff occurs only on real proximity and does not heal either ship',()=>{
 const g=make(),m=g.interceptMission,c=m.courier,relay=m.escorts[0];
 c.warning=relay.warning=0;Object.assign(g.player,{x:c.x+200,y:c.y});g.time+=4;g.stageTime+=4;
 Object.assign(relay,{x:c.x+90,y:c.y,hp:19});moveCourier(g,c,1/60);
 assert.equal(m.courier,c);assert.ok(m.relay);
 const chosen=m.relay.ship;chosen.warning=0;
 Object.assign(chosen,{x:c.x+20,y:c.y});const hp=chosen.hp;
 moveCourierRelay(g,chosen,1/60);
 assert.equal(m.courier,chosen);assert.equal(chosen.hp,hp);assert.equal(c.interceptCourier,false);
 assert.equal(m.transfers,1);assert.equal(g.events.filter(e=>e.type==='courierRelay').length,1);
});
test('destroyed messenger cannot hand off a signal remotely',()=>{
 const g=make(),m=g.interceptMission;cKill(m.courier);const previous=m.courier;
 assert.equal(settleIntercept(g),null);g.time+=2;
 assert.equal(settleIntercept(g),'clear');assert.equal(m.courier,previous);
});
function cKill(c){c.dead=true;c.hp=0;}

test('a rendezvous cannot complete after its deadline, even when the receiving ship updates first',()=>{
 const g=make(),m=g.interceptMission,c=m.courier,e=m.escorts[0];
 c.warning=e.warning=0;Object.assign(e,{x:c.x+10,y:c.y,courierRelay:true});
 m.relay={ship:e,expires:g.time-0.01};
 assert.equal(moveCourierRelay(g,e,1/60),false);
 assert.equal(m.courier,c);assert.equal(m.transfers,0);
 assert.equal(m.relay,null);assert.equal(e.courierRelay,false);
});
test('a destroyed receiver or a closed mission cannot transfer the signal',()=>{
 for(const cause of ['receiver','destination','result']){
  const g=make(),m=g.interceptMission,c=m.courier,e=m.escorts[0];
  Object.assign(e,{x:c.x+10,y:c.y,warning:0,courierRelay:true});
  m.relay={ship:e,expires:g.time+6};
  if(cause==='receiver'){e.dead=true;e.hp=0;}
  if(cause==='destination'){m.destination.dead=true;m.destination.hp=0;}
  if(cause==='result')m.result='escaped';
  assert.equal(moveCourierRelay(g,e,1/60),false);
  assert.equal(m.courier,c);assert.equal(m.transfers,0);
  assert.equal(m.relay,null);assert.equal(e.courierRelay,false);
 }
});
test('receiving a secondary report releases incompatible attack and squad assignments',()=>{
 const g=make(),m=g.interceptMission,c=m.courier,e=m.escorts[0];
 Object.assign(e,{x:c.x+10,y:c.y,warning:0,courierRelay:true,raidTarget:'dock',raidWingSlot:1,dockRaider:true,orbitalRaider:true,squad:{id:'old-attack'},leaderId:44});
 m.relay={ship:e,expires:g.time+6};
 const hp=e.hp;assert.equal(moveCourierRelay(g,e,1/60),true);
 assert.equal(m.courier,e);assert.equal(e.hp,hp);assert.equal(e.raidTarget,'pilot');
 assert.equal(e.dockRaider,false);assert.equal(e.orbitalRaider,false);
 assert.equal(e.raidWingSlot,undefined);assert.equal(e.squad,undefined);assert.equal(e.leaderId,undefined);
 assert.ok(m.escorts.includes(c));assert.ok(!m.escorts.includes(e));
});
