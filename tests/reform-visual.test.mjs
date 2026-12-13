import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hullMesh,pilotHullMesh,projectHullPoint,earthBackdropLayout,drawReformHull} from '../dist/reform-fleet-art.mjs';
test('cada casco tem laterais profundas e a nave-mãe tem contorno próprio',()=>{
 const meshes=Array.from({length:7},(_,i)=>hullMesh(i));
 assert.equal(new Set(meshes.map(m=>JSON.stringify(m.outline))).size,7);
 for(const mesh of meshes){assert.equal(mesh.base.length,mesh.deck.length);assert(mesh.base.every(p=>p[2]<0));}
 const v=[.6,-.6,.24],a=projectHullPoint(v,.55,.5),b=projectHullPoint(v,.55,-.5);
 assert.notEqual(a[1],b[1]);assert.notEqual(a[2],b[2]);assert(a.every(Number.isFinite));
});
test('sem efeitos, o relevo ainda é desenhado sem brilho; cor/traço regressam ao contexto original',()=>{
 const commands=[];const ctx=new Proxy({},{
  get:(o,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):o[k]??((...args)=>commands.push([k,...args])),
  set:(o,k,v)=>{commands.push([k,v]);return true;}
 });
 drawReformHull(ctx,49,6,{roll:0,effects:false});
 assert.equal(commands[0][0],'save');assert.equal(commands.at(-1)[0],'restore');
 assert.equal(commands.filter(e=>e[0]==='fill').length,4);
 assert(commands.some(e=>e[0]==='quadraticCurveTo'));
 assert(!commands.some(x=>x[0]==='shadowBlur'));
});

test('Vanguarda conserva arco com dois braços e alternativa Delta',()=>{
 const arc=pilotHullMesh('arco'),delta=pilotHullMesh('delta');
 assert.notDeepEqual(arc.outline,delta.outline);
 assert.equal(arc.outline.filter(p=>p[0]===1.04).length,2);
 assert(arc.outline.find(p=>p[1]===0&&p[0]>0)[0]<.4);
});

test('Terra fica no centro nas duas orientações',()=>{
 for(const [w,h] of [[360,640],[800,360],[1400,900]]){const p=earthBackdropLayout(w,h);assert.equal(p.x,w/2);assert.equal(p.y,h/2);assert(p.r<=Math.min(w,h)*.2);}
});
