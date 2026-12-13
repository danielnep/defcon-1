import test from 'node:test';
import assert from 'node:assert/strict';
import {frameFromGame,validateTrace} from './frame-v1.mjs';
const fixture=()=>({mode:'campaign',time:1,pilotName:'private',player:{id:'p',x:0,y:-40,angle:-1.57,shield:110,hp:78},
 orbitalDock:{id:'dock',x:0,y:152,angle:-1.57,hp:160,maxHp:160,r:96},ship:{kind:'player'},enemies:[{id:'scout',x:266,y:713,warning:.3,hp:49}],bullets:[{x:0,y:-76,r:3}],particles:[],hostile:[],asteroids:[]});
const r={w:800,h:360,camera:{x:0,y:-40,zoom:.96},flightView:{bank:.25,yaw:.42,pitch:-.01}};
test('the adapter copies state without mutating it or serializing a profile',()=>{
 const game=fixture(),before=JSON.stringify(game);
 const frame=frameFromGame(game,r,{alert:'rupture'});
 assert.equal(JSON.stringify(game),before);assert(!JSON.stringify(frame).includes('private'));
 frame.enemies.items[0].x=0;frame.pilot.x=1200;assert.equal(game.enemies[0].x,266);assert.equal(game.player.x,0);
});
test('the replay is ordered in simulation time and has bounded entity arrays',()=>{
 const game=fixture();game.asteroids=Array.from({length:110},(_,x)=>({x,y:5,r:12}));
 const trace=Array.from({length:4},(_,i)=>{game.time=i+1;return frameFromGame(game,r);});
 assert.equal(validateTrace(trace).totalDropped,40);assert.equal(trace[0].rocks.items.length,100);
 assert.throws(()=>validateTrace([...trace].reverse()),/fora de série/);
});
test('real browser traces are validated without omissions and without mutable live references',()=>{
 const fs=process.getBuiltinModule('node:fs');const base=new URL('./traces/',import.meta.url);
 for(const width of [800,390]){
  const f=new URL(width+'-trace.json',base);
  const doc=JSON.parse(fs.readFileSync(f,'utf8'));
  assert.deepEqual(doc.samples,[5,14,23]);assert.equal(validateTrace(doc.frames).totalDropped,0);assert.equal(validateTrace(doc.frames).frames,24);
  assert(doc.frames.some(x=>x.enemies.total>0));
 }
});
