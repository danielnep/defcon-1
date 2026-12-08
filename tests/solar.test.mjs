import test from 'node:test';
import assert from 'node:assert/strict';
import {DESTINATIONS,solarBackdrop} from '../dist/solar.mjs';
test('Earth anchors the starting region; other planets are discovered one at a time',()=>{
 assert.deepEqual(solarBackdrop(0,0),{earth:true,opacity:1});
 assert.ok(solarBackdrop(900,0).opacity<1);
 assert.equal(solarBackdrop(9000,9000),null);
 for(const p of DESTINATIONS){
  const result=solarBackdrop(Math.cos(p.angle)*p.distance,Math.sin(p.angle)*p.distance);
  assert.equal(result.planet.name,p.name);
  assert.equal(result.opacity,1);
 }
 assert.equal(new Set(DESTINATIONS.map(p=>p.name)).size,7);
});
import {ORBITS,orbitalPosition} from '../dist/solar.mjs';
test('orbital paths close in one period and have different nearest and farthest distances',()=>{
 const [period,e]=ORBITS.Marte;
 const near=orbitalPosition('Marte',0),far=orbitalPosition('Marte',period/10),full=orbitalPosition('Marte',period/5);
 assert.ok(Math.abs(near.x-(1-e))<1e-9);
 assert.ok(Math.abs(far.x+(1+e))<1e-9);
 assert.ok(Math.hypot(full.x-near.x,full.y-near.y)<1e-9);
 assert.notDeepEqual(orbitalPosition('Marte',8),orbitalPosition('Saturno',8));
});
import {PLANET_PARALLAX,planetScreenPosition} from '../dist/solar.mjs';
import {ROCK_PLANES} from '../dist/scenery.mjs';
test('distant planet position follows a fixed world anchor, slower than scenic rocks',()=>{
 const anchor={x:0,y:0}, orbit={x:0,y:0}, before=planetScreenPosition(anchor,1000,750,false,null,orbit,55);
 const after=planetScreenPosition({x:1000,y:500},1000,750,false,null,orbit,55);
 assert.equal(before.x-after.x,1000*PLANET_PARALLAX);
 assert.equal(before.y-after.y,500*PLANET_PARALLAX);
 assert.ok(ROCK_PLANES.every(f=>f>PLANET_PARALLAX));
 const mars=DESTINATIONS[0],world={x:Math.cos(mars.angle)*mars.distance,y:Math.sin(mars.angle)*mars.distance};
 assert.deepEqual(planetScreenPosition(world,1000,750,false,mars,orbit,55),before);
});
import * as solar from '../dist/solar.mjs';
test('free flight retains both fixed landmarks in overlapping approaches',()=>{
 const a=DESTINATIONS.at(-2),b=DESTINATIONS.at(-1);
 const xy=p=>({x:Math.cos(p.angle)*p.distance,y:Math.sin(p.angle)*p.distance});
 const ax=xy(a),bx=xy(b),mid={x:(ax.x+bx.x)*.5,y:(ax.y+bx.y)*.5};
 assert.equal(typeof solar.surveySky,'function');
 const now=solar.surveySky(mid.x,mid.y);const later=solar.surveySky(mid.x,mid.y,3600);
 assert.ok(now.some(x=>x.planet===a)&&now.some(x=>x.planet===b));
 assert.deepEqual(now,later);
 assert.notDeepEqual(solar.projectSurveyPlanet(mid,1000,750,now.find(x=>x.planet===a)),solar.projectSurveyPlanet(mid,1000,750,now.find(x=>x.planet===b)));
 assert.equal(solar.surveyRoute(ax.x,ax.y,new Set()).sighting,a.name);
});
