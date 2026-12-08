import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,SECTORS} from '../dist/engine.mjs';
const step=(g,seconds)=>{for(let i=0;i<Math.ceil(seconds*60);i++)g.update(1/60);};
const foe=(g,x,y,kind='scout')=>{const e=g.spawnEnemy(kind,x,y);e.warning=0;e.fire=100;return e;};
const isolated=options=>{const g=new Game({random:()=>.99,...options});g.spawnTimer=999;return g;};

test('campanha abre com contato sinalizado no primeiro segundo, inclusive fora da tela',()=>{
  const g=new Game({random:()=>.5});
  step(g,.05);assert.equal(g.enemies.length,0);assert.equal(g.hostile.length,0);
  step(g,.2);assert.equal(g.enemies.length,1);assert.ok(g.enemies[0].warning>0);
  assert.ok(g.drain().some(e=>e.type==='formation'&&e.count===1));
});
test('formações de cerco respeitam o limite mesmo quando sobra uma única vaga',()=>{
  const g=isolated({stage:2});g.director.setPhase('siege',8,g);const cap=g.director.cap(2,0);
  for(let i=0;i<cap-1;i++)foe(g,800+i*20,0);
  g.spawnTimer=0;g.update(1/60);assert.equal(g.enemies.length,cap);assert.ok(g.enemies.at(-1).warning>0);
});
test('o ritmo alterna contato, cerco e recuperação sem parar o voo',()=>{
  const g=isolated();step(g,9.1);assert.equal(g.director.phase,'siege');const y=g.player.y;step(g,7.1);assert.equal(g.director.phase,'recovery');assert.ok(g.player.y<y-1400);step(g,3.5);assert.equal(g.director.phase,'assault');
});
test('perigo real antecipa a recuperação, sem alterar o dano da dificuldade',()=>{
  const g=isolated();g.player.hp=25;g.director.phaseTime=3;g.director.noteHurt();
  for(let i=0;i<14;i++)g.fireHostile(20,10,0,1);
  g.bombs.push({x:0,y:0,r:105,fuse:.2,total:2.2});
  for(let i=0;i<50;i++)g.director.update(.02,g);
  assert.equal(g.director.phase,'recovery');g.player.hp=g.player.maxHp;g.player.shield=0;g.player.invul=0;g.hurt(14);assert.equal(g.player.hp,55);
});
test('o azar não pode negar reparo por mais de oito abates elegíveis',()=>{
  const g=isolated();g.player.hp=50;
  for(let i=0;i<7;i++)g.damageEnemy(foe(g,300+i,0),999);
  assert.equal(g.pickups.filter(p=>p.type==='repair').length,0);
  g.damageEnemy(foe(g,307,0),999);assert.equal(g.pickups.filter(p=>p.type==='repair').length,1);assert.equal(g.pickups.find(p=>p.type==='repair').value,30);
});
test('apenas portadores de energia amarela deixam carga incremental',()=>{
 const g=isolated();for(let i=0;i<20;i++)g.damageEnemy(foe(g,200+i*2,0),999);
 assert.equal(g.pickups.filter(p=>p.type==='capacitor').length,4);assert.ok(g.pickups.filter(p=>p.type==='capacitor').every(p=>p.value===25));assert.equal(g.pickups.filter(p=>p.type==='overload').length,0);assert.equal(g.player.overloadTime,0);
});
test('a reserva anuncia o resgate, limpa o perigo próximo e não retorna entre setores',()=>{
  const g=isolated({reserveEnabled:true});g.player.hp=6;g.player.shield=0;g.player.invul=0;g.fireHostile(10,0,0);g.bombs.push({x:0,y:0,r:105,fuse:1,total:2});g.hurt(30);
  assert.equal(g.state,'playing');assert.equal(g.player.hp,8);assert.equal(g.hostile.length,0);assert.equal(g.bombs.length,0);assert.equal(g.player.reserveUsed,true);assert.ok(g.player.invul>=2);
  assert.deepEqual(new Set(g.pickups.map(p=>p.type)),new Set(['repair','guard','energy']));assert.ok(g.drain().some(e=>e.type==='reserve'));
  g.state='intermission';g.choosePerk('repair');assert.equal(g.player.reserveUsed,true);
  const resumed=isolated({reserveUsed:g.player.reserveUsed,reserveEnabled:true});resumed.player.invul=0;resumed.hurt(999);assert.equal(resumed.state,'dead');
});
test('três canhões continuam exigindo alvo frontal e a potência acaba exatamente aos seis segundos',()=>{
  const g=isolated();g.capacitorCharge=100;g.activateOverload();const e=foe(g,0,-300,'tank');e.hp=10000;e.maxHp=10000;e.speed=0;g.update(1/60);
  assert.equal(g.bullets.length,3);assert.ok(g.bullets.every(s=>s.overload&&s.vy<0&&Math.abs(s.vx)<.001));assert.equal(g.player.angle,-Math.PI/2);
  g.bullets=[];e.x=300;e.y=g.player.y;g.fireTimer=0;g.update(1/60);assert.equal(g.bullets.length,0);
  for(let i=2;i<359;i++)g.update(1/60);assert.ok(g.player.overloadTime>0);g.update(1/60);assert.equal(g.player.overloadTime,0);assert.equal(g.director.phase,'recovery');assert.ok(g.drain().some(e=>e.type==='overloadEnd'));
});
test('pausa congela reserva, escudo, sobrecarga e o relógio do diretor',()=>{
  const g=isolated();g.capacitorCharge=100;g.activateOverload();g.player.shield=35;g.player.reserveFlash=1;step(g,.5);g.pause();
  const snapshot=JSON.stringify({p:g.player,d:g.director,r:g.rewards,t:g.time});step(g,10);assert.equal(JSON.stringify({p:g.player,d:g.director,r:g.rewards,t:g.time}),snapshot);g.resume();step(g,.5);assert.ok(g.player.overloadTime<5.1);
});
test('reações em cadeia atingem grupos, poupam avisos e creditam cada abate uma vez',()=>{
  const g=isolated();g.capacitorCharge=100;g.activateOverload();const group=Array.from({length:8},(_,i)=>foe(g,80+i*25,-100));const warning=g.spawnEnemy('scout',90,-100);g.damageEnemy(group[0],100);g.processChains();
  assert.equal(g.kills,8);assert.equal(g.maxChain,8);assert.equal(warning.hp,warning.maxHp);assert.equal(g.pickups.filter(p=>p.type==='tech').length,8);assert.ok(g.drain().some(e=>e.type==='chain'&&e.count===8));
  const score=g.score;g.processChains();g.damageEnemy(group[0],999);assert.equal(g.kills,8);assert.equal(g.score,score);assert.ok(g.chainLinks.length<=64);
});
test('campo de escudo usa energia e reparo respeita o novo casco máximo',()=>{
 const g=isolated();g.player.invul=0;assert.equal(g.hurt(30),false);assert.equal(g.player.hp,78);assert.equal(g.player.shield,80);g.player.shield=0;g.player.invul=0;g.hurt(14);assert.equal(g.player.hp,55);
 g.pickups.push({x:g.player.x,y:g.player.y,type:'repair',value:40,r:10,life:10});g.update(1/60);assert.equal(g.player.hp,78);
});
test('coleta identifica o item corretamente, ativa poderes e não duplica núcleos',()=>{
  const g=isolated();for(const [type,value]of[['core',3],['guard',65],['capacitor',100]])g.pickups.push({x:0,y:0,type,value,r:10,life:10});g.update(1/60);
  assert.equal(g.cores,3);assert.equal(g.player.overloadTime,6);assert.equal(g.player.shield,g.player.maxShield);assert.equal(g.overloadsUsed,1);assert.deepEqual(g.drain().filter(e=>e.type==='pickup').map(e=>e.pickupType),['core','guard','capacitor']);g.update(1/60);assert.equal(g.cores,3);
});
test('um campo de cadeia grande se resolve com orçamento por frame e sem crédito duplicado',()=>{
  const g=isolated({mode:'endless'});g.capacitorCharge=100;g.activateOverload();for(let i=0;i<35;i++)foe(g,i*15,-150);g.damageEnemy(g.enemies[0],999);
  for(let i=0;i<12;i++)g.update(1/60);
  assert.equal(g.kills,35);assert.equal(g.chainQueue.length,0);assert.ok(g.particles.length<=420);assert.ok(g.rings.length<=48);assert.ok(g.chainLinks.length<=64);assert.ok(g.pickups.length<=128);assert.equal(g.maxChain,35);
});
test('o coletor alcança um núcleo atrás da nave mesmo com reforço de velocidade',()=>{
  const g=isolated();g.perks.speed=3;g.player.speed=275;g.pickups.push({x:0,y:60,type:'core',value:1,r:8,life:10});step(g,1);assert.equal(g.cores,1);assert.equal(g.pickups.length,0);
});
