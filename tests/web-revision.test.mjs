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
