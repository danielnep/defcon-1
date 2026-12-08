import {test} from 'node:test';
import assert from 'node:assert/strict';
import {flightThrust} from '../dist/navigation.mjs';
const dt=1/60;
test('o motor de cruzeiro só aplica força na direção do bico; componente lateral é preservada',()=>{
 const p={x:0,y:0,vx:0,vy:230};
 for(let i=0;i<60;i++)flightThrust(p,0,230,false,dt);
 assert.ok(p.vx>150);
 assert.equal(p.vy,230);
 assert.equal(Math.round(p.y),230);
});
test('acima da potência de cruzeiro não há freio invisível; desaceleração requer contraforça',()=>{
 const p={x:0,y:0,vx:650,vy:0};
 for(let i=0;i<120;i++)flightThrust(p,0,230,false,dt);
 assert.equal(p.vx,650);assert.ok(Math.abs(p.x-1300)<1e-7);
 flightThrust(p,Math.PI,230,false,dt);assert.ok(p.vx<650&&p.vx>640);
});
test('retros e jatos laterais refletem força ativa, não o indicador de derrapagem',()=>{
 const p={x:0,y:0,vx:0,vy:230};flightThrust(p,0,230,false,dt);
 assert.equal(p.retroLevel,0);assert.equal(p.rcsLevel,0);assert.equal(p.trimLevel,1);
 flightThrust(p,0,230,false,dt,1,true);
 assert.ok(p.rcsLevel>.5&&p.retroLevel>0);
 const q={x:0,y:0,vx:0,vy:-230};flightThrust(q,0,230,false,dt,1,true);
 assert.ok(q.rcsLevel<-.5);
});
test('desenho não inventa retro na deriva e usa o bocal lateral do lado correto',async()=>{
 const {Renderer}=await import('../dist/render.mjs');
 const positions=[];
 const c=new Proxy({}, {get:(_o,k)=>k==='fillRect'?(x,y)=>positions.push([x,y]):k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});
 const draw=(p)=>Renderer.prototype.reactionJets.call({c},15,p);
 draw({trimLevel:1,retroLevel:0,rcsLevel:0});assert.equal(positions.length,0);
 draw({trimLevel:1,retroLevel:0,rcsLevel:.8});assert.equal(positions.length,1);assert.ok(positions[0][1]>0);
 positions.length=0;draw({trimLevel:-1,retroLevel:0,rcsLevel:-.8});assert.equal(positions.length,1);assert.ok(positions[0][1]<0);
});
