import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {pursuitCameraTarget,contextualFlightCamera} from '../dist/orbital-view.mjs';
const make=()=>new Game({mode:'campaign',orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});
test('the first defended wave leads directly to courier alert after quick repair',()=>{
 const g=make();g.missionNoticeReady=()=>true;
 assert.equal(g.contactMission.sorties.length,1);
 const stages=[g.stage],events=[];let firstClear=-1;
 for(let i=0;i<60*36&&g.stage===0;i++){
  g.player.invul=1;g.player.x=g.orbitalDock.x;g.player.y=g.orbitalDock.y-220;
  for(const e of g.contactMission.raiders)if(e.warning<=0&&e.hp>0){g.damageEnemy(e,e.hp+1);}
  g.update(1/60);for(const e of g.drain())events.push(e.type);
  if(events.includes('contactSectorSecured')&&firstClear<0)firstClear=g.time;
 }
 assert.equal(g.stage,1,'only one opening wave, then messenger sector');
 assert.ok(g.time<28,'opening needs to be short');
 assert.ok(g.orbitalDock.repair.complete,'mother ship is repaired');
 assert.ok(g.orbitalDock.wings.length>=1,'allies take over defence');
 assert.equal(events.filter(t=>t==='contactSortie').length,1);
 assert.ok(events.includes('contactSectorSecured'));
 assert.equal(events.filter(t=>t==='courierBrief').length,1);
 assert.ok(firstClear>0);
 for(let i=0;i<300;i++){g.player.invul=1;g.update(1/60);}
 assert.ok(g.interceptMission.courier,'messenger is sent after first wave');
});
test('quiet flight zooms IN while combat and boost zoom OUT, never moving the physical pilot',()=>{
 const pilot={x:120,y:-70,vx:0,vy:0,dashTime:0};
 const base={x:120,y:-70,zoom:1};
 const q=contextualFlightCamera(pilot,base,[],null,430,820,true);
 const foes=[{x:200,y:-120,hp:50,warning:0,r:16},{x:30,y:-150,hp:50,warning:0,r:17},{x:40,y:25,hp:50,warning:0,r:13}];
 const battle=contextualFlightCamera(pilot,base,foes,null,430,820,true);
 const boost=contextualFlightCamera({...pilot,vx:750,dashTime:.3},base,[],null,430,820,true);
 assert.ok(q.zoom>1.10,q.zoom);
 assert.ok(battle.zoom<1,battle.zoom);
 assert.ok(boost.zoom<1,boost.zoom);
 assert.deepEqual([pilot.x,pilot.y],[120,-70]);
});
test('during chase camera continues to frame courier after intro shot, never ultra-wide at long range',()=>{
 const pilot={x:0,y:0},m={courier:{x:420,y:-280,r:20,hp:70,dead:false},sentAt:1,result:null};
 const frame=pursuitCameraTarget(pilot,m,15,430,820);
 assert.ok(frame&&frame.zoom<1&&frame.zoom>=.55,frame);
 assert.equal(pursuitCameraTarget(pilot,m,15,430,820,false),null);
 assert.equal(pursuitCameraTarget(pilot,{...m,courier:{...m.courier,dead:true}},15,430,820),null);
 assert.equal(pursuitCameraTarget(pilot,{...m,courier:{...m.courier,x:4000}},15,430,820),null);
});
