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
test('F02-18 three simultaneous offscreen objectives avoid HUD rectangles, center and each other in every compass direction',()=>{
 assert.equal(typeof view.placeObjectiveMarker,'function');
 for(const [w,h] of [[360,640],[430,820],[640,360],[844,390],[1280,720]])for(let i=0;i<8;i++){
  const p={x:0,y:0},angle=i*Math.PI/4,blocked=[
   {left:0,top:0,right:w*.44,bottom:h*.34},
   {left:w*.7,top:0,right:w,bottom:h*.42},
   {left:0,top:h*.43,right:w*.19,bottom:h*.68},
   {left:w*.87,top:h*.43,right:w,bottom:h*.65}
  ];
  const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  for(const distance of [3000,4000,5000]){
   const m=view.projectObjectiveEdge({x:distance*Math.cos(angle),y:distance*Math.sin(angle)},p,w,h,.55);
   const pos=view.placeObjectiveMarker(m,150,w,h,blocked);
   assert.ok(pos,JSON.stringify({w,h,i,distance}));
   assert.ok(pos.box.left>=4&&pos.box.right<=w-4&&pos.box.top>=4&&pos.box.bottom<=h-4);
   assert.ok(!blocked.some(b=>overlaps(pos.box,b)));
   assert.ok(!overlaps(pos.box,{left:w/2-32,right:w/2+32,top:h/2-32,bottom:h/2+32}));
   blocked.push(pos.box);
  }
 }
});
test('F02-18 resolved courier is not marked as an active objective',()=>{
 const calls=[],c=new Proxy({}, {get(t,k){return (...a)=>calls.push([k,...a]);},set(){return true;}});
 const r=Object.assign(Object.create(Renderer.prototype),{c,w:430,h:820,camera:{x:0,y:0,zoom:.55}});
 r.drawObjectiveMarkers({state:'playing',player:{x:0,y:0},interceptMission:{result:'escaped',courier:{x:3000,y:0,r:12,hp:100}}});
 assert.ok(!calls.some(a=>a[0]==='fillText'));
 const courier={hp:100};assert.equal(view.activeObjectiveCourier({courier}),courier);
 for(const result of ['escaped','intercepted','clear'])assert.equal(view.activeObjectiveCourier({courier,result}),null);
 assert.equal(view.activeObjectiveCourier({courier:{hp:0}}),null);
});
test('F02-18 courier behind an instrument becomes a directional marker in free space',()=>{
 const calls=[],c=new Proxy({}, {get(t,k){return (...a)=>calls.push([k,...a]);},set(){return true;}});
 const r=Object.assign(Object.create(Renderer.prototype),{c,w:430,h:820,camera:{x:0,y:0,zoom:1},objectiveHudRects:[{left:0,top:0,right:215,bottom:300}]});
 r.drawObjectiveMarkers({state:'playing',player:{x:0,y:0},interceptMission:{courier:{x:-100,y:-150,r:12,hp:100}}});
 assert.ok(calls.some(a=>a[0]==='fillText'&&a[1].includes('180 u')));
});
test('uma descida ativa fora da tela ganha seta própria; alvo abatido deixa de ocupar o HUD',()=>{
 const calls=[],c=new Proxy({}, {get(t,k){return (...a)=>calls.push([k,...a]);},set(){return true;}});
 const r=Object.assign(Object.create(Renderer.prototype),{c,w:800,h:360,camera:{x:0,y:0,zoom:1},objectiveHudRects:[{left:650,top:0,right:800,bottom:100}]});
 const raider={x:1800,y:200,r:10,hp:43,warning:0,earthDive:true,earthTransit:{}};
 const g={state:'playing',player:{x:0,y:0},earthPassage:{},enemies:[raider]};
 r.drawObjectiveMarkers(g);
 assert.ok(calls.some(a=>a[0]==='fillText'&&a[1].includes('INTERCEPTE')));
 raider.dead=true;calls.length=0;r.drawObjectiveMarkers(g);
 assert.ok(!calls.some(a=>a[0]==='fillText'));
});
