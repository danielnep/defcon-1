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
