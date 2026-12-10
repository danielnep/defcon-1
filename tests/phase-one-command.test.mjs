import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {updateIntercept,settleIntercept,stepInterceptCommand} from '../dist/intercept-mission.mjs';
import {damageDock,updateDock,damageWing,wingTarget} from '../dist/orbital-defense.mjs';
import {hitHostileCarrier} from '../dist/hostile-carrier.mjs';
const make=()=>{const g=new Game({stage:1,orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});assert.equal(g.campaignScreen,null);g.stageTime=g.time=3;updateIntercept(g);return g;};
const wait=g=>{g.time+=10;return stepInterceptCommand(g,null);};
const clear=g=>{for(const e of g.enemies){e.dead=true;e.hp=0;}};
test('delivered report does not end run and deploys stronger fighter response than intercepted report',()=>{
 const a=make(),b=make();
 for(const g of [a,b])for(const e of g.interceptMission.escorts)e.dead=true;
 stepInterceptCommand(a,'escaped');stepInterceptCommand(b,'clear');
 wait(a);wait(b);
 assert.equal(a.state,'playing');assert.equal(a.interceptMission.command.reports,1);
 assert.equal(b.interceptMission.command.reports,0);
 assert.ok(a.interceptMission.command.active.length>b.interceptMission.command.active.length);
 assert.ok(a.interceptMission.command.active.every(e=>e.phaseOneRaider));
});
test('five progressive waves are gated by warnings and actual kills before capital opens',()=>{
 const g=make(),m=g.interceptMission,h=m.destination;clear(g);
 stepInterceptCommand(g,'clear');let ready=false;g.missionNoticeReady=()=>ready;
 wait(g);assert.equal(m.command.waves,0);ready=true;wait(g);
 assert.equal(m.command.phase,'fighters');assert.equal(m.command.waves,1);
 wait(g);assert.equal(m.command.waves,1);
 for(const phase of ['flank','medium','heavy','breakthrough']){
  clear(g);wait(g);wait(g);
  assert.equal(m.command.phase,phase);
  assert.ok(m.command.active.length>=3);
 }
 clear(g);wait(g);wait(g);assert.equal(m.command.phase,'capital');
 assert.equal(m.command.waves,5);
 assert.equal(wait(g),false);hitHostileCarrier(g,999999,'pilot',h);
 assert.equal(wait(g),true);
});
test('second delivered report adds one bounded response wave, not endless reinforcements',()=>{
 const g=make(),m=g.interceptMission;clear(g);stepInterceptCommand(g,'escaped');wait(g);
 const count=g.enemies.length,ship=m.command.active[0];ship.warning=0;
 damageDock(g,40,g.orbitalDock);wait(g);
 assert.equal(m.command.phase,'report');assert.equal(m.courier,ship);assert.equal(g.enemies.length,count);
 stepInterceptCommand(g,'escaped');assert.equal(m.command.reports,2);
 clear(g);wait(g);wait(g);assert.equal(m.command.phase,'fighters');assert.equal(m.command.waves,2);
 for(const phase of ['flank','medium','heavy','breakthrough']){
  clear(g);wait(g);wait(g);assert.equal(m.command.phase,phase);
 }
 clear(g);wait(g);wait(g);
 assert.equal(m.command.phase,'capital');assert.equal(m.command.waves,6);
});
test('wing is a physical target with finite hull and stops fighting on destruction',()=>{
 const g=make(),d=g.orbitalDock;g.stageTime=6;updateDock(g,0);
 const w=d.wings[0];assert.ok(w.hp>0);
 const e=g.spawnEnemy('scout',w.x,w.y+220);e.raidTarget='wing';e.raidWingSlot=w.slot;
 assert.equal(wingTarget(g,e),w);
 damageWing(g,w,999);assert.ok(w.dead);assert.equal(wingTarget(g,e),null);
});
test('allies damage the capital only during the final phase, and do not grant pilot credit',()=>{
 const g=make(),m=g.interceptMission,h=m.destination;assert.equal(hitHostileCarrier(g,30,'ally',h),false);
 m.command={phase:'capital'};const hp=h.hp;assert.equal(hitHostileCarrier(g,30,'ally',h),true);
 assert.ok(h.hp<hp);assert.equal(h.pilotDamage||0,0);
});
test('adaptive allocation shifts pressure to damaged carrier and retargets after losing a wing',()=>{
 const g=make(),m=g.interceptMission,d=g.orbitalDock;g.stageTime=6;updateDock(g,0);
 clear(g);stepInterceptCommand(g,'escaped');wait(g);
 const ships=m.command.active;for(const e of ships)e.warning=0;
 const before=ships.filter(e=>e.raidTarget==='dock').length;
 d.hp=70;m.command.attempts=2;wait(g);
 assert.ok(ships.filter(e=>e.raidTarget==='dock').length>=before);
 damageWing(g,d.wings[0],999);wait(g);
 assert.ok(ships.every(e=>e.raidTarget!=='wing'));
});
test('terrestrial carrier remains identical on the transition to the next sector',()=>{
 const g=make(),d=g.orbitalDock;d.x=303;d.y=-123;
 g.state='intermission';g.choosePerk('none');
 assert.equal(g.stage,2);assert.equal(g.orbitalDock,d);assert.deepEqual([d.x,d.y],[303,-123]);
 const reopened=new Game({stage:2,orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});assert.equal(reopened.restoreDockCheckpoint(g.dockCheckpoint()),true);
});
test('actual hostile projectile hits the assigned allied wing; ally bolt reaches exposed matrix',()=>{
 const g=make(),d=g.orbitalDock,m=g.interceptMission,h=m.destination;
 g.asteroids=[];g.asteroidTimer=999;g.fireTimer=999;g.stageTime=6;updateDock(g,0);
 const w=d.wings[0];g.enemies=[];m.command={phase:'capital'};m.result='escaped';
 const hp=w.hp;g.fireHostile(w.x,w.y,0,1,3,'bullet',7).forWing=w.slot;
 g.update(1/60);assert.ok(w.hp<hp);
 const old=h.hp;g.bullets.push({x:h.x,y:h.y+h.r+20,vx:0,vy:-6000,r:3,life:1,damage:10,escort:true});
 g.update(1/60);assert.ok(h.hp<old);
});

test('a destroyed allied target is reassigned even during the normal command cooldown',async()=>{
 const {rebalanceCommandWave}=await import('../dist/hostile-carrier.mjs');
 const g=make(),d=g.orbitalDock;
 g.stageTime=14;updateDock(g,0);updateDock(g,0);
 clear(g);stepInterceptCommand(g,'escaped');wait(g);
 const command=g.interceptMission.command;
 for(const e of command.active)e.warning=0;
 rebalanceCommandWave(g,command);
 const attacker=command.active.find(e=>e.raidTarget==='wing');
 assert.ok(attacker);
 const victim=d.wings.find(w=>w.slot===attacker.raidWingSlot);
 damageWing(g,victim,999);
 g.time+=.05;
 rebalanceCommandWave(g,command);
 assert.ok(command.active.every(e=>e.raidTarget!=='wing'||d.wings.some(w=>w.slot===e.raidWingSlot&&!w.dead&&w.hp>0)));
});
test('a reassigned attacker cannot retain a conflicting leader formation or messenger escort order',async()=>{
 const {rebalanceCommandWave}=await import('../dist/hostile-carrier.mjs');
 const g=make(),d=g.orbitalDock;
 clear(g);stepInterceptCommand(g,'escaped');wait(g);
 const command=g.interceptMission.command;
 for(const e of command.active){e.warning=0;e.leaderId=123;e.courierEscort=1;e.squad={id:'stale'};}
 d.hp=65;
 rebalanceCommandWave(g,command);
 const attackers=command.active.filter(e=>e.raidTarget==='dock');
 assert.ok(attackers.length>0);
 for(const e of attackers){assert.equal(e.leaderId,undefined);assert.equal(e.courierEscort,0);assert.equal(e.squad,undefined);}
});

test('surviving allied wings increase finite reinforcement strength only when a new wave launches',()=>{
 const a=make(),b=make();
 for(const g of [a,b]){
  g.stageTime=17;updateDock(g,0);updateDock(g,0);
  clear(g);g.interceptMission.result='escaped';
  stepInterceptCommand(g,'escaped');
 }
 for(const w of a.orbitalDock.wings){w.hp=0;w.dead=true;}
 wait(a);wait(b);
 const ca=a.interceptMission.command,cb=b.interceptMission.command;
 assert.ok(cb.active.length>ca.active.length);
 assert.ok(cb.active.length<=7&&ca.active.length>=3);
 const hulls=cb.active.map(e=>e.maxHp);
 damageWing(b,b.orbitalDock.wings[0],999);
 wait(b);assert.deepEqual(cb.active.map(e=>e.maxHp),hulls);
 assert.equal(cb.waves,1);
});

test('anti-wing shots lead a moving ally without changing the shot damage or speed',async()=>{
 const {attackEnemy}=await import('../dist/weaponry.mjs');
 const g=make();g.stageTime=6;updateDock(g,0);
 const w=g.orbitalDock.wings[0];Object.assign(w,{x:0,y:0,vx:0,vy:170});
 const e=g.spawnEnemy('hunter',-240,0);Object.assign(e,{raidTarget:'wing',raidWingSlot:w.slot,fire:0});
 g.hostile=[];attackEnemy(g,e);
 assert.equal(g.hostile.length,1);
 const shot=g.hostile[0];assert.equal(shot.forWing,w.slot);assert.equal(shot.damage,7);
 assert.ok(shot.vy>0&&Math.abs(Math.hypot(shot.vx,shot.vy)-310)<1e-6);
});
