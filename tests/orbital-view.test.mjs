import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {orbitalEye,launchRoute,orbitalProjection,routePoint} from '../dist/orbital-view.mjs';
test('arrival begins in depth, grows into the pilot plane and differs by lane',()=>{
 const from={x:50,y:80},to={x:322,y:80},a=launchRoute(from,to,28),b=launchRoute(from,to,-28);
 assert.deepEqual(routePoint(a,0),{...from,scale:.31});
 assert.equal(routePoint(a,1).x,to.x);assert.equal(routePoint(a,1).scale,1);
 assert.ok(routePoint(a,.5).y>routePoint(b,.5).y);
});
test('overview maps a named Earth and open separation between aligned ships',()=>{
 const ally={x:0,y:152},enemy={x:420,y:-1370};
 const q=orbitalProjection([orbitalEye,ally,enemy,{x:-500,y:200}],238,81);
 const a=q(ally),b=q(enemy),e=q(orbitalEye);
 assert.equal(orbitalEye.label,'TERRA');
 assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>45);
 assert.ok(Math.hypot(a.x-e.x,a.y-e.y)>Math.hypot(b.x-e.x,b.y-e.y));
});
test('fresh pilot launches at allied bay without interrupting usual movement',()=>{
 const g=new Game({mode:'campaign',orbitalIntro:true});const d=g.orbitalDock;
 assert.equal(g.player.y,d.y-107);assert.equal(g.playerLaunch,true);const y=g.player.y;
 g.update(1/60);assert.ok(g.player.y<y);
});
test('a 1500-unit radar preserves nearby spacing and points toward remote contacts',async()=>{
 const {projectRadarContact,RADAR_RANGE}=await import('../dist/orbital-view.mjs');
 const pilot={x:205,y:-200},pick=(dx,dy)=>projectRadarContact({x:pilot.x+dx,y:pilot.y+dy},pilot,352,190);
 assert.equal(RADAR_RANGE,1500);assert.deepEqual(pick(0,0),{x:176,y:95,angle:0,out:false});
 const near=pick(450,0),mid=pick(1000,0),edge=pick(1800,0),south=pick(0,1800);
 assert.ok(near.x>205&&mid.x>near.x&&edge.x>mid.x);
 assert.ok(!mid.out&&edge.out&&south.out);
 assert.ok(Math.abs((edge.x-176)-(south.y-95))<1e-8);
 assert.equal(south.angle,Math.PI/2);
 const northeast=pick(2000,-2000);assert.equal(northeast.angle,-Math.PI/4);
 assert.ok(northeast.x<352&&northeast.y>=0);
});
