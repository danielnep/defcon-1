import test from 'node:test';
import assert from 'node:assert/strict';
import {Game, longShotBonus} from '../dist/engine.mjs';
test('distance score has a minimum, rises slowly, and caps at 15%', () => {
  assert.equal(longShotBonus(100, 140), 0);
  assert.equal(longShotBonus(100, 295), 8);
  assert.equal(longShotBonus(100, 450), 15);
  assert.equal(longShotBonus(100, 999), 15);
  assert.equal(longShotBonus(100, NaN), 0);
});
test('only the distance carried by the finishing projectile affects the kill score', () => {
  const game = new Game();
  const first = game.spawnEnemy('scout', 0, -300); first.warning=0; first.hp=100;
  game.damageEnemy(first, 50, false, 480);
  game.damageEnemy(first, 50);
  assert.equal(game.score, 100);
  const second = game.spawnEnemy('scout', 0, -400); second.warning=0;
  game.damageEnemy(second, second.hp, false, 480);
  assert.equal(game.score, 215);
  assert.equal(game.events.filter(e=>e.type==='kill').at(-1).distanceBonus,15);
});
test('projectile scoring uses the travelled path, not current player position', () => {
  const game=new Game(); game.asteroids=[]; game.spawnTimer=100; game.fireTimer=100;
  const enemy=game.spawnEnemy('scout',80,300); enemy.warning=0; enemy.hp=1; enemy.speed=0; enemy.fire=100;
  game.bullets=[{x:61,y:300,vx:600,vy:0,r:3,life:1,travel:450,damage:9,hitIds:[]}];
  game.update(1/60);
  assert.equal(game.kills,1);
  assert.equal(game.events.filter(e=>e.type==='kill').at(-1).distanceBonus,15);
});
