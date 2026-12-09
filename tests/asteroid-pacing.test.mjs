import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {refreshAsteroids} from '../dist/navigation.mjs';
import {updateAsteroidShowers,SHOWER_CAP} from '../dist/asteroid-showers.mjs';
const hard=g=>g.asteroids.filter(r=>r.r>=30);
test('fixed field retains deterministic identities but never forces resistant obstacles',()=>{
 const g=new Game({mode:'flight',random:()=>.51});
 for(let i=-10;i<=10;i++){
  g.player.x=i*700+100;g.player.y=-i*700+100;refreshAsteroids(g);
  assert.ok(g.asteroids.length>=13&&g.asteroids.length<=18);assert.equal(hard(g).length,0);
 }
});
test('Maestro owns admission, cooldown, vulnerability and combat pressure',()=>{
 const g=new Game({mode:'campaign',random:()=>.51});
 const plan=()=>g.maestro.asteroidPlan(()=>0,12);
 g.asteroids=[];g.enemies=[];g.time=10;assert.equal(plan().hardIndex,-1);
 g.time=30;assert.equal(plan().hardIndex,0);
 g.time=40;assert.equal(plan().hardIndex,-1);
 g.time=70;g.player.hp=g.player.maxHp*.5;assert.equal(plan().hardIndex,-1);
 g.player.hp=g.player.maxHp;g.player.shield=0;assert.equal(plan().hardIndex,-1);
 g.player.shield=g.player.maxShield;g.director.phase='recovery';assert.equal(plan().hardIndex,-1);
 g.director.phase='assault';g.enemies=Array.from({length:4},()=>({x:g.player.x,y:g.player.y,dead:false}));assert.equal(plan().hardIndex,-1);
 g.enemies=[];g.boss={};assert.equal(plan().hardIndex,-1);
 g.boss=null;g.asteroids=[{r:35,hp:100}];assert.equal(plan().hardIndex,-1);
 g.asteroids=[];assert.equal(g.maestro.asteroidPlan(()=>0,0).hardIndex,-1);
 assert.equal(plan().hardIndex,0);
});
test('seeded showers give occasional hard rocks, never more than one, never newly admitted in vulnerability',()=>{
 let total=0,resistant=0;
 for(let i=0;i<32;i++){
  const g=new Game({mode:'flight',worldSeed:'density-'+i,random:()=>.51});
  g.asteroids=[];g.rockShower={serial:0,next:0};const seen=new Set();let last=-Infinity;
  for(let t=0;t<300;t+=.5){
   g.time=t;g.player.hp=t>=150?g.player.maxHp*.30:g.player.maxHp;g.asteroidTimer=.5;updateAsteroidShowers(g,.5);
   assert.ok(g.asteroids.length<=SHOWER_CAP);assert.ok(hard(g).length<=1);
   for(const r of g.asteroids)if(!seen.has(r.rockId)){seen.add(r.rockId);total++;if(r.r>=30){resistant++;assert.ok(t<150);assert.ok(t>=24);assert.ok(t-last>=36);last=t;}}
  }
 }
 assert.ok(resistant>0&&resistant/total<.10,{total,resistant});
});
