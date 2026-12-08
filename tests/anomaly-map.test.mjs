import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {ANOMALY_CELL,AnomalyMap,mapBendShot} from '../dist/anomaly-map.mjs';
import {beforePlayerGravity} from '../dist/gravity-player.mjs';

test('maps remain stable within a run, vary by seed and have a bounded active neighborhood',()=>{
 const a=new AnomalyMap('one'),b=new AnomalyMap('two');
 const f=a.get(7,4),other=b.get(7,4);assert.notEqual(f.x,other.x);
 const kinds=new Set();
 for(let i=0;i<75;i++)for(const n of a.near(i*ANOMALY_CELL,4000)){kinds.add(n.kind);}
 assert.equal(kinds.size,3);
 assert.ok(a.pool.size<=32&&a.fields.length<=9);
 const same=a.get(7,4);assert.equal(same.x,f.x);assert.equal(same.radius,f.radius);
});
test('all modes can navigate the durable map; default launch is clear',()=>{
 for(const mode of ['campaign','duel','flight','endless']){
  const g=new Game({mode,hazardMap:true});assert.ok(g.anomalyMap);
  assert.ok(g.playerAnomalies.every(f=>Math.hypot(f.x,f.y)>f.radius+120));
  assert.ok(g.anomalyMap.get(0,-1).radius>290);
  const far=g.anomalyMap.get(-1,-2);assert.equal(far.kind,'vortex');assert.ok(Math.hypot(far.x,far.y)>4600);
 }
});
test('distant broad distortion actually torques the ship while the lens only bends shots',()=>{
 const g=new Game({mode:'flight',hazardMap:true});const field=g.anomalyMap.get(0,-1);
 g.playerAnomalies=[field];Object.assign(g.player,{x:field.x,y:field.y});
 beforePlayerGravity(g,1/60);g.time=.69;
 const response=beforePlayerGravity(g,1/60);assert.equal(response.control,0);assert.notEqual(response.torsion,0);
 const shot={x:0,y:0,vx:0,vy:300};
 mapBendShot(shot,[{kind:'lens',x:130,y:0,radius:280}],1/60);
 assert.ok(shot.vx>0);assert.equal(shot.vy,300);
});

test('notebook-sized camera has room between the scripted discoveries and ordinary cells',()=>{
 const m=new AnomalyMap('spacing'),f=m.get(0,-1),b=m.get(-1,-2);
 assert.ok(Math.hypot(f.x-b.x,f.y-b.y)>3000);
 const a=m.get(3,2),c=m.get(4,2);
 assert.ok(Math.hypot(a.x-c.x,a.y-c.y)>2500);
});

test('survey gives feedback on a new kind without replaying the cue',()=>{
 const m=new AnomalyMap('survey'),d=m.get(0,-1);m.near(d.x,d.y);
 assert.equal(m.discover(d.x,d.y),d);
 assert.equal(m.discover(d.x,d.y),null);
});

test('multiple seeds keep nearby regions farther apart than a notebook viewport',()=>{
 for(let seed=0;seed<18;seed++){
  const m=new AnomalyMap(String(seed)),fields=[];
  for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++){const f=m.get(x,y);if(f)fields.push(f);}
  for(const [i,f] of fields.entries())for(const n of fields.slice(i+1)){
   assert.ok(Math.hypot(f.x-n.x,f.y-n.y)-f.radius-n.radius>Math.hypot(1366,768),[seed,f.id,n.id].join(':'));
  }
 }
});

test('a rota inicial tem três fenômenos distintos, sem depender de sorte no tipo',()=>{
 for(const seed of ['15','16','17','retomar','orbit']){
  const m=new AnomalyMap(seed);
  assert.deepEqual([m.get(0,-1).kind,m.get(-1,-1).kind,m.get(-1,-2).kind],['distortion','lens','vortex']);
 }
});
test('radar prioriza a anomalia mais próxima da borda e não aponta campos distantes',async()=>{
 const {trackAnomaly}=await import('../dist/anomaly-map.mjs');
 const pilot={x:0,y:0},near={kind:'lens',x:780,y:0,radius:175},large={kind:'vortex',x:890,y:0,radius:320};
 assert.equal(trackAnomaly([near,large],pilot).field,large);
 assert.equal(trackAnomaly([{kind:'distortion',x:2500,y:0,radius:320}],pilot),null);
 assert.equal(trackAnomaly([large],{x:891,y:0}).inside,true);
});

test('o radar permanente não disputa com uma vista orbital automática',async()=>{
 const {Renderer}=await import('../dist/render.mjs');
 const g=new Game({mode:'flight',hazardMap:true});g.orbitBriefUntil=20;
 let drawn=0;const c=new Proxy({}, {get:()=>()=>{drawn++;},set:()=>true});
 Renderer.prototype.drawOrbitalView.call({w:1366,h:768,c},g);
 assert.equal(drawn,0);
 g.orbitPinned=true;Renderer.prototype.drawOrbitalView.call({w:1366,h:768,c},g);
 assert.ok(drawn>0);
});
