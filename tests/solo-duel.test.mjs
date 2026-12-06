import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
test('offline duel spawns one named opponent, no boss, and ends when the opponent is defeated',()=>{
 const g=new Game({mode:'duel',random:()=>.5});
 g.nextBossAt=0;g.player.invul=9000;g.fireTimer=9000;
 for(let i=0;i<200;i++)g.update(1/60);
 assert.equal(g.enemies.length,1);assert.equal(g.boss,null);
 assert.ok(g.duelRival.name===undefined&&g.duelRival.pilot);
 g.duelRival.warning=0;
 g.damageEnemy(g.duelRival,5000);
 assert.equal(g.state,'victory');assert.ok(g.drain().some(e=>e.type==='victory'));
});
