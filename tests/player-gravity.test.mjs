import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {Gravity, beforePlayerGravity, afterPlayerGravity,segmentDistance} from '../dist/gravity-player.mjs';
const quiet=g=>{g.spawnTimer=999;g.asteroidTimer=999;g.asteroids=[];return g;}
test('anomalies default off, and free flight always excludes the new player hazards',()=>{
 assert.equal(new Game({mode:'endless'}).playerAnomalies.length,0);
 assert.equal(new Game({mode:'endless',anomaly:true}).playerAnomalies.length,2);
 assert.equal(new Game({mode:'flight',anomaly:true}).playerAnomalies.length,0);
});
test('a swept hit uses ordinary defeat or the single reserve, without a duplicate',()=>{
 for(const reserveEnabled of [false,true]){
  const g=quiet(new Game({mode:'endless',reserveEnabled}));
  const f=new Gravity('vortex',{x:0,y:0,radius:120,core:20});g.playerAnomalies=[f];
  Object.assign(g.player,{x:30,y:0});afterPlayerGravity(g,{x:-30,y:0});
  assert.equal(g.state,reserveEnabled?'playing':'dead');
  assert.equal(g.drain().filter(e=>e.type===(reserveEnabled?'reserve':'dead')).length,1);
  if(reserveEnabled){
    afterPlayerGravity(g,{x:-30,y:0});assert.equal(g.drain().filter(e=>e.type==='reserve'||e.type==='dead').length,0);
    f.step(1,g.player);f.step(2,{x:135,y:0});Object.assign(g.player,{x:30,y:0});
    afterPlayerGravity(g,{x:-30,y:0});assert.equal(g.state,'dead');
  }
 }
});
test('distortion announces entry, temporarily reduces control and restores on exit',()=>{
 const g=quiet(new Game({mode:'endless'}));g.playerAnomalies=[new Gravity('distortion',{radius:100})];
 Object.assign(g.player,{x:15,y:0});beforePlayerGravity(g,1/60);g.time=.64;
 assert.equal(beforePlayerGravity(g,1/60).control,0);
 g.player.x=120;assert.equal(beforePlayerGravity(g,1/60).control,1);
 const events=g.drain().map(e=>e.type);assert.ok(events.includes('gravity:warning')&&events.includes('gravity:control-restored'));
 assert.ok(segmentDistance(0,0,{x:-40,y:21},{x:22,y:21})>20);
});

test('distortion is tangible across a near-two-second exposure and releases immediately outside',()=>{
 const field=new Gravity('distortion',{radius:180});
 const p={x:45,y:0};field.step(10,p);
 assert.equal(field.step(10.25,p).control,.32);
 assert.equal(field.step(10.8,p).control,0);
 assert.equal(field.step(11.6,p).control,.55);
 assert.equal(field.step(12.21,p).control,1);
 p.x=250;field.step(13,p);p.x=45;field.step(14,p);
 assert.equal(field.step(14.7,p).control,0);
 p.x=250;assert.equal(field.step(14.8,p).control,1);
});
test('stronger vortex has real pull but boosting can overcome it',()=>{
 const g=quiet(new Game({mode:'endless'}));
 const f=new Gravity('vortex',{radius:188,core:24});g.playerAnomalies=[f];
 Object.assign(g.player,{x:35,y:0,vx:0,vy:0,dashTime:0});beforePlayerGravity(g,1/60);
 assert.ok(g.player.vx<-12);
 Object.assign(g.player,{vx:0,vy:0,dashTime:.3});beforePlayerGravity(g,1/60);
 assert.ok(g.player.vx>=-7.17&&g.player.vx<0);
});
