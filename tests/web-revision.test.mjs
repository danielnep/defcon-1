import test from 'node:test';
import assert from 'node:assert/strict';
import {createRevisionCheck} from '../dist/web-revision.mjs';
const current = 'a'.repeat(40);
const different = 'b'.repeat(40);

test('waits until the game returns to the menu, then reloads once', async () => {
  let safe = false, count = 0;
  const check = createRevisionCheck({revision: current, read: async () => different, canReload: () => safe, reload: () => count++});
  await check();
  assert.equal(count, 0);
  safe = true;
  await check();
  await check();
  assert.equal(count, 1);
});

test('ignores unchanged, unavailable, offline or malformed version markers', async () => {
  let count = 0;
  for (const v of [current, '', 'bad', null]) {
    const check = createRevisionCheck({revision: current, read: async () => { if (v === null) throw Error('offline'); return v; }, canReload: () => true, reload: () => count++});
    await check();
  }
  assert.equal(count, 0);
});

test('skips version polling in Android and local preview when no deploy revision is marked', async () => {
  let read = 0;
  const check = createRevisionCheck({revision: 'local', read: async () => { read++; return different; }, canReload: () => true, reload: () => assert.fail()});
  await check();
  assert.equal(read, 0);
});

test('stale service-worker HTML cannot cause reload; waits for target HTML', async () => {
  let served = current, count = 0;
  const check = createRevisionCheck({revision: current, read: async () => different,
    canReload: () => true, ready: async target => served === target, reload: () => count++});
  await check(); await check();
  assert.equal(count, 0);
  served = different;
  await check(); await check();
  assert.equal(count, 1);
});
test('same target is never reloaded twice across fresh page instances', async () => {
  let count = 0;
  const claimed = new Set();
  const make = () => createRevisionCheck({revision: current, read: async () => different,
    canReload: () => true, claim: target => !claimed.has(target) && !!claimed.add(target),
    reload: () => count++});
  await make()(); await make()(); await make()();
  assert.equal(count, 1);
});
test('does not reload if user starts a game while checking cache readiness', async () => {
  let safe = true, count = 0;
  const check = createRevisionCheck({revision: current, read: async () => different,
    canReload: () => safe, ready: async () => { safe = false; return true; }, reload: () => count++});
  await check();
  assert.equal(count, 0);
});
