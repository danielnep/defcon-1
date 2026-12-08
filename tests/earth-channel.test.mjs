import test from 'node:test';
import assert from 'node:assert/strict';
import * as view from '../dist/orbital-view.mjs';
test('Earth channel exists only during short campaign arrivals',()=>{
 assert.equal(typeof view.earthChannelArrival,'function');
 const d={hp:160,wings:[]};
 assert.equal(view.earthChannelArrival({mode:'flight',stage:0,time:.2,playerLaunch:true,orbitalDock:d}),null);
 assert.equal(view.earthChannelArrival({mode:'campaign',stage:0,time:1.2,playerLaunch:true,orbitalDock:d}),null);
 assert.equal(view.earthChannelArrival({mode:'campaign',stage:0,time:.3,playerLaunch:true,orbitalDock:d}).age,.3);
 d.wings=[{slot:0,launchAt:4},{slot:1,launchAt:6}];
 assert.equal(view.earthChannelArrival({mode:'campaign',stage:2,time:6.4,orbitalDock:d}).slot,1);
 assert.equal(view.earthChannelArrival({mode:'campaign',stage:2,time:8,orbitalDock:d}),null);
 d.hp=0;assert.equal(view.earthChannelArrival({mode:'campaign',stage:2,time:6.4,orbitalDock:d}),null);
});
test('the depth-projected helix aligns its endpoints and keeps the filaments distinct',()=>{
 const a={x:31,y:58},b={x:375,y:399};
 assert.deepEqual(view.earthChannelPoint(a,b,0,.3,1),a);
 assert.ok(Math.hypot(view.earthChannelPoint(a,b,1,.3,1).x-b.x,view.earthChannelPoint(a,b,1,.3,1).y-b.y)<1e-8);
 assert.notDeepEqual(view.earthChannelPoint(a,b,.5,.3,0),view.earthChannelPoint(a,b,.5,.3,1));
 assert.deepEqual(view.earthChannelPoint(a,a,.5,.3,1),a);
});
