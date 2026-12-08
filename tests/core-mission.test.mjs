import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {coreStatus} from '../dist/core-mission.mjs';

test('Núcleo exige chefe, voo fora da interferência e transmissão manual', () => {
  const game = new Game({stage: 4, campaignObjectives: true});
  assert.match(coreStatus(game), /Nêmesis/);
  game.stageKills = 10000;
  game.update(.01);
  assert.equal(game.coreMission.phase, 'battle');
  game.boss.warning = 0;
  game.damageBoss(game.boss.hp);
  const cores = game.cores;
  assert.equal(game.state, 'playing');
  assert.equal(game.boss, null);
  assert.match(coreStatus(game), /320 m/);
  game.pulse();
  assert.equal(game.state, 'playing');
  game.player.x += 330;
  game.player.pulseCd = 0;
  game.pause();
  assert.equal(game.pulse(), false);
  game.resume();
  assert.equal(game.pulse(), true);
  game.update(.01);
  assert.equal(game.state, 'victory');
  assert.equal(game.pulse(), false);
  assert.equal(game.cores, cores + 60);
  assert.equal(game.events.filter(e => e.type === 'victory').length, 1);
});

test('a melhoria de Ruptura entra no mesmo combate do checkpoint', () => {
  const game = new Game({stage: 3, campaignObjectives: true});
  assert.equal(game.coreMission, null);
  game.state = 'intermission';
  assert.equal(game.choosePerk('damage'), true);
  assert.equal(game.stage, 4);
  assert.equal(game.perks.damage, 1);
  assert.equal(game.coreMission.phase, 'battle');
  assert.equal(game.boss.final, true);
});
