import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {updateIntercept,moveCourier,moveCourierRelay,settleIntercept} from '../dist/intercept-mission.mjs';
const make=()=>{const g=new Game({stage:1,orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});assert.equal(g.campaignScreen,null);g.stageTime=g.time=3;updateIntercept(g);return g;};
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

test('a failed rendezvous receives a fresh notice before a second attempt',()=>{
 const g=make(),m=g.interceptMission,c=m.courier;
 g.time=g.stageTime=10;c.warning=0;
 const completed=new Set(),asked=[];
 g.missionNoticeReady=(id)=>{asked.push(id);return completed.has(id);};
 const place=()=>{
  Object.assign(g.player,{x:c.x+150,y:c.y});
  Object.assign(m.destination,{x:c.x+1600,y:c.y});
  for(const [i,s] of m.escorts.entries())Object.assign(s,{x:c.x+90+i*20,y:c.y+30,warning:0});
 };
 place();moveCourier(g,c,1/60);
 assert.equal(m.relay,null);const first=asked.at(-1);assert.ok(first);
 completed.add(first);moveCourier(g,c,1/60);assert.ok(m.relay);
 const expired=m.relay;g.time=expired.expires+.1;g.stageTime=g.time;
 moveCourier(g,c,1/60);assert.equal(m.relay,null);
 g.time=m.nextRelayAt+.1;g.stageTime=g.time;place();
 moveCourier(g,c,1/60);
 assert.equal(m.relay,null,'no second handoff can begin before its own notice');
 const second=asked.at(-1);assert.notEqual(second,first);
 completed.add(second);moveCourier(g,c,1/60);assert.ok(m.relay);
 assert.equal(m.transfers,0);
});

test('noncolliding scenery and destroyed debris do not deflect the courier',()=>{
 const a=make(),b=make();
 for(const g of [a,b]){
  const m=g.interceptMission,c=m.courier;
  Object.assign(c,{x:0,y:0,warning:0});Object.assign(g.player,{x:0,y:1000});
  Object.assign(m.destination,{x:1200,y:0});m.route=[{x:600,y:0}];m.routeIndex=0;
  g.asteroids=[];
 }
 b.asteroids=[{x:80,y:0,r:50,collidable:false,hp:100},{x:100,y:0,r:40,hp:0,collidable:true}];
 for(let i=0;i<60;i++)for(const g of [a,b]){
  g.time+=1/60;g.stageTime+=1/60;moveCourier(g,g.interceptMission.courier,1/60);
 }
 assert.deepEqual([b.interceptMission.courier.x,b.interceptMission.courier.y],[a.interceptMission.courier.x,a.interceptMission.courier.y]);
});

test('generic dock pressure cannot override a living messenger escort assignment',async()=>{
 const {updateDock,dockTarget}=await import('../dist/orbital-defense.mjs');
 const g=make(),d=g.orbitalDock,m=g.interceptMission;
 Object.assign(g.player,{x:d.x,y:d.y-100});
 for(const e of m.escorts)Object.assign(e,{x:d.x+100,y:d.y-140,warning:0});
 g.stageTime=20;
 updateDock(g,0);
 assert.ok(m.escorts.every(e=>!e.dockRaider&&dockTarget(g,e)===null));
 const independent=g.spawnEnemy('scout',d.x+100,d.y+120);
 updateDock(g,0);
 assert.equal(independent.dockRaider,true);
});

test('extended courier must finish its diversion route before delivering at the carrier',()=>{
 const g=make(),m=g.interceptMission,c=m.courier,h=m.destination;
 Object.assign(c,{x:h.x,y:h.y,warning:0});
 assert.equal(m.routeIndex,0);
 assert.equal(settleIntercept(g),null);
 m.routeIndex=m.route.length-1;
 assert.equal(settleIntercept(g),null);
 m.routeIndex=m.route.length;
 assert.equal(settleIntercept(g),'escaped');
});
