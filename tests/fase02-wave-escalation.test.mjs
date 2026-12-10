import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {updateIntercept,stepInterceptCommand} from '../dist/intercept-mission.mjs';
import {hitHostileCarrier} from '../dist/hostile-carrier.mjs';
const make=()=>{
 const g=new Game({stage:1,orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});
 g.stageTime=g.time=3;updateIntercept(g);g.missionNoticeReady=()=>true;
 for(const e of g.interceptMission.escorts)e.dead=true;
 g.interceptMission.courier.dead=true;g.interceptMission.courier.hp=0;
 stepInterceptCommand(g,'clear');
 return g;
};
test('campaign requires multiple varied waves before mother ship armor opens',()=>{
 const g=make(),h=g.hostileCarrier,c=g.interceptMission.command;
 assert.equal(hitHostileCarrier(g,999999,'pilot',h),false,'locked capital during pursuit');
 const seen=[];let elapsed=0;
 for(let k=0;k<45;k++){
  g.time+=10;elapsed+=10;stepInterceptCommand(g,null);
  if(c.active.some(e=>!e.dead&&e.hp>0)){
   const alive=c.active.filter(e=>!e.dead&&e.hp>0);if(seen.length<c.waves)seen.push({phase:c.phase,types:alive.map(e=>e.type),at:g.time});
   for(const e of alive){e.dead=true;e.hp=0;}
  }
  stepInterceptCommand(g,null);
  if(c.phase==='capital')break;
 }
 assert.equal(c.phase,'capital');
 assert.ok(c.waves>=5&&c.waves<=6,JSON.stringify(seen));
 assert.ok(new Set(seen.map(x=>x.phase)).size>=5);
 assert.ok(new Set(seen.flatMap(x=>x.types)).size>=4,JSON.stringify(seen));
 assert.ok(g.state==='playing'&&!h.dead);
 // A non-pilot wing may expose the hull but cannot finish without the pilot.
 for(let i=0;i<30;i++)hitHostileCarrier(g,1000,'ally',h);
 assert.ok(!h.dead&&h.hp>0);
 const hp=h.hp;hitHostileCarrier(g,1200,'pilot',h);const low=h.hp;
 hitHostileCarrier(g,100,'ally',h);assert.equal(h.hp,low,'allied hit cannot heal capital');
 hitHostileCarrier(g,999999,'pilot',h);
 assert.ok(h.dead&&h.hp<hp&&h.pilotDamage>0);
});


test('Maestro commits balanced next-wave reinforcements based on earned capability and danger, never manipulating current hulls',()=>{
 const g=make(),m=g.maestro;
 const before=g.enemies.map(e=>e.hp);
 g.progression.index=9;g.orbitalDock.wings=[0,1,2].map(slot=>({slot,hp:60,maxHp:60,dead:false}));
 g.director.pressure=.15;g.player.hp=g.player.maxHp;
 const confident=m.commandWaveBudget(3);
 assert.equal(confident.extra,3);assert.equal(confident.emergency,false);
 g.director.pressure=.85;const relief=m.commandWaveBudget(3);
 assert.ok(relief.extra<confident.extra);assert.equal(relief.emergency,true);
 assert.deepEqual(g.enemies.map(e=>e.hp),before);
});
