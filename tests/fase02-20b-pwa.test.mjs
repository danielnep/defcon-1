import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {craftVisualScale,deltaOutline,aftNozzle} from '../dist/craft.mjs';
const read=n=>readFileSync(new URL('../dist/'+n,import.meta.url));
test('remaining fighter families are shorter and retain two individual aft anchors',()=>{
 for(const kind of ['lancer','cyclone','bastion','assault','scout','hunter','gunner','tank','interceptor','guardian','earth-wing']){
  const [sx,sy]=craftVisualScale(kind);assert.ok(sx<1&&sy>0);
  const a=aftNozzle(kind,14,-1),b=aftNozzle(kind,14,1);
  assert.equal(a[0],b[0]);assert.equal(a[1],-b[1]);assert.ok(a[0]<0);
 }
 assert.deepEqual(craftVisualScale('player'),[1,1]);assert.deepEqual(craftVisualScale('boss'),[1,1]);
});
test('mobile PWA manifest is standalone and every icon/install module is cached',()=>{
 const m=JSON.parse(read('manifest.webmanifest')),files=JSON.parse(read('offline-manifest.json'));
 assert.equal(m.display,'standalone');assert.equal(m.orientation,'any');assert.equal(m.start_url,'./');
 for(const size of [192,512]){
  const entry=m.icons.find(i=>i.sizes===size+'x'+size);
  assert.ok(entry);assert.ok(files.includes(entry.src));
  const bytes=read(entry.src.slice(2));assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);
 }
 assert.ok(files.includes('./install.mjs'));assert.ok(files.includes('./manifest.webmanifest'));
 assert.match(read('index.html').toString(),/id="install-game"/);
});
