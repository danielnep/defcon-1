import test from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../dist/render.mjs';
const fixture=(zoom=1,shift=0)=>{
 const calls=[],c=new Proxy({}, {get(t,k){return (...args)=>calls.push([k,...args]);},set(){return true;}});
 const r=Object.assign(Object.create(Renderer.prototype),{c,w:430,h:820,camera:{x:0,y:0,zoom},sceneShiftX:shift,sceneShiftY:0,ship:()=>calls.push(['ship'])});
 return {r,calls};
};
const escort=(x,y,beams=[])=>({x,y,role:'assault',angle:0,hp:100,maxHp:100,invul:0,flash:0,beams});
test('offscreen escort body is not rasterized, but its beam may cross the viewport',()=>{
 const {r,calls}=fixture();
 r.escort(escort(2000,0));assert.equal(calls.length,0);
 r.escort(escort(2000,0,[{x:-2000,y:0,life:.15}]));assert.ok(calls.some(c=>c[0]==='stroke'));assert.ok(!calls.some(c=>c[0]==='ship'));
 calls.length=0;r.escort(escort(0,0));assert.ok(calls.some(c=>c[0]==='ship'));
});
test('conservative bounds preserve visible segments at zoom and shake',()=>{
 const {r}=fixture(.5,40);
 assert.equal(r.visibleSegment({x:-2000,y:400},{x:2000,y:400},8),true);
 assert.equal(r.visibleSegment({x:-2000,y:-2000},{x:-1800,y:2000},8),false);
 assert.equal(r.visibleSegment({x:-240,y:410},{x:-240,y:410},30),true);
});
test('offscreen mining laser skips strokes but a crossing laser keeps both strokes',()=>{
 const {r,calls}=fixture();const g={time:1,rockLaser:{player:{charge:null},enemies:new Map(),beams:[{x:2000,y:2000,tx:2200,ty:2200,until:1.1,owner:'player'}]}};
 r.drawRockLaser(g);assert.ok(!calls.some(c=>c[0]==='stroke'));
 calls.length=0;g.rockLaser.beams[0]={x:-2000,y:0,tx:2000,ty:0,until:1.1,owner:'player'};
 r.drawRockLaser(g);assert.equal(calls.filter(c=>c[0]==='stroke').length,2);
});

test('chain lightning skips offscreen shadows but preserves crossing and edge segments',()=>{
 const {r,calls}=fixture(.5,40);r.effects=true;
 const far={x:-3000,y:-3000,tx:-2800,ty:-2800,life:.1,total:.2};
 const crossing={x:-3000,y:0,tx:3000,ty:0,life:.1,total:.2};
 r.drawChainLinks({chainLinks:[far]});assert.equal(calls.length,0);
 r.drawChainLinks({chainLinks:[crossing]});assert.equal(calls.filter(c=>c[0]==='stroke').length,1);
 calls.length=0;
 const x=r.camera.x+(r.w/2+20)/r.camera.zoom-r.sceneShiftX;
 r.drawChainLinks({chainLinks:[{x,y:0,tx:x,ty:40,life:.1,total:.2}]});
 assert.equal(calls.filter(c=>c[0]==='stroke').length,1);
});
