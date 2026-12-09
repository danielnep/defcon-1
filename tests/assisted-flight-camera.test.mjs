import test from 'node:test';
import assert from 'node:assert/strict';
import {flightThrust} from '../dist/navigation.mjs';
import {Game} from '../dist/engine.mjs';
import {adaptivePilotCamera,fleetCameraTarget,combatCameraTarget,fleetScreenPoint} from '../dist/orbital-view.mjs';
test('active flight computer removes excess drift progressively, with visible lateral thrust',()=>{
 const p={x:0,y:0,vx:0,vy:215},old={...p};
 flightThrust(p,0,215,false,1/60,1,false,true);
 assert.ok(p.vy>200&&p.rcsLevel>0&&p.retroLevel===0);
 for(let i=1;i<90;i++)flightThrust(p,0,215,false,1/60,1,false,true);
 for(let i=0;i<90;i++)flightThrust(old,0,215,false,1/60,1,false);
 assert.ok(p.vy<25&&p.vx>200,{p,old});assert.equal(old.vy,215);
});
test('boost recovery uses actual retro thrust and returns toward cruise, not an instant speed cap',()=>{
 const p={x:0,y:0,vx:906,vy:0};flightThrust(p,0,215,false,1/60,1,false,true);
 assert.ok(p.vx>850&&p.vx<906&&p.retroLevel>0);
 for(let i=1;i<90;i++)flightThrust(p,0,215,false,1/60,1,false,true);
 assert.ok(p.vx>=215&&p.vx<230,p);
});
test('actual game flight uses the same assisted physics, preserves ship grip differences',()=>{
 const slips=[];
 for(const ship of ['lancer','vanguard','bastion']){
 const g=new Game({mode:'flight',ship,random:()=>.5});g.asteroids=[];g.asteroidTimer=999;
 Object.assign(g.player,{angle:0,vx:0,vy:215});g.player.speed=g.ship.speed;
 for(let i=0;i<60;i++)g.update(1/60);
 slips.push(Math.abs(g.player.vy));
 }
 assert.ok(slips[0]>slips[1]&&slips[1]>slips[2],slips);
});
test('camera zooms in for calm flight, out for boost and keeps prior capital framing',()=>{
 for(const [w,h] of [[390,844],[844,390],[1366,768]]){
  const p={x:0,y:0,vx:215,vy:0,dashTime:0},base={x:0,y:0,zoom:1};
  const close=adaptivePilotCamera(p,base,[],w,h);assert.ok(close.zoom>1);
  const boost=adaptivePilotCamera({...p,dashTime:.2,vx:920},base,[],w,h);assert.ok(boost.zoom<1);
  const q=fleetScreenPoint(w*.5-boost.x,h*.56-boost.y,w,h,boost.zoom);
  assert.ok(q.x>w*.25&&q.x<w*.75);
  const cap=fleetCameraTarget(p,{x:590,y:-250,r:112},w,h);
  assert.equal(adaptivePilotCamera(p,cap,[],w,h),cap);
  assert.equal(adaptivePilotCamera(p,base,[],w,h,false),base);
 }
});

test('quiet contextual zoom gives a visible close-up and backs off with nearby threats',()=>{
 for(const [w,h] of [[360,640],[640,360],[1280,720]]){
  const p={x:0,y:0,vx:215,vy:0,dashTime:0},base={x:0,y:0,zoom:1};
  const quiet=adaptivePilotCamera(p,base,[],w,h);
  assert.ok(quiet.zoom>=1.18&&quiet.zoom<=1.28);
  const one=adaptivePilotCamera(p,base,[{x:170,y:0,hp:40,warning:0}],w,h);
  assert.ok(one.zoom>1&&one.zoom<quiet.zoom);
  const two=adaptivePilotCamera(p,base,[{x:170,y:0,hp:40,warning:0},{x:0,y:150,hp:40,warning:0}],w,h);
  assert.ok(two.zoom<=1);
  assert.equal(adaptivePilotCamera(p,base,[],w,h,false),base);
 }
});
test('a centered capital framing cannot be overridden by quiet close-up',()=>{
 const p={x:0,y:0,vx:215,vy:0},cap=fleetCameraTarget(p,{x:0,y:100,r:148,hp:100},1280,720);
 assert.equal(cap.zoom,1);
 assert.equal(adaptivePilotCamera(p,cap,[],1280,720),cap);
});
