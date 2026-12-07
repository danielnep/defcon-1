import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {seeded} from '../dist/agents/shared/index.mjs';
import {moveEnemy,attackEnemy} from '../dist/weaponry.mjs';
const q=([x,y])=>Math.floor((Math.atan2(y,x)+Math.PI)*2/Math.PI)%4;
test('seeded waves cover both sides and four quadrants, with a rare visible arrival',()=>{
 for(const [w,h] of [[1280,720],[390,844]]){
  const g=new Game({random:seeded(321)});g.resize(w,h);
  const counts={outside:0,edge:0,visible:0},sectors=new Set();
  for(let i=0;i<256;i++){
   g.enemies=[]; g.spawnFormation(0,1,1);
   const e=g.enemies[0],x=e.x-g.player.x,y=e.y-g.player.y;
   sectors.add(q([x,y]));counts[e.arrival]++;
   if(e.arrival==='outside')assert.ok(Math.abs(x)>w/2+14||y<-.56*h-14||y>.44*h+14);
   if(e.arrival==='visible')assert.ok(Math.abs(x)<w/2&&y>-.56*h&&y<.44*h);
  }
  assert.equal(sectors.size,4);
  assert.ok(counts.outside>205&&counts.edge>0&&counts.visible>0,JSON.stringify(counts));
 }
});
test('squad assignments separate approach lanes and stage fire',()=>{
 const g=new Game({random:()=>.5});g.asteroids=[];g.resize(1280,720);g.spawnFormation(0,3,3);
 const crew=g.enemies;
 assert.equal(new Set(crew.map(e=>e.squad.slot)).size,3);
 assert.ok(crew[0].squad.fireAt<crew[1].squad.fireAt);
 const minGap=()=>Math.min(...crew.flatMap((a,i)=>crew.slice(i+1).map(b=>Math.hypot(a.x-b.x,a.y-b.y))));
 assert.ok(minGap()>50);
 for(const e of crew){e.warning=0;e.fire=0;}
 const e=crew[0];Object.assign(e,{x:g.player.x+150,y:g.player.y});
 attackEnemy(g,e);assert.equal(g.hostile.length,0);
 g.time=e.squad.fireAt+.01;attackEnemy(g,e);
 assert.ok(g.hostile.length>0||g.bombs.length>0);
 for(let i=0;i<120;i++){g.time+=1/60;for(const e of crew)moveEnemy(g,e,1/60);}
 assert.ok(minGap()>38);
});
test('late wings accumulate without stacking indefinitely or leaving a clear unfinishable',()=>{
 const g=new Game({random:()=>.5});g.encounters.update(g,0);
 const first=g.enemies[0];g.time=9.2;g.encounters.update(g,0);
 assert.equal(g.enemies.length,3);assert.ok(g.enemies.includes(first));
 g.time=18.4;g.encounters.update(g,0);assert.equal(g.enemies.length,5);
 g.time=28;g.encounters.update(g,0);assert.equal(g.enemies.length,5);
 assert.ok(g.enemies.slice(1).every(e=>e.arrival==='outside'||e.arrival==='edge'));
});
