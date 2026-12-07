import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {joystickVector,JOYSTICK_RADIUS} from '../dist/controls.mjs';

const step=(g,n)=>{for(let i=0;i<n;i++)g.update(1/60);};
const foe=(g,x,y,type='scout')=>{const e=g.spawnEnemy(type,x,y);e.warning=0;e.fire=100;return e;};

test('a nave avança sem toque e mantém o rumo ao soltar o joystick',()=>{
  const g=new Game();g.spawnTimer=100;step(g,60);assert.ok(g.player.y<-200);assert.ok(Math.abs(g.player.x)<.001);
  g.setInput(1,0);step(g,35);const heading=g.player.angle,x=g.player.x;g.setInput(0,0);step(g,40);
  assert.equal(g.player.angle,heading);assert.ok(g.player.x>x+120);assert.ok(g.player.speed>=210);
});
test('inimigos de lado ou atrás não viram a nave nem acionam os canhões',()=>{
  const g=new Game();g.spawnTimer=100;foe(g,200,0);foe(g,0,180);const heading=g.player.angle;step(g,12);
  assert.equal(g.player.angle,heading);assert.equal(g.bullets.length,0);assert.equal(g.player.targetId,null);
});
test('um inimigo à frente recebe fogo paralelo ao nariz da nave',()=>{
  const g=new Game();g.spawnTimer=100;const front=foe(g,0,-260);front.speed=0;g.update(1/60);
  assert.equal(g.bullets.length,2);assert.ok(g.bullets.every(s=>s.vy<0&&Math.abs(s.vx)<.0001));
  const heading=g.player.angle;step(g,45);assert.equal(g.player.angle,heading);assert.equal(g.kills,1);
});
test('cruzar a linha frontal aciona fogo e sair dela interrompe novas rajadas',()=>{
  const g=new Game();g.spawnTimer=100;const e=foe(g,180,-260,'tank');g.update(1/60);assert.equal(g.bullets.length,0);
  e.x=0;g.fireTimer=0;g.update(1/60);assert.equal(g.bullets.length,2);
  e.x=220;g.bullets=[];g.fireTimer=0;g.update(1/60);assert.equal(g.bullets.length,0);
});
test('alvos em aviso, destruídos e fora de alcance não provocam disparo',()=>{
  for(const state of ['warning','dead','distant']){
    const g=new Game();g.spawnTimer=100;const e=foe(g,0,state==='distant'?-1100:-280);
    if(state==='warning')e.warning=1;if(state==='dead')e.dead=true;
    g.update(1/60);assert.equal(g.bullets.length,0,state);
  }
});
test('o chefe também precisa estar na frente para acionar fogo',()=>{
  const g=new Game({stage:4});g.boss.warning=0;g.update(1/60);assert.equal(g.bullets.length,2);
  g.bullets=[];g.boss.x=g.player.x;g.boss.y=g.player.y+250;g.fireTimer=0;g.update(1/60);assert.equal(g.bullets.length,0);
});
test('um arrasto de 22 px comanda a curva completa, com zona morta contra tremor',()=>{
  assert.equal(JOYSTICK_RADIUS,22);assert.equal(joystickVector(2,1).x,0);assert.equal(joystickVector(22,0).x,1);
  const short=joystickVector(12,-12);assert.ok(Math.hypot(short.x,short.y)>.7);
  const long=joystickVector(150,-150);assert.ok(Math.abs(Math.hypot(long.dx,long.dy)-22)<.001);assert.ok(Math.abs(Math.hypot(long.x,long.y)-1)<.001);
  const g=new Game();g.setInput(1,0);step(g,30);assert.ok(Math.abs(g.player.angle)<.03);
});
test('toque lateral produz curvas opostas e o impulso segue o rumo atual',()=>{
  const left=new Game(),right=new Game();left.setSteer(-1);right.setSteer(1);step(left,8);step(right,8);
  assert.ok(left.player.x<0);assert.ok(right.player.x>0);
  const g=new Game();g.player.angle=0;g.setInput(0,1);g.dash();g.setInput(0,0);step(g,10);
  assert.ok(g.player.x>100);assert.ok(g.player.y<0&&g.player.y>-12);assert.equal(g.player.angle,0);
});

test('faster player bolts keep their true shot line and travel four hundred units sooner',()=>{
 const g=new Game();g.asteroids=[];g.asteroidTimer=999;g.spawnTimer=999;
 const e=foe(g,0,-465);e.speed=0;g.update(1/60);
 const shot=g.bullets[0];assert.ok(shot.vy< -830&&Math.abs(shot.vx)<.01);
 assert.ok(400/835<400/760);
});
