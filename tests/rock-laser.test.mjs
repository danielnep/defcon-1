import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {RockLaser,ROCK_LASER,predictRock,rayRock} from '../dist/rock-laser.mjs';
import {refreshAsteroids} from '../dist/navigation.mjs';
const rock=(x,y=0,r=22,id='rock')=>({x,y,r,rockId:id,seed:123,layer:1});
const setup=(mode='flight')=>{
 const g=new Game({mode,random:()=>.99});g.asteroidTimer=999;g.asteroids=[];g.spawnTimer=999;g.drain();
 Object.assign(g.player,{x:0,y:0,vx:215,vy:0,angle:0,speed:215,invul:0});return g;
};
const events=(g,type)=>g.events.filter(e=>e.type===type);
test('common acquisition is reachable in normal Voo Livre flight, without enemies',()=>{
 const g=setup();for(let i=0;i<150;i++)g.update(1/60);
 assert.equal(g.rockLaser.acquired,true);assert.equal(g.rockLaser.pickup,null);
 assert.equal(events(g,'rockLaser:acquired').length,1);
 assert.equal(g.enemies.length,0);assert.equal(g.boss,null);
});
test('prediction uses future muzzle and narrow local cone, ray requires actual intersection',()=>{
 const g=setup(),r=rock(220,25),decor={...rock(180,0,50,'decor'),collidable:false};
 g.asteroids=[r,decor,rock(-140,0,22,'behind')];
 const p=g.player,aim=predictRock(g,p);
 assert.equal(aim.rockId,'rock');assert.ok(Math.abs(aim.origin.x-(12+215*.24))<1e-7);
 assert.equal(rayRock({x:12,y:100},aim.angle,320,g.asteroids,g).rock,null);
 assert.equal(rayRock(aim.origin,aim.angle,320,g.asteroids,g).rock,r);
 assert.equal(predictRock({...g,asteroids:[decor]},p),null);
});
test('player destroys small rock, one shot one impact and one break, no HP loss',()=>{
 const g=setup(),r=rock(240);g.asteroids=[r];g.rockLaser.acquired=true;
 const hp=g.player.hp,shield=g.player.shield;
 for(let i=0;i<50;i++)g.update(1/60);
 assert.equal(g.asteroids.length,0);assert.equal(events(g,'rockLaser:shot').length,1);
 assert.equal(events(g,'rock:impact').length,1);assert.equal(events(g,'rock:break').length,1);
 assert.equal(g.player.hp,hp);assert.equal(g.player.shield,shield);
 assert.equal(g.rockDamage.get('rock').hp,0);
});
test('large rock takes two separate shots, cannot be damaged again during cooldown or after break',()=>{
 const g=setup(),r=rock(220,0,40);g.asteroids=[r];
 const body={x:0,y:0,vx:0,vy:0,angle:0,r:12},s=g.rockLaser.player;
 const step=(t)=>{g.time=t;g.rockLaser.step(g,body,s,'player');};
 step(0);step(.25);assert.equal(r.hp,151);assert.equal(events(g,'rock:impact').length,1);
 for(let i=1;i<90;i++)step(.25+i/60);
 assert.equal(events(g,'rock:impact').length,1);
 step(1.86);step(2.11);assert.equal(g.asteroids.length,0);
 assert.equal(events(g,'rock:impact').length,2);assert.equal(events(g,'rock:break').length,1);
 g.asteroids=[r];step(4);step(5);assert.equal(events(g,'rock:break').length,1);
});
test('a wrong prediction can miss; turning cancels charge; no global auto aim',()=>{
 const g=setup(),r=rock(230);g.asteroids=[r];const p=g.player,s=g.rockLaser.player;
 g.rockLaser.step(g,p,s,'player');assert.ok(s.charge);p.y=100;g.time=.25;g.rockLaser.step(g,p,s,'player');
 assert.equal(events(g,'rockLaser:shot')[0].hit,false);assert.equal(events(g,'rock:impact').length,0);
 p.y=0;g.time=2;g.rockLaser.step(g,p,s,'player');assert.ok(s.charge);p.angle=Math.PI;g.time=2.3;g.rockLaser.step(g,p,s,'player');
 assert.equal(events(g,'rockLaser:shot').length,1);assert.equal(p.angle,Math.PI);
});
test('equipped enemies use mineral beam only, with warning and separate cooldown',()=>{
 const g=setup('endless'),small=rock(200,0,22,'small'),large=rock(270,0,40,'large');g.asteroids=[small,large];
 const equipped={id:1,hp:40,warning:0,x:0,y:0,vx:0,vy:0,angle:0,r:12},other={...equipped,id:2};g.enemies=[equipped,other];
 const hp=g.player.hp,shield=g.player.shield;g.rockLaser.updateEnemies(g);
 assert.equal(g.rockLaser.enemies.size,1);g.time=.31;g.rockLaser.updateEnemies(g);
 assert.ok(g.rockLaser.enemies.get(1).charge);
 g.time=.56;g.rockLaser.updateEnemies(g);
 assert.equal(events(g,'rock:break').length,1);assert.equal(g.asteroids[0],large);
 g.time=2;g.rockLaser.updateEnemies(g);assert.equal(events(g,'rock:impact').length,1);
 g.time=3.37;g.rockLaser.updateEnemies(g);g.time=3.62;g.rockLaser.updateEnemies(g);assert.equal(large.hp,151);
 g.time=6.43;g.rockLaser.updateEnemies(g);g.time=6.68;g.rockLaser.updateEnemies(g);
 assert.equal(g.asteroids.length,0);assert.equal(events(g,'rock:break').length,2);assert.equal(events(g,'rock:impact').length,3);
 assert.equal(g.player.hp,hp);assert.equal(g.player.shield,shield);assert.equal(g.hostile.length,0);
 assert.ok(events(g,'rockLaser:shot').every(e=>e.owner==='enemy'));
});
test('two equipped emitters firing in same tick cannot duplicate a break; decoration remains outside ray',()=>{
 const g=setup('endless'),r=rock(200),d={...rock(150,0,40,'decor'),collidable:false};
 g.asteroids=[r,d];const body={x:0,y:0,vx:0,vy:0,angle:0,r:12};
 const s1={ready:0,charge:null},s2={ready:0,charge:null};g.rockLaser.step(g,body,s1,'player');g.rockLaser.step(g,body,s2,'enemy');
 g.time=.25;g.rockLaser.step(g,body,s1,'player');g.rockLaser.step(g,body,s2,'enemy');
 assert.equal(events(g,'rock:break').length,1);assert.equal(events(g,'rock:impact').length,1);assert.equal(d.hp,undefined);
});
test('laser HP persists across cell reload without consuming collision cooldown',()=>{
 const g=setup();g.asteroidCell=null;refreshAsteroids(g);const r=g.asteroids.reduce((a,b)=>a.r<b.r?a:b);
 const body={x:r.x-200,y:r.y,vx:0,vy:0,angle:0,r:12},state={ready:0,charge:null};
 g.rockLaser.step(g,body,state,'player');g.time=.25;g.rockLaser.step(g,body,state,'player');
 assert.equal(g.rockDamage.get(r.rockId).hp,0);
 assert.equal(g.rockDamage.get(r.rockId).lastImpact,undefined);
 g.player.x=10000;g.player.y=10000;refreshAsteroids(g);g.player.x=0;g.player.y=0;refreshAsteroids(g);
 assert.ok(!g.asteroids.some(a=>a.rockId===r.rockId));
});
