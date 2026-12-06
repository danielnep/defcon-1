import test from 'node:test';
import assert from 'node:assert/strict';
import {STAR_PLANES, ROCK_PLANES, starTrail} from '../dist/scenery.mjs';
test('background parallax moves nearer layers more than distant layers', () => {
  for (const planes of [STAR_PLANES, ROCK_PLANES]) {
    assert.ok(planes.every((factor, i) => i === 0 || factor > planes[i - 1]));
  }
});
test('star wakes follow camera displacement and get longer in nearer planes', () => {
  const near = starTrail(220, -140, STAR_PLANES.at(-1));
  const middle = starTrail(220, -140, STAR_PLANES.at(-2));
  assert.ok(near.x > middle.x && middle.x > 0);
  assert.ok(near.y < middle.y && middle.y < 0);
  assert.ok(Math.hypot(...Object.values(starTrail(1000, 800, STAR_PLANES.at(-1))).slice(0, 2)) <= 15.0000001);
});
test('no wakes while still, in reduced effects, or when the camera jumps', () => {
  assert.equal(starTrail(0, 0, .1), null);
  assert.equal(starTrail(180, -120, .1, false), null);
  assert.equal(starTrail(2400, 0, .1), null);
  assert.equal(starTrail(NaN, 0, .1), null);
});
