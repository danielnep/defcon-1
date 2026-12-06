import test from 'node:test';
import assert from 'node:assert/strict';
import {flightThrust, aimHull} from '../dist/navigation.mjs';
import {Game} from '../dist/engine.mjs';
test('regular turn preserves sideways drift but dash damps it faster',()=>{
 const p={x:0,y:0,vx:0,vy:-230},d={...p};
 flightThrust(p,0,230,false,1/60);
 flightThrust(d,0,920,true,1/60);
 assert.ok(p.vx>0 && p.vy<-200 && p.y<0);
 assert.ok(Math.abs(d.vy)<Math.abs(p.vy));
 for(let i=0;i<17;i++) flightThrust(p,0,230,false,1/60);
 assert.ok(Math.abs(p.vy)>150);
 for(let i=0;i<48;i++) flightThrust(p,0,230,false,1/60);
 assert.ok(Math.abs(p.vy)<.001);
});
test('enemy hull cannot snap directly to a new course',()=>{
 const e={angle:0}; aimHull(e,Math.PI/2,4,1/60);
 assert.ok(e.angle>0&&e.angle<=4/60+1e-9);
});
test('player shots carry some sideways velocity while the hull aims forward',()=>{
 const g=new Game();g.asteroids=[];g.spawnTimer=100;
 g.player.vx=150;g.player.vy=-210;
 const e=g.spawnEnemy('scout',0,-310);e.warning=0;e.fire=100;e.speed=0;
 g.update(1/60);assert.ok(g.bullets.length);
 assert.ok(g.bullets.every(s=>s.vx>30&&s.vy<0));
});
