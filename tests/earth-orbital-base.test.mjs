import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {dockLaunchPoint} from '../dist/capital-mesh.mjs';
import {updateDock} from '../dist/orbital-defense.mjs';
import {openingNotice} from '../dist/mission-notices.mjs';
test('a campanha reformulada decola da Base Orbital sem reativar o resgate clássico',()=>{
 const g=new Game({reform:true,mode:'campaign',manualFlight:true});
 assert.equal(g.contactMission,null);
 assert.equal(g.flightAwaiting,'launch');
 const origin=dockLaunchPoint(g.orbitalDock);
 assert.equal(g.player.x,origin.x);assert.equal(g.player.y,origin.y);
});
test('a base lança as alas de ataque e defesa por saídas distintas',()=>{
 const g=new Game({reform:true,mode:'campaign'});
 g.player.y=-2100;
 for(const t of [5,16]){g.stageTime=t;g.time=t;updateDock(g,1/60);}
 const d=g.orbitalDock;assert.equal(d.wings.length,2);
 assert.deepEqual(d.wings.map(w=>w.assignment),['guard','strike']);
 d.wings.forEach((w,i)=>{const p=dockLaunchPoint(d,i);assert.equal(w.launchX,p.x);assert.equal(w.launchY,p.y);});
 assert.match(openingNotice.title,/Base Orbital/);
 assert.match(openingNotice.copy,/primeiro intruso atacou.*Origem desconhecida/);
});

import {stationPose,stationFaces,projectStationPoint,stationCameraZoom} from '../dist/orbital-station-3d.mjs';
test('ao orbitar a mesma malha, vê a parede da frente, lado e traseira',()=>{
 const dock={x:0,y:0};
 const a=stationPose({x:0,y:-300},dock),b=stationPose({x:300,y:0},dock),c=stationPose({x:0,y:300},dock);
 const wall=(pose,name)=>stationFaces(pose).find(f=>f.part==='armor'&&f.name===name);
 const front=wall(a,'front'),right=wall(b,'right'),back=wall(c,'rear');
 assert(front&&right&&back);
 assert(!wall(a,'rear'));assert(!wall(c,'front'));
 assert.notDeepEqual(front.points,right.points);assert.notDeepEqual(front.points,back.points);
 assert.notEqual(projectStationPoint([30,-70,20],a)[1],projectStationPoint([30,-70,0],a)[1]);
});

test('o enquadramento abre perto da base sem alterar o ponto de referência do piloto',()=>{
 const d={x:0,y:0,r:96,hp:160};
 const z=stationCameraZoom({x:0,y:190},d,800,360,1);
 assert(z<1);assert(190*z+96*z<180);
 assert.equal(stationCameraZoom({x:0,y:900},d,800,360,1),1);
});

test('marcas das paredes diferenciam baías, dissipadores e trilhos sem flutuar no plano',()=>{
 const d={x:0,y:0};
 const view=(x,y)=>stationFaces(stationPose({x,y},d)).filter(f=>f.part==='armor');
 const front=view(0,-180).find(f=>f.name==='front'),right=view(180,0).find(f=>f.name==='right'&&f.details.length>0),rear=view(0,180).find(f=>f.name==='rear'&&f.details.length>0);
 assert.equal(front.details.filter(d=>d.kind==='lamp').length,2);
 assert.equal(right.details.filter(d=>d.kind==='rail').length,6);
 assert.equal(rear.details.filter(d=>d.kind==='cool').length,4);
 assert(!view(0,-180).some(f=>f.name==='rear'));
 for(const f of [front,right,rear])for(const {points} of f.details)assert(points.flat().every(Number.isFinite));
});
test('próximo da popa, o novo casco cabe abaixo da margem superior do HUD',()=>{
 const p={x:0,y:210},d={x:0,y:0,r:96,hp:160},w=800,h=360,z=stationCameraZoom(p,d,w,h,1);
 assert(z>.35&&z<.48);
 assert((210+96*1.34)*z<=h*.5-30);
});
