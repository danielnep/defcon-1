import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {migrateLegacySnapshot} from '../dist/progression.mjs';
const step=(g,seconds)=>{for(let i=0;i<Math.ceil(seconds*60);i++)g.update(1/60);};
const safe=g=>{g.spawnTimer=999;g.player.invul=999;};
const target=(g,type,x,y)=>{const e=g.spawnEnemy(type,x,y);e.warning=0;e.fire=999;return e;};
test('a migração preserva habilidades já conquistadas em checkpoints da edição anterior',()=>{
 const migrated=migrateLegacySnapshot({xp:138,flightTime:150});const g=new Game({progression:migrated});assert.equal(g.progression.levels.guardian,1);assert.equal(g.escorts.length,3);assert.equal(g.progression.levels.pulse,2);assert.deepEqual(migrateLegacySnapshot(g.progression.snapshot()),g.progression.snapshot());const fresh=new Game();assert.equal(fresh.progression.index,0);
});

test('progression is earned from collected enemy technology and skill, never idle flight or low HP',()=>{
 const g=new Game();safe(g);g.rewards.nextSalvageAt=999;step(g,30);assert.equal(g.progression.xp,0);g.player.hp=1;step(g,10);assert.equal(g.progression.xp,0);
 const e=target(g,'scout',g.player.x+100,g.player.y);g.damageEnemy(e,1000);assert.equal(g.progression.xp,4);assert.equal(g.pickups.filter(p=>p.type==='tech').length,1);g.killEnemy(e);assert.equal(g.pickups.filter(p=>p.type==='tech').length,1);const tech=g.pickups.find(p=>p.type==='tech');Object.assign(tech,{x:g.player.x,y:g.player.y});g.update(1/60);assert.equal(g.progression.xp,5);
 const bomber=target(g,'tank',g.player.x+100,g.player.y);g.damageEnemy(bomber,1000);assert.equal(g.progression.xp,11);const tech2=g.pickups.find(p=>p.type==='tech');Object.assign(tech2,{x:g.player.x,y:g.player.y});g.update(1/60);assert.equal(g.progression.xp,12);
});
test('fixed thresholds unlock visible upgrades in order and do not emit duplicates',()=>{
 const g=new Game();g.drain();g.progression.flightTime=600;g.progression.earn(138,g);assert.equal(g.progression.index,1);g.progression.earn(0,g);assert.equal(g.progression.index,1);for(let i=0;i<4;i++)g.progression.tick(30,g);assert.deepEqual(g.escorts.map(e=>e.role),['assault','interceptor','guardian']);
 assert.deepEqual(g.drain().filter(e=>e.type==='evolution').map(e=>e.key),['weapon','assault','interceptor','pulse','guardian']);
 g.progression.earn(0,g);assert.equal(g.drain().length,0);assert.equal(g.progression.levels.pulse,2);assert.equal(g.progression.next.xp,180);
});
test('minimum active flight keeps early upgrades spaced, freezes in pause and still requires XP',()=>{
 const g=new Game();safe(g);g.progression.earn(1000,g);assert.equal(g.progression.index,0);step(g,24);assert.equal(g.progression.index,0);g.pause();step(g,30);assert.equal(Math.round(g.progression.flightTime),24);g.resume();step(g,6.1);assert.equal(g.progression.levels.weapon,2);assert.equal(g.escorts.length,0);step(g,75);assert.equal(g.escorts.length,1);assert.equal(g.escorts[0].role,'assault');
 const noCombat=new Game();safe(noCombat);noCombat.rewards.nextSalvageAt=999;step(noCombat,180);assert.equal(noCombat.progression.index,0);
});
test('weapon evolution changes the frontal volley while leaving manual orientation intact',()=>{
 for(const [xp,count]of[[0,2],[18,3],[180,4]]){const g=new Game({progression:{xp,flightTime:600}});safe(g);g.escorts=[];target(g,'tank',0,-260);const heading=g.player.angle;g.update(1/60);assert.equal(g.bullets.length,count);assert.equal(g.player.angle,heading);assert.ok(g.bullets.every(s=>s.vy<0&&Math.abs(s.vx)<.001));}
});
test('assault escort can attack a side target without turning or firing the main ship',()=>{
 const g=new Game({progression:{xp:42,flightTime:600}});safe(g);target(g,'tank',150,0);const heading=g.player.angle;g.update(1/60);
 assert.equal(g.player.angle,heading);assert.equal(g.player.muzzle,0);assert.ok(g.bullets.some(s=>s.escort));assert.equal(g.player.targetId,null);
});
test('assault escort respects warning, range and an explicit maximum of three projectiles',()=>{
 const g=new Game({progression:{xp:500,flightTime:800}});safe(g);g.escorts=g.escorts.filter(e=>e.role==='assault');const e=target(g,'tank',150,0);e.warning=2;g.update(1/60);assert.equal(g.bullets.length,0);e.warning=0;e.x=900;g.update(1/60);assert.equal(g.bullets.length,0);e.x=150;g.update(1/60);assert.equal(g.bullets.filter(s=>s.escort).length,3);
});
test('Prisma intercepts only its allowed count, with cooldown and visible beams',()=>{
 const g=new Game({progression:{xp:286,flightTime:600}});safe(g);for(let i=0;i<4;i++)g.fireHostile(35+i*8,-50,0,1);g.fireHostile(500,-50,0,1);g.update(1/60);
 const e=g.escorts.find(e=>e.role==='interceptor');assert.equal(g.hostile.length,2);assert.equal(e.beams.length,3);assert.ok(e.cooldown>.5&&e.cooldown<.7);g.update(1/60);assert.equal(g.hostile.length,2);
});
test('Égide blocks finite charges then real damage; pause cannot replenish a charge',()=>{
 const g=new Game({progression:{xp:350,flightTime:600}});g.spawnTimer=999;g.escorts=g.escorts.filter(e=>e.role!=='assault');const guardian=g.escorts.find(e=>e.role==='guardian');g.player.shield=0;
 for(let i=0;i<2;i++){g.player.invul=0;assert.equal(g.hurt(14),false);assert.equal(g.player.hp,78);}assert.equal(guardian.charges,0);
 g.player.invul=0;g.hurt(14);assert.equal(g.player.hp,55);g.pause();step(g,12);assert.equal(guardian.charges,0);g.resume();g.player.invul=999;step(g,10.1);assert.equal(guardian.charges,1);
});
test('Égide upgrade adds capacity without restoring all spent charges',()=>{
 const g=new Game({progression:{xp:138,flightTime:600}}),e=g.escorts.find(e=>e.role==='guardian');e.charges=0;g.progression.earn(212,g);for(let i=0;i<3;i++)g.progression.tick(30,g);assert.equal(e.chargeMax,2);assert.equal(e.charges,1);
});
test('advanced pulse increases actual radius/damage, disarms in-range bombs and slows survivors',()=>{
 const g=new Game({progression:{xp:100,flightTime:600}});safe(g);g.escorts=[];const e=target(g,'tank',270,0);e.hp=175;g.bombs=[{x:260,y:0,r:50,fuse:2,total:2},{x:600,y:0,r:50,fuse:2,total:2}];g.fireHostile(270,0,0,1);g.pulse();assert.equal(g.pulseRadius,280);assert.equal(g.pulseDamage,165);assert.equal(e.hp,10);assert.equal(e.slow,2);assert.equal(g.bombs.length,1);assert.equal(g.hostile.length,0);assert.ok(g.pulseMax<13);
});
test('pause freezes all escort actions, charges, XP, bombs and temporary powers',()=>{
 const g=new Game({progression:{xp:590,flightTime:600}});safe(g);g.capacitorCharge=100;g.activateOverload();g.player.shield=35;g.escorts.find(e=>e.role==='guardian').charges=0;g.fireHostile(0,-70,0);g.pause();const before=JSON.stringify({escorts:g.escorts,progress:g.progression,p:g.player,hostile:g.hostile,time:g.time});step(g,20);assert.equal(JSON.stringify({escorts:g.escorts,progress:g.progression,p:g.player,hostile:g.hostile,time:g.time}),before);
});
test('checkpoint restores mission power and escorts; a fresh run starts from the base',()=>{
 const original=new Game();original.progression.flightTime=800;original.progression.earn(420,original);for(let i=0;i<9;i++)original.progression.tick(30,original);const restored=new Game({stage:3,progression:original.progression.snapshot()});assert.deepEqual(restored.progression.levels,original.progression.levels);assert.equal(restored.escorts.length,3);assert.equal(restored.pulseRadius,330);const fresh=new Game();assert.equal(fresh.escorts.length,0);assert.equal(fresh.progression.xp,0);const invalid=new Game({progression:{xp:'oops',levels:{weapon:100,flightTime:600}}});assert.equal(invalid.progression.levels.weapon,1);
});
