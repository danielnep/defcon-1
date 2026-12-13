import test from 'node:test';import assert from 'node:assert/strict';
import {flightState,stepFlight,cameraLens,followCamera,cameraState} from '../src/voo-core.mjs';
const ticks=(s,c,n)=>{for(let i=0;i<n;i++)stepFlight(s,c,1/60);};
test('o casco neutro não gira sozinho; vira e inclina só pelo comando, sem giro residual',()=>{
 const s=flightState();ticks(s,{},60);assert.equal(s.yaw,0);assert.equal(s.roll,0);
 ticks(s,{turn:1,throttle:1},34);assert(s.yaw<-.8);assert(s.roll>.19&&s.roll<.24);
 const yaw=s.yaw;ticks(s,{throttle:1},60);
 assert.equal(s.yaw,yaw);assert(Math.abs(s.roll)<.0001);assert(Math.abs(s.x)>.4);
});
test('a câmera translada e mantém base de direção e horizonte ao mudar rumo da nave',()=>{
 const s=flightState(),c=cameraState(s),a=followCamera(c,s,1/60);
 s.x+=8;s.z-=22;s.yaw=-1;s.roll=.22;
 const b=followCamera(c,s,.20);assert.notEqual(a.eye[0],b.eye[0]);assert.notEqual(a.eye[2],b.eye[2]);
 assert.deepEqual(b.up,[0,1,0]);
 for(let i=0;i<3;i++)assert(Math.abs(a.eye[i]-a.target[i]-b.eye[i]+b.target[i])<1e-10);
 assert.equal(cameraLens(800/360),42);assert(cameraLens(390/720)>42);assert(cameraLens(390/720)<=62);
});
test('o corte de combate não afasta a nave do corredor quando o jogador está lendo o alerta',()=>{
 const s=flightState();for(let i=0;i<480;i++)stepFlight(s,{},1/60,{idleThrottle:0});
 assert.equal(s.z,-5.5);assert.equal(s.x,0);
});
import * as T from 'three';
test('enquadramento inicial contém proa, popa e ruptura sem recorte nem zoom dramático',()=>{
 const v=flightState(),out=followCamera(cameraState(v),v,1/60);
 const c=new T.PerspectiveCamera(cameraLens(800/360),800/360,.1,2200);
 c.position.set(...out.eye);c.lookAt(...out.target);c.updateMatrixWorld();
 for(const q of [[0,.22,-20.8],[0,.2,3.6],[3.3,.45,0],[-3.3,.45,0], [0,.3,-5.5]]){
  const p=new T.Vector3(...q).project(c);assert(Math.abs(p.x)<.94&&Math.abs(p.y)<.93, q+' fora da área segura: '+p.toArray());
 }
});

test('a câmera de combate observa o plano de cima, com inclinação leve e perspectiva real',()=>{
 const s=flightState(), v=followCamera(cameraState(s),s,1/60);
 const d=v.eye.map((a,i)=>a-v.target[i]);
 const tilt=Math.atan2(Math.hypot(d[0],d[2]),d[1])*180/Math.PI;
 assert(tilt>=8 && tilt<=16, 'inclinação em relação à vertical: '+tilt);
 const c=new T.PerspectiveCamera(cameraLens(800/360),800/360,.1,2200);
 c.position.set(...v.eye);c.lookAt(...v.target);c.updateMatrixWorld();
 const hullBase=new T.Vector3(3.3,0,3).project(c);
 const hullTop=new T.Vector3(3.3,1.5,3).project(c);
 assert(hullTop.distanceTo(hullBase)>.007,'altura real produz paralaxe visível');
});
