import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {MissionNotices} from '../dist/mission-notices.mjs';
const dt=1/60;
for(const manualFlight of [false,true])for(const delivered of [false,true]){
 test('continuous opening arc with '+(delivered?'delivered':'intercepted')+' report reaches next sector with one carrier and bounded sorties'+(manualFlight?' / manual flight':' / automatic flight'),()=>{
  const g=new Game({orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,manualFlight,random:()=>.51});
  if(manualFlight){assert.equal(g.flightAwaiting,'launch');g.update(dt);assert.equal(g.time,0);assert.ok(g.startFlight());}
  const d=g.orbitalDock,notices=new MissionNotices(),events=[],seen=new Set();
  let h=null,previous=null,command=null,capitalShot=false;
  g.missionNoticeReady=(id,n)=>{seen.add(id);return notices.before(id,n);};
  g.asteroidTimer=999;g.asteroids=[];d.wingAttack=0;
  // Controlled driver isolates mission liveness; kills go through damage and actual capital collision.
  for(let frame=0;frame<60*220&&g.stage<2&&g.state==='playing';frame++){
   if(g.flightAwaiting==='impact')assert.ok(g.startFlight());
   const p=g.player;p.invul=1;p.x=d.x;p.y=d.y-240;p.vx=p.vy=0;g.fireTimer=999;
   const m=g.interceptMission;
   for(const e of g.enemies){
    if(e.dead||e.warning>0)continue;
    if(e===m?.courier&&!m.result&&delivered)continue;
    g.damageEnemy(e,e.hp+1);
   }
   if(m?.command?.phase==='capital'&&!capitalShot){
    command=m.command;const target=g.hostileCarrier;
    p.x=target.x;p.y=target.y+target.r+45;p.angle=-Math.PI/2;
    g.bullets.push({x:p.x,y:p.y-15,vx:0,vy:-6000,r:3,life:1,damage:999999});
    capitalShot=true;
   }
   notices.tick(dt,true);const xy=[d.x,d.y];g.update(dt);
   assert.equal(g.orbitalDock,d);
   assert.ok(Math.hypot(d.x-xy[0],d.y-xy[1])<3);
   if(g.hostileCarrier&&g.stage<2){
    if(h===null)h=g.hostileCarrier;else assert.equal(g.hostileCarrier,h);
    if(previous)assert.ok(Math.hypot(h.x-previous[0],h.y-previous[1])<6);
    previous=[h.x,h.y];
   }
   events.push(...g.drain());
  }
  assert.notEqual(g.flightAwaiting,'launch');
  assert.equal(g.stage,2,JSON.stringify({stage:g.stage,state:g.state,time:g.time,command:g.interceptMission?.command?.phase,remaining:g.enemies.length,position:g.interceptMission?.courier&&[g.interceptMission.courier.x,g.interceptMission.courier.y]}));
  assert.ok(capitalShot&&h.dead&&command.waves>=5&&command.waves<=6);
  assert.ok(events.some(e=>e.type==='dockReconstructed'));
  assert.ok(events.some(e=>e.type==='capitalAssault'));
  assert.ok(events.some(e=>e.type=== (delivered?'courierDelivered':'interceptClear')));
  assert.equal(command.reports,delivered?1:0);
  for(const id of ['contact:sortie:0','intercept:courier','phase1:wave:0','phase1:capital']){
   assert.ok(seen.has(id));assert.ok(notices.hasCompleted(id));
  }
 });
}
