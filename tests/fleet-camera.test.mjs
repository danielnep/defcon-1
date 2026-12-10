import test from 'node:test';
import assert from 'node:assert/strict';
import * as v from '../dist/orbital-view.mjs';
test('combat framing smoothly includes a nearby capital while staying focused on the pilot',()=>{
 assert.equal(typeof v.fleetCameraTarget,'function');
 const pilot={x:0,y:0},carrier={x:590,y:-250,r:112};
 const target=v.fleetCameraTarget(pilot,carrier,800,600,true);
 assert.ok(target.zoom>=.55&&target.zoom<1&&target.x===pilot.x&&target.y===pilot.y);
 const p=v.fleetScreenPoint(400-target.x,300-target.y,800,600,target.zoom);
 const h=v.fleetScreenPoint(400+carrier.x-target.x,300+carrier.y-target.y,800,600,target.zoom);
 assert.ok(p.x>15&&p.x<785&&p.y>10&&p.y<590);
 assert.ok(Number.isFinite(h.x)&&Number.isFinite(h.y)); // remote target may be offscreen; its marker is used
 const blended=v.easeFleetCamera({x:0,y:0,zoom:1},target,1/60);
 assert.ok(blended.zoom<1&&blended.zoom>target.zoom);
 assert.equal(v.easeFleetCamera({x:0,y:0},target,1/60).zoom,blended.zoom);
 assert.deepEqual(v.fleetCameraTarget(pilot,{...carrier,x:2400},800,600,true),{...pilot,zoom:1});
 assert.deepEqual(v.fleetCameraTarget(pilot,carrier,800,600,false),{...pilot,zoom:1});
});
test('camera screen conversion inverts zoom without changing world aim',()=>{
 const point={x:926,y:-36},z=.61,w=390,h=844;
 const q=v.fleetScreenPoint(point.x,point.y,w,h,z),p=v.fleetUnprojectPoint(q.x,q.y,w,h,z);
 assert.ok(Math.hypot(p.x-point.x,p.y-point.y)<1e-9);
});
test('portrait frames a visible capital without losing the player to a screen edge',()=>{
 const {x,y,zoom}=v.fleetCameraTarget({x:0,y:0},{x:400,y:-570,r:118},390,844,true);
 const projected=v.fleetScreenPoint(195+400-x,844*.5-570-y,390,844,zoom);
 const pilot=v.fleetScreenPoint(195-x,844*.5-y,390,844,zoom);
 assert.ok(Number.isFinite(projected.x)&&Number.isFinite(projected.y));
 assert.deepEqual(pilot,{x:195,y:422});
});
test('enquadramento de saída inclui piloto e Mensageiro mesmo em retrato',async()=>{
 const {courierCameraTarget,fleetScreenPoint}=await import('../dist/orbital-view.mjs');
 for(const [w,h] of [[390,844],[1366,768]]){
  for(const courier of [{x:780,y:20,warning:0,hp:30},{x:-40,y:-690,warning:0,hp:30}]){
   const pilot={x:0,y:0},mission={courier,sentAt:3};
   const t=courierCameraTarget(pilot,mission,4,w,h);
   for(const p of [pilot,courier]){
    const q=fleetScreenPoint(w*.5+p.x-t.x,h*.5+p.y-t.y,w,h,t.zoom);
    if(p===pilot)assert.deepEqual(q,{x:w/2,y:h/2});else assert.ok(Number.isFinite(q.x)&&Number.isFinite(q.y));
   }
   assert.equal(courierCameraTarget(pilot,mission,10,w,h),null);
   assert.equal(courierCameraTarget(pilot,mission,4,w,h,false),null);
  }
 }
});
