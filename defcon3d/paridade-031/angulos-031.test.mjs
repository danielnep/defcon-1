import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const moduleAt=n=>import(pathToFileURL(resolve(process.env.DEFCON_RUNTIME,n)));
const {stationPose,stationFaces}=await moduleAt('orbital-station-3d.mjs');
const {followFlightView,capitalVisualBank}=await moduleAt('flight-view.mjs');
const sides=pose=>new Set(stationFaces(pose).filter(f=>f.part==='armor').map(x=>x.name));
test('órbita mostra paredes opostas com inclinação leve sem girar a Base no mundo',()=>{
 const dock={x:0,y:152,angle:-Math.PI/2},clock=0;
 const front=stationPose(null,dock,clock,false,0),rear=stationPose(null,dock,clock,false,Math.PI);
 const l=stationPose(null,dock,clock,false,Math.PI/2),r=stationPose(null,dock,clock,false,-Math.PI/2);
 assert(sides(front).has('front')&&sides(rear).has('rear'));
 assert.notDeepEqual([...sides(l)],[...sides(r)]);
 assert(front.elevation>1.25&&front.elevation<1.43);
 assert.equal(dock.angle,-Math.PI/2);
});
test('duas curvas de mesma intensidade dão roll de sinais opostos; soltou, volta ao zero',()=>{
 const neutral={angle:-Math.PI/2,turnRate:0},t=1/60;
 let l=null,r=null;for(let j=0;j<30;j++){
  l=followFlightView(l,{angle:-Math.PI/2-j*.02,turnRate:-5.2},t);
  r=followFlightView(r,{angle:-Math.PI/2+j*.02,turnRate:5.2},t);
 }
 assert(l.bank>.30&&r.bank<-.30);assert(Math.abs(l.bank+r.bank)<1e-8);
 for(let j=0;j<45;j++)l=followFlightView(l,neutral,t);
 assert.equal(l.bank,0);assert.equal(l.pitch,0);
});
test('a Nêmesis fica nivelada sem manobra e limita a inclinação em guinadas reais',()=>{
 assert.equal(capitalVisualBank(.06),0);assert.equal(capitalVisualBank(-.07),0);
 assert.equal(capitalVisualBank(0),0);assert(capitalVisualBank(.23)>0);assert(capitalVisualBank(-.23)<0);
 assert.equal(capitalVisualBank(.8),.15);assert.equal(capitalVisualBank(-.8),-.15);
});
