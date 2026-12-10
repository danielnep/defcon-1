import test from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../dist/render.mjs';
import {fleetCameraTarget,courierCameraTarget,pursuitCameraTarget,contextualFlightCamera,fleetScreenPoint,fleetUnprojectPoint} from '../dist/orbital-view.mjs';
const sizes=[[360,640],[430,820],[640,360],[844,390],[1280,720]];
test('F02-13: world projection anchors the player at the viewport center in all five resolutions and four zooms',()=>{
 for(const [w,h] of sizes)for(const zoom of [.55,.83,1,1.25]){
  const r=Object.create(Renderer.prototype);Object.assign(r,{w,h,camera:{x:175,y:-215,zoom}});
  const q=r.screen(r.pos(175,-215));
  assert.deepEqual(q,{x:w/2,y:h/2});
  const point={x:w/2+117,y:h/2-82},v=fleetScreenPoint(point.x,point.y,w,h,zoom);
  const back=fleetUnprojectPoint(v.x,v.y,w,h,zoom);
  assert.ok(Math.hypot(back.x-point.x,back.y-point.y)<1e-8);
 }
});
test('F02-13: distant courier, capital, boost and asymmetric combat affect zoom, never camera position',()=>{
 const p={x:175,y:-215,vx:215,vy:0},m={courier:{x:595,y:-495,hp:90},sentAt:1},base={x:p.x,y:p.y,zoom:1};
 const foes=Array.from({length:12},(_,i)=>({x:p.x+100+i*12,y:p.y+30,hp:40,r:12}));
 for(const [w,h] of sizes){
  const quiet=contextualFlightCamera(p,base,[],null,w,h);
  const combat=contextualFlightCamera(p,base,foes,null,w,h);
  const boost=contextualFlightCamera({...p,vx:900,dashTime:.3},base,[],null,w,h);
  const capital=fleetCameraTarget(p,{x:p.x+590,y:p.y-250,r:112},w,h);
  const opening=courierCameraTarget(p,m,2,w,h),pursuit=pursuitCameraTarget(p,m,12,w,h);
  for(const target of [quiet,combat,boost,capital,opening,pursuit]){
   assert.deepEqual([target.x,target.y],[p.x,p.y]);
   assert.ok(target.zoom>=.55&&target.zoom<=1.25,target);
  }
  assert.ok(quiet.zoom>1.15&&combat.zoom<1&&boost.zoom<1);
 }
});
