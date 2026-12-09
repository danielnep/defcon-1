import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {refreshAsteroids,contact,separate} from '../dist/navigation.mjs';
import {playerRockContacts,damageRock,rockMaxHp,ROCK_IMPACT} from '../dist/asteroid-impact.mjs';
const make=(mode='campaign',reserveEnabled=false)=>{
 const g=new Game({mode,reserveEnabled,random:()=>.99});
 g.asteroids=[];g.asteroidTimer=999;g.spawnTimer=999;g.escorts=[];g.player.invul=0;g.drain();return g;
};
const rock=(x=0,y=0,r=22)=>({x,y,r,rockId:'test:'+x+':'+y,layer:1});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const place=(g,r,vx,vy=0)=>Object.assign(g.player,{x:r.x-r.r-g.player.r+.5,y:r.y,vx,vy,angle:.73,turnRate:.31});
const events=(g,type)=>g.events.filter(e=>e.type===type);
const hit=(g,r,vx,vy=0)=>{place(g,r,vx,vy);playerRockContacts(g);};
const release=(g,r,seconds=.4)=>{g.player.x=r.x-300;g.time+=seconds;playerRockContacts(g);};
test('contato raspando quebra sem cortar o deslocamento lateral ou mudar a proa',()=>{
 const g=make(),r=rock();g.asteroids=[r];g.setInput(.4,.2);
 const input={...g.input},shield=g.player.shield,hp=g.player.hp;
 hit(g,r,100,200);
 near(g.player.vx,100*ROCK_IMPACT.breakRetention);near(g.player.vy,200);
 near(g.player.angle,.73);near(g.player.turnRate,.31);assert.deepEqual(g.input,input);
 assert.equal(g.player.shield,shield);assert.equal(g.player.hp,hp);
 assert.equal(r.hp,0);assert.equal(events(g,'rock:break').length,1);
});
test('large rock cracks on touch, remains physical and can be destroyed by laser',()=>{
 const g=make(),r=rock(0,0,40);g.asteroids=[r];
 hit(g,r,215,70);assert.ok(r.hp>0&&r.hp<r.maxHp);
 assert.equal(g.asteroids.length,1);assert.equal(events(g,'rock:break').length,0);
 assert.ok(g.player.vx<0);near(g.player.vy,70);
 const after=r.hp;
 for(let i=0;i<8;i++){g.time+=.01;hit(g,r,215,70);}
 assert.equal(r.hp,after);assert.equal(events(g,'rock:impact').length,1);
 for(let i=0;i<20;i++){g.time+=.4;hit(g,r,215,70);}
 assert.equal(r.hp,1);assert.ok(g.asteroids.includes(r));assert.equal(events(g,'rock:break').length,0);
 assert.equal(damageRock(g,r,r.hp,{source:'laser',owner:'player'}),true);
 assert.equal(events(g,'rock:break').length,1);
});
test('heavy impact breaks a rock once, permits forward momentum and leaves enemies/loot unchanged',()=>{
 const g=make(),r=rock();g.asteroids=[r];const loot={x:200,y:300};g.pickups=[loot];const enemies=g.enemies;
 hit(g,r,920,70);
 assert.equal(r.hp,0);assert.equal(g.asteroids.length,0);
 near(g.player.vx,920*ROCK_IMPACT.breakRetention);near(g.player.vy,70);
 assert.equal(events(g,'rock:impact').length,1);assert.equal(events(g,'rock:break').length,1);
 assert.equal(events(g,'rock:break')[0].hp,0);assert.equal(events(g,'dead').length,0);
 assert.equal(g.enemies,enemies);assert.equal(g.pickups[0],loot);
 g.asteroids=[r];hit(g,r,920);assert.equal(events(g,'rock:break').length,1);
});
test('cell reload preserves partial HP and never resurrects a broken field rock in the same run',()=>{
 const g=make();g.asteroidCell=null;refreshAsteroids(g);
 const original=g.asteroids[0],id=original.rockId,origin={x:g.player.x,y:g.player.y};
 damageRock(g,original,15,{source:'laser'});const hp=original.hp;assert.ok(hp>0&&hp<rockMaxHp(original));
 Object.assign(g.player,{x:100000,y:100000});g.time+=1;playerRockContacts(g);refreshAsteroids(g);
 Object.assign(g.player,origin);refreshAsteroids(g);
 let r=g.asteroids.find(r=>r.rockId===id);assert.equal(r.hp,hp);
 release(g,r);damageRock(g,r,r.hp,{source:"laser"});assert.equal(r.hp,0);
 Object.assign(g.player,{x:100000,y:100000});refreshAsteroids(g);
 Object.assign(g.player,origin);refreshAsteroids(g);
 assert.ok(!g.asteroids.some(r=>r.rockId===id));
 const fresh=new Game({random:()=>.99});assert.ok(fresh.asteroids.some(r=>r.rockId===id&&r.hp===r.maxHp));
});
test('high-speed hit uses real shield, invulnerability and optional reserve; dead emitted once',()=>{
 for(const reserve of [false,true]){
  const g=make('campaign',reserve),r=rock();g.asteroids=[r];
  const shield=g.player.shield;hit(g,r,920);
  assert.equal(g.player.shield,shield-3);assert.equal(g.player.hp,g.player.maxHp);
  const inv=rock(300);g.asteroids=[inv];g.player.invul=1;const before=g.player.shield;hit(g,inv,920);
  assert.equal(g.player.shield,before);
  const fatal=rock(600);g.asteroids=[fatal];Object.assign(g.player,{hp:1,shield:0,invul:0});hit(g,fatal,920);
  if(reserve){assert.equal(g.state,'playing');assert.ok(g.player.hp>0);assert.equal(events(g,'reserve').length,1);assert.equal(events(g,'dead').length,0);
   const second=rock(900);g.asteroids=[second];Object.assign(g.player,{hp:1,shield:0,invul:0});hit(g,second,920);
  }
  assert.equal(g.player.hp,0);assert.equal(g.state,'dead');assert.equal(events(g,'dead').length,1);
  g.update(.04);assert.equal(events(g,'dead').length,1);
 }
});
test('nonplayer contact stays unchanged and decorative layers never enter player collision list',()=>{
 const g=make('flight');const scenery=rock(0);g.decorativeRocks=[scenery];g.asteroids=[];
 place(g,scenery,215);const before={...g.player};playerRockContacts(g);
 assert.deepEqual(g.player,before);assert.equal(events(g,'rock:impact').length,0);
 const a={x:-33.5,y:0,r:12,vx:100,vy:200};contact(a,scenery,true);near(a.vx,-48);near(a.vy,200);
 // Exercise the actual flight update: collision without spawning opponents.
 const r=rock(200);g.asteroids=[r];place(g,r,215);g.player.angle=0;
 g.update(1/60);assert.ok(events(g,'rock:impact').length===1);assert.equal(g.enemies.length,0);assert.equal(g.boss,null);
});
test('attached guardian and autonomous escort retain their existing protection rules',()=>{
 for(const role of ['guardian','assault']){
  const g=make(),r=rock();g.asteroids=[r];g.player.shield=0;
  const hp=g.player.hp;
  const ally={role,absorb(){g.emit('guardianBlock');return true;},protect(){g.emit('escortProtect');return true;}};
  g.escorts=[ally];hit(g,r,920);
  assert.equal(g.player.hp,hp);
  assert.equal(events(g,role==='guardian'?'guardianBlock':'escortProtect').length,1);
 }
});
test('resting or separating overlaps are resolved without damage or impact events',()=>{
 const g=make(),r=rock();g.asteroids=[r];const hp=g.player.hp;
 hit(g,r,0);hit(g,r,-100);
 assert.equal(events(g,'rock:impact').length,0);assert.equal(g.player.hp,hp);
});
test('enemy hull respects mass and resistance of large rocks',()=>{
 const g=make('endless'),r=rock(150,0,40);g.asteroids=[r];
 const e=g.spawnEnemy('scout',90,0);e.warning=0;
 Object.assign(e,{x:r.x-r.r-e.r+.5,y:r.y,vx:2,vy:40});
 const hp=e.hp;separate(e,g);
 assert.ok(r.hp>0&&r.hp<r.maxHp);assert.equal(g.asteroids.length,1);assert.equal(e.hp,hp);
 assert.equal(events(g,'rock:impact')[0].owner,'enemy');near(e.vy,40);assert.ok(e.vx<0);
});
test('field has more reachable destructible variety, stable placement and bounded bodies',()=>{
 const g=make('flight');g.asteroidCell=null;refreshAsteroids(g);
 const initial=g.asteroids.map(r=>[r.rockId,r.x,r.y,r.r]);
 assert.ok(initial.length>=13&&initial.length<=18,initial.length);
 assert.ok(initial.some(([id,x,y])=>id.endsWith(':b')&&y<0&&Math.abs(x)<70));
 Object.assign(g.player,{x:100000,y:100000});refreshAsteroids(g);
 Object.assign(g.player,{x:0,y:0});refreshAsteroids(g);
 assert.deepEqual(g.asteroids.map(r=>[r.rockId,r.x,r.y,r.r]),initial);
});
