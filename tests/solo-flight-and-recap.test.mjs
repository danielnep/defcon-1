import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {FlightRecap} from '../dist/solo-recap.mjs';
test('free flight remains playable without spawning enemies, boss or combat progression',()=>{
 const g=new Game({mode:'flight'});g.setSteer(1);g.dash();
 for(let i=0;i<75*60;i++)g.update(1/60);
 assert.equal(g.state,'playing');assert.equal(g.enemies.length,0);assert.equal(g.boss,null);
 assert.equal(g.progression.flightTime,0);assert.equal(g.score,0);assert.ok(Math.hypot(g.player.x,g.player.y)>500);
});
test('flight recap stores only four seconds, with accurate damage cause and a renderable route',()=>{
 const r=new FlightRecap();
 for(let t=0;t<7;t+=.08)r.record(t,{x:t*22,y:t*t,hp:70,shield:t>6?0:15});
 assert.equal(r.view(),null);
 r.end(7,{x:154,y:49,hp:0,shield:0},'laser');
 const a=r.view(); assert.equal(a.cause,'Feixe inimigo');assert.ok(a.seconds<4.1&&a.seconds>3);
 assert.ok(r.samples.length<=54);assert.match(a.points,/^[0-9., ]+$/);assert.match(a.tip,/escudo/);
});
