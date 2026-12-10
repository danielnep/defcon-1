import test from 'node:test';
import assert from 'node:assert/strict';
import {deltaOutline,aftNozzle,salvoLight} from '../dist/craft.mjs';
test('F02-20 Vanguarda is compact, short-nosed and near square in both options',()=>{
 for(const variant of ['arco','delta']){
  const p=deltaOutline('player',variant),xs=p.map(x=>x[0]),ys=p.map(x=>x[1]);
  const length=Math.max(...xs)-Math.min(...xs),width=Math.max(...ys)-Math.min(...ys);
  assert.ok(length<=1.40&&width<=1.40);
  assert.ok(length/width>=.85&&length/width<=1.15);
  assert.ok(Math.max(...xs)<=.70);
  assert.ok(p.filter(x=>x[0]===Math.max(...xs)).length>=2,'not a single pointed bow');
  for(const side of [-1,1]){
   const [x,y]=aftNozzle('player',1,side);
   assert.ok(x>=Math.min(...xs)-.02&&x<-.60);
   assert.ok(p.some(q=>Math.abs(q[0]-x)<.10&&Math.abs(q[1]-y)<.20),'nozzle adjacent to aft hull');
  }
 }
 const ports=salvoLight('player',.08).ports;
 assert.ok(ports.every(([x,y])=>x<=.70*14+.5&&Math.abs(y)<=.69*14));
});
