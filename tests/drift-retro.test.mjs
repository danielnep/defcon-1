import test from 'node:test';
import assert from 'node:assert/strict';
import {flightThrust} from '../dist/navigation.mjs';
import {Game} from '../dist/engine.mjs';
test('retro braking applies both axial and lateral force rather than ambient damping',()=>{
 const p={x:0,y:0,vx:230,vy:140},q={...p};
 flightThrust(p,0,230,false,.04,1,true);
 flightThrust(q,0,230,false,.04,1,false);
 assert.ok(p.vx<q.vx&&p.vy<q.vy&&p.vy>100&&p.retroLevel>.2&&p.trimLevel>0);
});
test('assault ship travels a different path from the pilot and changes heading gradually',()=>{
 const g=new Game({random:()=>.51});g.asteroids=[];g.player.invul=500;g.fireTimer=500;
 g.spawnBoss(false);const boss=g.boss;boss.warning=0;
 const initial={x:boss.x,y:boss.y,angle:boss.angle};
 let rotation=0;for(let i=0;i<120;i++){const previous=boss.angle;g.setSteer(.4);g.update(1/60);rotation+=Math.abs(Math.atan2(Math.sin(boss.angle-previous),Math.cos(boss.angle-previous)));}
 assert.ok(Math.hypot(boss.x-initial.x,boss.y-initial.y)>30);
 assert.ok(boss.trail.length>3);
 assert.ok(rotation>.3);
});
