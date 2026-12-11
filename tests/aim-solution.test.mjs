import test from 'node:test';
import assert from 'node:assert/strict';
import {interceptVector} from '../dist/aim-solution.mjs';
test('moving target intercept accounts for inherited pilot velocity',()=>{
 const p={x:0,y:0,vx:180,vy:30},e={x:0,y:-400,vx:160,vy:0},speed=835,inherit=.27;
 const lead=interceptVector(p,e,speed,inherit);assert.ok(lead.t>0&&lead.x>0);
 assert.ok(Math.abs(Math.hypot(lead.x,lead.y)-speed*lead.t)<1e-7);
 const bx=lead.x+p.vx*inherit*lead.t,by=lead.y+p.vy*inherit*lead.t;
 assert.ok(Math.abs(bx-(e.x+e.vx*lead.t))<1e-7);
 assert.ok(Math.abs(by-(e.y+e.vy*lead.t))<1e-7);
});
test('target outside projectile lifetime or escaping faster is not a solution',()=>{
 assert.equal(interceptVector({x:0,y:0},{x:2000,y:0,vx:0},835),null);
 assert.equal(interceptVector({x:0,y:0},{x:300,y:0,vx:900},835),null);
});
import {Game} from '../dist/engine.mjs';
test('actual forward lock accepts a moving enemy crossing the shot line without rotating the pilot',()=>{
 const g=new Game({random:()=>.51});g.enemies=[];const p=g.player;
 Object.assign(p,{x:0,y:0,vx:0,vy:0,angle:-Math.PI/2});
 const e=g.spawnEnemy('scout',90,-400);Object.assign(e,{vx:-185,vy:0,warning:0,hp:100});
 const before=p.angle;assert.equal(g.forwardTarget(),e);assert.equal(p.angle,before);assert.ok(g.aimGuide);
 e.vx=185;assert.equal(g.forwardTarget(),null);
});
