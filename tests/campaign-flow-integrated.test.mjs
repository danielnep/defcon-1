import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {MissionNotices} from '../dist/mission-notices.mjs';
import {hitHostileCarrier} from '../dist/hostile-carrier.mjs';
import {siegeGate} from '../dist/siege-mission.mjs';

// Controlled objective traversal: real engine, mission state, event queue and
// damage paths. Fixture protects/positions the pilot and supplies deterministic
// damage instead of pretending to be a human playtest. No forced sector change.
const dt=1/60;
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function traverse(seed,manualFlight){
 const g=new Game({mode:'campaign',orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,manualFlight,random:rng(seed),worldSeed:'qa-'+seed});
 if(manualFlight){g.update(dt);assert.equal(g.time,0);assert.ok(g.startFlight());}
 const q=new MissionNotices();
 g.missionNoticeReady=(id,notice)=>q.before(id,notice);
 const events=[],stages=[0],limits={particles:420,bullets:120,hostile:160,pickups:128,rings:48,bombs:20,chainLinks:64};
 let priorStage=0;const peak={};
 for(let step=0;step<60*420&&g.state==='playing';step++){
  if(g.flightAwaiting==='impact')assert.ok(g.startFlight());
  const p=g.player,d=g.orbitalDock;
  p.invul=2;
  if(g.stage===0&&d){p.x=d.x;p.y=d.y-d.r-90;p.vx=0;p.vy=0;}
  if(g.stage===2){const gate=siegeGate(g);if(gate){p.x=gate.x;p.y=gate.y;}}
  if((g.stage===3||g.interceptMission?.command?.phase==='capital')&&g.hostileCarrier&&!g.hostileCarrier.dead){const h=g.hostileCarrier;p.x=h.x+250;p.y=h.y;if(step%30===0)hitHostileCarrier(g,220,'pilot',h);}
  if(step%30===0){
   for(const e of [...g.enemies])if(!e.dead&&e.hp>0&&e.warning<=0&&e.age>.35)g.damageEnemy(e,Math.min(100,e.hp));
   if(g.boss&&g.boss.warning<=0)g.damageBoss(160);
  }
  if(g.coreMission?.phase==='escape'){
   const o=g.coreMission.origin;p.x=o.x+900;p.y=o.y;p.vx=0;p.vy=0;g.pulse();
  }
  g.update(dt);
  for(const e of g.drain())events.push({type:e.type,stage:g.stage,t:g.time});
  q.tick(dt,g.state==='playing');
  for(const [key,limit] of Object.entries(limits)){const n=g[key].length;peak[key]=Math.max(peak[key]||0,n);assert.ok(n<=limit,key+' cap '+n);}
  assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.hp));
  if(g.stage!==priorStage){assert.equal(g.stage,priorStage+1);stages.push(g.stage);priorStage=g.stage;}
 }
 const context=JSON.stringify({seed,stage:g.stage,state:g.state,t:g.time,contact:g.contactMission?.sent,repair:g.orbitalDock?.repair?.complete,courier:g.interceptMission?.result,core:g.coreMission?.phase,events:events.slice(-12)});
 assert.equal(g.state,'victory',context);
 assert.deepEqual(stages,[0,1,2,3,4],context);
 assert.equal(events.filter(e=>e.type==='sectorReward').length,4,context);
 assert.equal(events.filter(e=>e.type==='victory').length,1,context);
 assert.ok(events.some(e=>e.type==='dockReconstructed'),context);
 assert.ok(q.hasCompleted('contact:sortie:0')&&q.hasCompleted('intercept:courier')&&q.hasCompleted('core:boss'),context);
 return {seed,manualFlight,time:Math.round(g.time*100)/100,stages,peak};
}
for(const manualFlight of [false,true])for(const seed of [51,2026,61209])test('controlled continuous campaign reaches real victory, seed '+seed+' / '+(manualFlight?'manual':'automatic'),()=>{console.log('CAMPAIGN_QA',JSON.stringify(traverse(seed,manualFlight)));});
