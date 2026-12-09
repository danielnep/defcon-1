import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {damageWing,updateDock,orderOrbitalWing} from '../dist/orbital-defense.mjs';
const make=()=>new Game({orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});
function setup(){
 const g=make();g.stageTime=14;g.time=14;updateDock(g,0);updateDock(g,0);
 return g;
}
const copy=v=>JSON.parse(JSON.stringify(v));
test('checkpoint preserves recall, allocation and ally damage across reload',()=>{
 const g=setup(),d=g.orbitalDock;
 orderOrbitalWing(g,'split',75);orderOrbitalWing(g,'recall');damageWing(g,d.wings[0],15);damageWing(g,d.wings[1],999);
 const save=copy(g.dockCheckpoint()),fresh=make();
 assert.equal(fresh.restoreDockCheckpoint(save),true);
 const restored=fresh.orbitalDock;
 assert.equal(restored.wingAttack,75);assert.equal(restored.wingRecall,true);
 assert.equal(restored.wings[0].hp,45);assert.equal(restored.wings[1].dead,true);
 assert.deepEqual(fresh.dockCheckpoint(),save);
});
test('malformed nested save is rejected without mutating carrier, pilot or reserve',()=>{
 const g=setup(),base=copy(g.dockCheckpoint()),p={x:g.player.x,y:g.player.y,reserveUsed:g.player.reserveUsed};
 const corruptions=[
  s=>{s.regions[0]=null;},
  s=>{s.robots[0]=null;},
  s=>{s.wings[0]=null;},
  s=>{s.wings[0].hp=999;},
  s=>{s.wings[0].r=-10;},
  s=>{s.wings[0].dead=true;},
  s=>{s.wings[1].slot=s.wings[0].slot;},
  s=>{s.wingAttack=101;},
  s=>{s.wingRecall='true';}
 ];
 for(const corrupt of corruptions){
  const invalid=copy(base);corrupt(invalid);
  assert.doesNotThrow(()=>assert.equal(g.restoreDockCheckpoint(invalid),false));
  assert.deepEqual(g.dockCheckpoint(),base);
  assert.deepEqual({x:g.player.x,y:g.player.y,reserveUsed:g.player.reserveUsed},p);
 }
});
test('legacy checkpoint defaults safely and arbitrary properties do not enter simulation',()=>{
 const g=setup(),save=copy(g.dockCheckpoint());
 delete save.wingAttack;delete save.wingRecall;delete save.wings[0].hp;delete save.wings[0].maxHp;delete save.wings[0].dead;
 save.wings[0].unrecognized='must not enter simulation';
 const fresh=make();assert.equal(fresh.restoreDockCheckpoint(save),true);
 assert.equal(fresh.orbitalDock.wingAttack,50);assert.equal(fresh.orbitalDock.wingRecall,false);
 assert.equal(fresh.orbitalDock.wings[0].hp,60);
 assert.equal(fresh.orbitalDock.wings[0].unrecognized,undefined);
});

test('matrix checkpoint keeps actual sortie and shot delays and does not silently disable a pending response',async()=>{
 const {spawnHostileCarrier,hitHostileCarrier}=await import('../dist/hostile-carrier.mjs');
 const g=setup(),h=spawnHostileCarrier(g);
 hitHostileCarrier(g,30);h.nextShot=g.time+2.25;h.nextWing=g.time+.6;h.raidSent=false;h.bayUntil=g.time+1;
 const save=copy(g.dockCheckpoint()),r=make();r.time=100;
 assert.equal(r.restoreDockCheckpoint(save),true);
 assert.equal(r.hostileCarrier.nextShot,102.25);
 assert.ok(Math.abs(r.hostileCarrier.nextWing-100.6)<1e-8);
 assert.equal(r.hostileCarrier.raidSent,false);assert.equal(r.hostileCarrier.bayUntil,101);
});
test('invalid capital counters and boolean state are rejected atomically',async()=>{
 const {spawnHostileCarrier}=await import('../dist/hostile-carrier.mjs');
 const g=setup();spawnHostileCarrier(g);const before=copy(g.dockCheckpoint());
 for(const invalid of [{wingCount:-1},{cycles:1.2},{pilotDamage:1e6},{alarm:'false'},{dead:0},{nextShotIn:-1}]){
  const bad=copy(before);Object.assign(bad.hostile,invalid);bad.x+=99;
  assert.equal(g.restoreDockCheckpoint(bad),false);
  assert.deepEqual(g.dockCheckpoint(),before);
 }
});
test('repair pause and cumulative structural damage survive save and restore',async()=>{
 const {damageDock}=await import('../dist/orbital-defense.mjs');
 const g=setup(),d=g.orbitalDock;damageDock(g,30,{x:d.x+d.r,y:d.y});
 const save=copy(g.dockCheckpoint()),r=make();
 assert.equal(r.restoreDockCheckpoint(save),true);
 assert.equal(r.orbitalDock.damageTaken,d.damageTaken);
 assert.equal(r.orbitalDock.hit,d.hit);
 assert.equal(r.orbitalDock.fieldHit,d.fieldHit);
 assert.equal(r.orbitalDock.fieldAngle,d.fieldAngle);
});

test('checkpoint re-bases wing age when the restored sector clock predates the reserve snapshot',()=>{
 const g=setup(),d=g.orbitalDock;
 g.time=34;
 const age=g.time-d.wings[0].launchAt;
 const save=copy(g.dockCheckpoint()),fresh=make();
 fresh.time=2;
 assert.equal(fresh.restoreDockCheckpoint(save),true);
 assert.equal(fresh.time-fresh.orbitalDock.wings[0].launchAt,age);
 assert.deepEqual(fresh.dockCheckpoint(),save);
});
test('legacy future launch timestamps cannot trap a restored wing in its entry animation',()=>{
 const g=setup(),save=copy(g.dockCheckpoint()),fresh=make();
 delete save.wingClock;
 save.wings[0].launchAt=20;save.wings[1].launchAt=22;
 fresh.time=2;
 assert.equal(fresh.restoreDockCheckpoint(save),true);
 assert.ok(fresh.orbitalDock.wings.every(w=>w.launchAt<=fresh.time));
});
test('unknown clock encodings and positive relative launch offsets fail atomically',()=>{
 const g=setup(),save=copy(g.dockCheckpoint());
 for(const change of [s=>s.wingClock='unknown',s=>{s.wingClock='relative';s.wings[0].launchAt=2;}]){
  const bad=copy(save);change(bad);bad.x+=100;
  assert.equal(g.restoreDockCheckpoint(bad),false);
  assert.deepEqual(g.dockCheckpoint(),save);
 }
});
