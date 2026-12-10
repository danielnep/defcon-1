import test from 'node:test';
import assert from 'node:assert/strict';
import * as view from '../dist/orbital-view.mjs';
import {Renderer} from '../dist/render.mjs';
test('F02-17 distant objectives retain direction and world distance at all viewports and zooms',()=>{
 assert.equal(typeof view.projectObjectiveEdge,'function');
 const p={x:125,y:-55};
 for(const [w,h] of [[360,640],[430,820],[640,360],[844,390],[1280,720]])for(const z of [.55,.83,1,1.25])for(let i=0;i<8;i++){
  const angle=i*Math.PI/4,target={x:p.x+3000*Math.cos(angle),y:p.y+3000*Math.sin(angle)};
  const m=view.projectObjectiveEdge(target,p,w,h,z);
  assert.equal(m.on,false);assert.ok(m.x>=62&&m.x<=w-62&&m.y>=44&&m.y<=h-44);
  assert.ok(Math.abs(m.distance-3000)<1e-6);
  assert.ok(Math.abs(Math.cos(m.angle)-Math.cos(angle))<1e-9&&Math.abs(Math.sin(m.angle)-Math.sin(angle))<1e-9);
  const dx=m.x-w/2,dy=m.y-h/2;
  assert.ok(Math.abs(dx*Math.sin(angle)-dy*Math.cos(angle))<1e-7);
  assert.ok(Math.abs(dx)>32||Math.abs(dy)>32);
 }
 assert.equal(view.projectObjectiveEdge({x:130,y:-50},p,430,820,.55).on,true);
});
test('F02-17 objective markers for courier and capital are emitted in screen space and include distance',()=>{
 const calls=[],c=new Proxy({}, {get(t,k){return (...a)=>calls.push([k,...a]);},set(){return true;}});
 const r=Object.assign(Object.create(Renderer.prototype),{c,w:430,h:820,camera:{x:0,y:0,zoom:.55}});
 const g={state:'playing',player:{x:0,y:0},interceptMission:{courier:{x:3000,y:0,r:12,hp:100}},hostileCarrier:{x:5000,y:0,r:140,hp:100,variant:{label:'VESPEIRO',accent:'#ff99aa'}}};
 r.drawObjectiveMarkers(g);
 const labels=calls.filter(a=>a[0]==='fillText').map(a=>a[1]);
 assert.ok(labels.some(x=>x.includes('MENSAGEIRO')&&x.includes('3000 u')));
 assert.ok(labels.some(x=>x.includes('VESPEIRO')&&x.includes('5000 u')));
 assert.equal(calls.filter(a=>a[0]==='translate').length,2);
 const anchors=calls.filter(a=>a[0]==='translate'),textPositions=calls.filter(a=>a[0]==='fillText');
 assert.notDeepEqual(anchors[0],anchors[1]);
 assert.ok(Math.abs(anchors[0][2]+textPositions[0][3]-anchors[1][2]-textPositions[1][3])>=20,'two co-directional objective labels must not overlap');
 assert.deepEqual(r.camera,{x:0,y:0,zoom:.55});
});
