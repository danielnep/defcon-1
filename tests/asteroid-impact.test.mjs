import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {refreshAsteroids,contact,separate} from '../dist/navigation.mjs';
import {playerRockContacts,rockMaxHp,ROCK_IMPACT} from '../dist/asteroid-impact.mjs';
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
test('glancing impact is light, preserves tangential drift, orientation and control',()=>{
 const g=make(),r=rock();g.asteroids=[r];g.setInput(.4,.2);
 const input={...g.input},shield=g.player.shield,hp=g.player.hp;
 hit(g,r,100,200);
 near(g.player.vx,-65);near(g.player.vy,200);near(g.player.angle,.73);near(g.player.turnRate,.31);
 assert.deepEqual(g.input,input);
 assert.ok(Math.hypot(g.player.vx,g.player.vy)>Math.hypot(100,200)*.9);
 assert.equal(g.player.shield,shield);assert.equal(g.player.hp,hp);
 assert.ok(r.hp<r.maxHp&&r.hp>0);assert.equal(events(g,'rock:impact').length,1);
});
test('continuous contact, even after cooldown, does not repeatedly consume HP',()=>{
 const g=make(),r=rock();g.asteroids=[r];hit(g,r,215);const hp=r.hp;
 for(let i=0;i<120;i++){g.time+=1/60;hit(g,r,215);}
 assert.equal(r.hp,hp);assert.equal(events(g,'rock:impact').length,1);
 release(g,r);hit(g,r,215);assert.equal(events(g,'rock:impact').length,2);assert.ok(r.hp<hp);
});
test('separation inside cooldown does not reapply damage until a new contact',()=>{
 const g=make(),r=rock();g.asteroids=[r];hit(g,r,215);const hp=r.hp;
 release(g,r,.05);hit(g,r,215);assert.equal(r.hp,hp);
 g.time+=1;hit(g,r,215);assert.equal(r.hp,hp);
 release(g,r);hit(g,r,215);assert.ok(r.hp<hp);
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
 hit(g,original,215);const hp=original.hp;assert.ok(hp>0&&hp<rockMaxHp(original));
 Object.assign(g.player,{x:100000,y:100000});g.time+=1;playerRockContacts(g);refreshAsteroids(g);
 Object.assign(g.player,origin);refreshAsteroids(g);
 let r=g.asteroids.find(r=>r.rockId===id);assert.equal(r.hp,hp);
 release(g,r);hit(g,r,920);assert.equal(r.hp,0);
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
test('two seconds of head-on thrust do not rearm contact; steering away and a genuine return break the same rock once',()=>{
 const g=make('flight'),r=rock();g.asteroids=[r];
 const p=g.player;Object.assign(p,{x:-36,y:0,vx:215,vy:0,angle:0,speed:215,invul:0});
 const tick=()=>g.update(1/60);
 for(let i=0;i<120;i++)tick();
 assert.equal(events(g,'rock:impact').length,1);
 assert.equal(r.hp,75);assert.equal(p.hp,78);assert.equal(p.shield,110);
 assert.ok(g.rockContacts.has(r.rockId));assert.ok(Math.hypot(p.x,p.y)>=p.r+r.r);
 g.setInput(0,1);
 let escaped=false;
 for(let i=0;i<90;i++){tick();if(!g.rockContacts.has(r.rockId)&&Math.hypot(p.vx,p.vy)>150){escaped=true;break;}}
 assert.ok(escaped,'real separation with recovered velocity');assert.equal(events(g,'rock:impact').length,1);
 // Turn back with the genuine flight controller, then use its normal dash.
 for(let i=0;i<240&&g.asteroids.length;i++){
  g.setInput(-p.x,-p.y);
  const a=Math.atan2(-p.y,-p.x),distance=Math.hypot(p.x,p.y);
  if(Math.abs(Math.atan2(Math.sin(a-p.angle),Math.cos(a-p.angle)))<.1&&distance>70&&distance<190&&p.dashCd===0)g.dash();
  tick();
 }
 assert.equal(g.asteroids.length,0);assert.equal(events(g,'rock:impact').length,2);
 assert.equal(events(g,'rock:break').length,1);assert.equal(p.hp,78);
 assert.equal(p.shield,110,'existing dash invulnerability remains intact');
 assert.equal(g.enemies.length,0);assert.equal(g.state,'playing');
});
test('small edge excursions after cooldown do not rearm the contact; tangential velocity remains free',()=>{
 const g=make('flight'),r=rock();g.asteroids=[r];hit(g,r,215);
 g.time+=.5;g.player.x=-44;g.player.y=0;playerRockContacts(g);
 assert.ok(g.rockContacts.has(r.rockId));
 hit(g,r,100,180);near(g.player.vx,0);near(g.player.vy,180);
 assert.equal(events(g,'rock:impact').length,1);assert.equal(r.hp,75);
});

test('head-on boost can break the largest playable rock but a glancing hit does not',()=>{
 const g=make('flight'),r=rock(0,0,40);g.asteroids=[r];
 hit(g,r,100,300);assert.ok(r.hp>0&&r.hp<r.maxHp);
 release(g,r);hit(g,r,g.ship.speed*1.65,200);
 assert.equal(r.hp,0);near(g.player.vx,g.ship.speed*1.65*ROCK_IMPACT.breakRetention);near(g.player.vy,200);
});
test('enemy movement separation uses the same rock physics and an independent contact latch',()=>{
 const g=make('endless'),r=rock(150,0,40);g.asteroids=[r];
 const e=g.spawnEnemy('scout',90,0);e.warning=0;
 const position=(speed,across=0)=>Object.assign(e,{x:r.x-r.r-e.r+.5,y:r.y,vx:speed,vy:across});
 position(e.speed,40);const hp=e.hp;separate(e,g);
 assert.ok(r.hp>0&&r.hp<r.maxHp);near(e.vy,40);assert.equal(e.hp,hp);
 assert.equal(events(g,'rock:impact')[0].owner,'enemy');
 for(let i=0;i<90;i++){g.time+=1/60;position(e.speed,40);separate(e,g);}
 assert.equal(events(g,'rock:impact').length,1);
 g.time+=.35;Object.assign(e,{x:0,y:0});separate(e,g);
 position(e.speed*1.7,40);separate(e,g);
 assert.equal(r.hp,0);assert.equal(g.asteroids.length,0);assert.equal(e.hp,hp-1);
 const breaks=events(g,'rock:break');assert.equal(breaks.length,1);assert.equal(breaks[0].source,'collision');assert.equal(breaks[0].owner,'enemy');
 near(e.vx,e.speed*1.7*ROCK_IMPACT.breakRetention);near(e.vy,40);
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
