import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {playerRockContacts} from '../dist/asteroid-impact.mjs';
import {separate} from '../dist/navigation.mjs';
const make=()=>new Game({mode:'flight',manualFlight:true,random:()=>.51});
test('manual start holds the mission clock and position until explicit activation',()=>{
 const g=make(),p=g.player,x=p.x,y=p.y;
 for(let i=0;i<180;i++)g.update(1/60);
 assert.equal(g.flightAwaiting,'launch');assert.equal(g.time,0);assert.equal(p.x,x);assert.equal(p.y,y);
 assert.equal(g.dash(),false);g.setSteer(1);g.update(1/60);assert.equal(g.time,0);
 assert.equal(g.startFlight(),true);assert.equal(g.startFlight(),false);g.setSteer(0);g.asteroids=[];g.asteroidTimer=999;
 for(let i=0;i<30;i++)g.update(1/60);
 assert.ok(g.time>0&&Math.hypot(p.vx,p.vy)>80);
});
test('a real high-energy resistant rock collision disengages propulsion without deleting momentum',()=>{
 const g=make();g.startFlight();const p=g.player;
 Object.assign(p,{x:-40,y:0,vx:300,vy:45,angle:0});g.asteroids=[{x:0,y:0,r:38,hp:100,maxHp:100,rockId:'test:hard'}];
 playerRockContacts(g);assert.equal(g.flightAwaiting,'impact');assert.equal(p.vy,45);assert.ok(p.vx<100);
 g.asteroids=[];g.asteroidTimer=999;const vx=p.vx,vy=p.vy,x=p.x;
 for(let i=0;i<15;i++)g.update(1/60);
 assert.equal(p.vx,vx);assert.equal(p.vy,vy);assert.ok(Math.abs(p.x-x-vx*.25)<1e-6);
 assert.equal(g.dash(),false);assert.equal(g.startFlight(),true);g.update(1/60);assert.ok(p.vx>vx);
});
test('light impacts do not disengage; multiple real fighter contacts can accumulate',()=>{
 const g=make();g.startFlight();const p=g.player;
 Object.assign(p,{x:0,y:0,vx:50,vy:0});
 const e=g.spawnEnemy('scout',19,0);Object.assign(e,{vx:0,vy:0,warning:0});
 separate(e,g);assert.equal(g.flightAwaiting,null);
 g.enemies=[];
 for(let i=0;i<5&&g.flightAwaiting===null;i++){
  Object.assign(p,{x:0,y:0,vx:100,vy:0});
  const f=g.spawnEnemy('scout',19,0);Object.assign(f,{vx:-5,vy:0,warning:0});separate(f,g);g.enemies=[];
 }
 assert.equal(g.flightAwaiting,'impact');
});
test('legacy games retain automatic launch; pause and reserve do not arm a second initial launch',()=>{
 const old=new Game({mode:'flight',random:()=>.51});old.update(1/60);assert.ok(old.time>0);
 const g=make();g.pause();assert.equal(g.startFlight(),false);g.resume();assert.equal(g.startFlight(),true);
 assert.equal(g.flightAwaiting,null);
});
