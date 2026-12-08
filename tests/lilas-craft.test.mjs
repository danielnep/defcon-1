import test from 'node:test';
import assert from 'node:assert/strict';
import {LILAS_HULLS,lilasPorts,drawLilasCraft} from '../dist/lilas-craft.mjs';
test('16 separate hulls, stable pivot convention and bilateral engine sockets',()=>{
 assert.equal(Object.keys(LILAS_HULLS).length,16);
 for(const [kind,[d,x,y]] of Object.entries(LILAS_HULLS)){
  assert.ok(d.startsWith('M')&&d.endsWith('Z'));assert.ok(x>0&&y>0);
  assert.deepEqual(lilasPorts(kind),[[-y,-x],[-y,x]]);
 }
 assert.equal(lilasPorts('unknown'),null);
});
test('unsupported Path2D returns safe fallback',()=>{assert.equal(drawLilasCraft({},14,'unknown'),false);});
