import test from 'node:test';
import assert from 'node:assert/strict';
import {flightThrust} from '../dist/navigation.mjs';
import {Game} from '../dist/engine.mjs';
import {updateBeams,turretMount} from '../dist/boss.mjs';

test('holding retro crosses zero, caps reverse speed and recovers progressively',()=>{
 const p={x:0,y:0,vx:240,vy:90};
 flightThrust(p,0,240,false,.05,1,true);
 assert.ok(p.vx>0 && p.vx<240 && p.vy>0);
 for(let i=0;i<120;i++)flightThrust(p,0,240,false,1/60,1,true);
 assert.equal(p.vx,-240*.32);
 flightThrust(p,0,240,false,1/60);
 assert.ok(p.vx<0 && p.vx>-240*.32);
 for(let i=0;i<90;i++)flightThrust(p,0,240,false,1/60);
 assert.equal(p.vx,240);
});

test('sweeping laser stays on rotating muzzle and turns at a limited angular rate',()=>{
 const g=new Game();g.spawnBoss(true);
 const b=g.boss;b.x=50;b.y=75;b.angle=0;
 const ray={side:1,angle:0,life:2,warning:1,width:7,length:850};
 g.beams=[ray];g.player.x=-200;g.player.y=200;
 for(let i=0;i<4;i++){
  b.angle+=.35;b.x+=10;const previous=ray.angle;
  updateBeams(g,.05);
  const mount=turretMount(b,1);
  assert.ok(Math.abs(ray.x-mount.x-10*Math.cos(ray.angle))<1e-8);
  assert.ok(Math.abs(ray.y-mount.y-10*Math.sin(ray.angle))<1e-8);
  assert.ok(ray.angle>previous && ray.angle-previous<=.078);
 }
 b.hp=0;updateBeams(g,.02);assert.equal(g.beams.length,0);
});

test('leaders call one to three reinforcements and a defeated leader cancels the call',()=>{
 for(const [kills,count] of [[0,0],[3,1],[8,2],[16,3]]){
  const g=new Game();g.kills=kills;g.encounters.update(g,0);
  const leader=g.enemies[0];g.time+=5;g.encounters.update(g,0);
  assert.equal(g.enemies.filter(e=>e.leaderId===leader.id).length,count);
  g.encounters.update(g,0);assert.equal(g.enemies.length,count+1);
 }
 const g=new Game();g.kills=20;g.encounters.update(g,0);
 g.enemies[0].dead=true;g.time=6;g.encounters.update(g,0);
 assert.equal(g.enemies.filter(e=>!e.dead).length,0);
});

test('escorts steer to opposite flanks and switch to pursuit if the leader is lost',async()=>{
 const {moveEnemy}=await import('../dist/weaponry.mjs');
 const g=new Game({random:()=>.5});g.asteroids=[];g.kills=8;
 g.encounters.update(g,0);g.time=5;g.encounters.update(g,0);
 const [leader,left,right]=g.enemies;
 Object.assign(leader,{x:180,y:100,angle:0});
 for(const ally of [left,right]){
  Object.assign(ally,{x:-60,y:100,vx:0,vy:0});moveEnemy(g,ally,1/60);
 }
 assert.ok(left.vy<right.vy);
 leader.dead=true;moveEnemy(g,left,1/60);assert.equal(left.leaderId,undefined);
});

test('hostile aiming preview and first bolt share heading and muzzle',async()=>{
 const {attackEnemy}=await import('../dist/weaponry.mjs');
 const g=new Game();Object.assign(g.player,{x:160,y:30,vx:0,vy:140});
 const e=g.spawnEnemy('scout',0,0);e.weapon='bolt';e.fire=.2;
 attackEnemy(g,e);const preview=e.aimAngle;assert.ok(preview>Math.atan2(30,160));
 e.fire=0;attackEnemy(g,e);const shot=g.hostile[0];
 assert.ok(Math.abs(Math.atan2(shot.vy,shot.vx)-preview)<1e-8);
 assert.ok(Math.abs(shot.x-e.r*Math.cos(preview))<1e-8);
});

test('pilot earns visible Vórtex support through a cleared corridor, not a kill threshold',()=>{
 const g=new Game();g.stageKills=4;
 const old=g.spawnEnemy('scout',0,-150);old.warning=0;g.damageEnemy(old,1000);
 assert.equal(g.rendezvous,undefined);
 g.time=7;const foe=g.spawnEnemy('scout',0,-285);foe.warning=0;
 g.updateRendezvous();const gate=g.rendezvous;assert.ok(gate);
 Object.assign(g.player,{x:gate.x,y:gate.y,vx:160});
 g.time=8;g.updateRendezvous();assert.equal(gate.ready,false);assert.equal(g.assaultArrival,undefined);
 foe.x=gate.x+310;g.updateRendezvous();g.time=8.96;g.updateRendezvous();
 assert.equal(g.rendezvous,null);assert.ok(g.assaultArrival);assert.equal(g.escorts.length,0);
 g.time=10.02;g.updateRendezvous();g.updateRendezvous();
 assert.equal(g.escorts.filter(e=>e.role==='assault').length,1);
 assert.equal(g.events.filter(e=>e.type==='rendezvousDone').length,1);
 g.time=29;g.updateRendezvous();assert.equal(g.escorts.length,0);
});
test('offscreen enemy waits before firing upon reentry',async()=>{
 const {attackEnemy}=await import('../dist/weaponry.mjs');
 const g=new Game();g.resize(390,844);
 const e=g.spawnEnemy('scout',290,0);e.warning=0;e.fire=0;
 attackEnemy(g,e);assert.equal(g.hostile.length,0);assert.ok(e.fire>=.65);
 e.x=120;attackEnemy(g,e);assert.equal(g.hostile.length,0);
});

test('a returning enemy closes the corridor and unqualified modes never start it',()=>{
 for(const mode of ['flight','duel']){
  const g=new Game({mode});g.time=8;const e=g.spawnEnemy('scout',0,-270);e.warning=0;
  g.updateRendezvous();assert.equal(g.rendezvous,undefined);
 }
 const g=new Game();g.time=8;const e=g.spawnEnemy('scout',0,-270);e.warning=0;g.updateRendezvous();const gate=g.rendezvous;
 e.x=300;g.time=9;g.updateRendezvous();g.time=10;g.updateRendezvous();assert.equal(gate.ready,true);
 e.x=gate.x;e.y=gate.y;Object.assign(g.player,{x:gate.x,y:gate.y,vx:200});g.updateRendezvous();
 assert.equal(gate.ready,false);assert.equal(g.assaultArrival,undefined);
});
