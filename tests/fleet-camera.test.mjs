import test from 'node:test';
import assert from 'node:assert/strict';
import * as v from '../dist/orbital-view.mjs';
test('combat framing smoothly includes a nearby capital while staying focused on the pilot',()=>{
 assert.equal(typeof v.fleetCameraTarget,'function');
 const pilot={x:0,y:0},carrier={x:590,y:-250,r:112};
 const target=v.fleetCameraTarget(pilot,carrier,800,600,true);
 assert.ok(target.zoom>=.54&&target.zoom<1&&target.x>0&&target.x<carrier.x*.6);
 const p=v.fleetScreenPoint(400-target.x,336-target.y,800,600,target.zoom);
 const h=v.fleetScreenPoint(400+carrier.x-target.x,336+carrier.y-target.y,800,600,target.zoom);
 assert.ok(p.x>15&&p.x<785&&p.y>10&&p.y<590);
 assert.ok(h.x>20&&h.x<780&&h.y>30&&h.y<570);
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
 const projected=v.fleetScreenPoint(195+400-x,844*.56-570-y,390,844,zoom);
 const pilot=v.fleetScreenPoint(195-x,844*.56-y,390,844,zoom);
 assert.ok(projected.x+116*zoom<390&&projected.y-116*zoom>0);
 assert.ok(pilot.x>12&&pilot.x<378&&pilot.y>12&&pilot.y<832);
});
