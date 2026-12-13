import test from 'node:test';
import assert from 'node:assert/strict';
import {newTopCamera,stepTopCamera} from './camera-topdown.mjs';
const nearly=(a,b,tolerance=1e-7)=>Math.abs(a-b)<tolerance;
test('câmera mantém altura e inclinação enquanto acompanha a direção de voo',()=>{
 const ship={x:0,z:0,yaw:0,roll:0},camera=newTopCamera(ship);
 assert.deepEqual(stepTopCamera(camera,ship,1/60).eye,[0,35,4.4]);
 ship.yaw=Math.PI/2;ship.roll=.34;
 let now;for(let i=0;i<180;i++)now=stepTopCamera(camera,ship,1/60);
 assert(nearly(now.forward[0],-1));assert(nearly(now.forward[1],0));
 assert.equal(now.eye[1],35);assert.deepEqual(now.up,[0,1,0]);
 const [dx,dy,dz]=now.eye.map((p,i)=>p-now.target[i]);
 assert(nearly(Math.hypot(dx,dz),6.8));assert(nearly(dy,34.78));
});
test('mudança atravessando −π faz o caminho curto, sem giro artificial',()=>{
 const s={x:5,z:8,yaw:Math.PI-.035},c=newTopCamera(s),a=c.yaw;
 s.yaw=-Math.PI+.035;
 const b=stepTopCamera(c,s,1/30);
 assert(b.yaw>a);assert(b.yaw-a<.035);
});
test('inclinar o casco parado não roda nem desloca a câmera',()=>{
 const s={x:-2,z:1,yaw:.32,roll:0},c=newTopCamera(s),a=stepTopCamera(c,s,1/60);
 s.roll=-.5;const b=stepTopCamera(c,s,1/60);
 assert.deepEqual(a,b);
});
