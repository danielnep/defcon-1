import test from 'node:test';
import assert from 'node:assert/strict';
import {ROCK_FAMILIES} from '../dist/rock-art.mjs';
import {Game} from '../dist/engine.mjs';
test('scenery has distinct silhouettes, palettes and surface marks',()=>{
 assert.equal(ROCK_FAMILIES.length,3);
 for(const read of [x=>x.shape.length,x=>x.colors[0],x=>x.mark])assert.equal(new Set(ROCK_FAMILIES.map(read)).size,3);
});
test('the shield flashes towards the impact with unchanged absorption',()=>{
 const g=new Game();g.player.invul=0;
 const before=g.player.shield,hp=g.player.hp;
 g.hurt(16,'bullet',{x:g.player.x,y:g.player.y-80});
 assert.equal(g.player.shield,before-16);
 assert.equal(g.player.hp,hp);
 assert.equal(g.player.shieldHitAngle,-Math.PI/2);
 assert.ok(g.player.shieldFlash>0);
});
