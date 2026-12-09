import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {sceneryShower,updateAsteroidShowers,SHOWER_CAP} from '../dist/asteroid-showers.mjs';
import {STAR_PLANES} from '../dist/scenery.mjs';
import {refreshAsteroids} from '../dist/navigation.mjs';
import {damageRock,rockMaxHp,playerRockContacts} from '../dist/asteroid-impact.mjs';
import {Renderer} from '../dist/render.mjs';
import {PropulsionFX} from '../dist/propulsion-fx.mjs';
import {PlayerWake} from '../dist/player-wake.mjs';
import {RockFragments} from '../dist/rock-fragments.mjs';
import {ContactBursts} from '../dist/impact-visual.mjs';
import {ShipDestruction} from '../dist/player-implosion.mjs';
const rock=(x,y,r,oreRoll=.99)=>({rockId:'fixture:'+x+':'+y,x,y,r,seed:3,oreRoll});
test('five distant sheets and independent analytic scenery showers have bounded count and varying directions',()=>{
 assert.equal(STAR_PLANES.length,5);assert.ok(STAR_PLANES.every(p=>p>0&&p<.5));
 const seen=new Set();let max=0;
 for(let t=0;t<90;t+=.1){const list=[];for(let layer=0;layer<2;layer++)sceneryShower(t,layer,430,820,(...r)=>list.push(r));
  max=Math.max(max,list.length);for(const r of list){assert.ok(r.every(Number.isFinite));seen.add(r[3]);}}
 assert.ok(max>3&&max<=12);assert.ok(seen.size>=8);
});
test('physical showers move, keep identity through streaming and expire without a persistent damage ledger',()=>{
 const g=new Game({mode:'flight',random:()=>.51});g.asteroids=[];g.rockShower={serial:0,next:0};
 updateAsteroidShowers(g,0);const r=g.asteroids[0],x=r.x,y=r.y;
 assert.ok(r.shower&&r.hp>0&&Math.hypot(r.vx,r.vy)>0);assert.ok(g.asteroids.length<=SHOWER_CAP);
 updateAsteroidShowers(g,.5);assert.ok(Math.hypot(r.x-x,r.y-y)>40);
 g.player.x+=710;refreshAsteroids(g);assert.ok(g.asteroids.includes(r));
 damageRock(g,r,1,{source:'shot',owner:'player'});assert.ok(!g.rockDamage.has(r.rockId));
 g.asteroidTimer=999;updateAsteroidShowers(g,20);assert.ok(!g.asteroids.some(x=>x.shower));
});
test('small moving rock deflects the ship and breaks; large rock cracks and survives',()=>{
 for(const radius of [12,42]){
  const g=new Game({mode:'flight',random:()=>.5}),p=g.player,r={...rock(0,0,radius),shower:true,vx:-100,vy:0,hp:rockMaxHp({r:radius}),maxHp:rockMaxHp({r:radius}),life:10};
  g.asteroids=[r];Object.assign(p,{x:-radius-11.5,y:0,vx:180,vy:60,angle:.2,invul:0});
  playerRockContacts(g);assert.ok(p.vx<180);assert.equal(p.vy,60);assert.equal(p.angle,.2);
  if(radius<30){assert.equal(r.hp,0);assert.equal(g.asteroids.length,0);}
  else{assert.ok(r.hp>0&&r.hp<r.maxHp);assert.equal(g.asteroids.length,1);}
 }
});
test('ordinary cannon damages a large rock and a reward is optional, once per destruction',()=>{
 const g=new Game({random:()=>.99});g.asteroidTimer=999;g.spawnTimer=999;g.player.invul=999;g.rockLaser.acquired=true;g.rockLaser.player.ready=999;
 Object.assign(g.player,{x:0,y:0,angle:0,vx:0,vy:0});
 const r=rock(100,0,38,.1),empty=rock(300,0,10,.9);g.asteroids=[r,empty];
 const shot=damage=>g.bullets.push({x:80,y:0,vx:1000,vy:0,life:1,r:3,damage});
 shot(20);g.update(1/60);assert.ok(r.hp>0&&r.hp<r.maxHp);
 shot(999);g.update(1/60);assert.ok(!g.asteroids.includes(r));assert.equal(g.pickups.filter(x=>x.type==='ore').length,1);
 damageRock(g,empty,999,{source:'shot',owner:'player'});assert.equal(g.pickups.filter(x=>x.type==='ore').length,1);
 assert.equal(damageRock(g,empty,999,{source:'shot',owner:'player'}),false);
});
test('free flight expires invisible and exhausted effects and collects mineral without combat',()=>{
 const g=new Game({mode:'flight',random:()=>.51});g.asteroids=[];g.asteroidTimer=999;g.rockLaser.nextPickup=999;
 g.particles=[{x:1e6,y:1e6,vx:0,vy:0,life:20,total:20},{x:0,y:0,vx:0,vy:0,life:.05,total:.05}];
 g.rewards.drop(g,g.player.x,g.player.y,'ore',2);
 for(let i=0;i<10;i++)g.update(1/60);
 assert.equal(g.particles.length,0);assert.equal(g.pickups.length,0);assert.equal(g.cores,2);
});
test('returning to menu clears all temporary visual objects and old game references',()=>{
 const g=new Game({mode:'flight'}),r={rockFragments:new RockFragments(),shipDestruction:new ShipDestruction(),contactBursts:new ContactBursts(),propulsionFX:new PropulsionFX(),playerWakeFX:new PlayerWake(),labels:[{}],wakePaths:[[{}],[{}]]};
 r.rockFragments.items.push({});r.rockFragments.seen.add('old');r.shipDestruction.items.push({});r.shipDestruction.run=g;r.contactBursts.items.push({});r.contactBursts.game=g;r.propulsionFX.particles.push({});r.propulsionFX.run=g;r.playerWakeFX.capture(g);
 Renderer.prototype.resetTransientEffects.call(r);
 for(const k of ['rockFragments','shipDestruction','contactBursts'])assert.equal(r[k].items.length,0);
 assert.equal(r.rockFragments.seen.size,0);assert.equal(r.propulsionFX.particles.length,0);assert.equal(r.propulsionFX.run,null);assert.equal(r.contactBursts.game,null);assert.equal(r.playerWakeFX.game,null);assert.equal(r.labels.length,0);assert.ok(r.wakePaths.every(l=>!l.length));
});
