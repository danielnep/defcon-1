import test from 'node:test';
import assert from 'node:assert/strict';
import {premiumPreview,simulatedBundleParts} from '../dist/premium-preview.mjs';
test('a demonstração calcula preço final e economia a partir dos itens avulsos',()=>{
 assert.deepEqual(simulatedBundleParts(),{base:1780,price:1424,saving:356,percent:20});
 assert.equal(simulatedBundleParts([990],20),null);assert.equal(simulatedBundleParts([990,790],120),null);
});
test('a vitrine não permite parâmetros de combate nem IDs externos',()=>{
 assert.equal(premiumPreview('arbitrary').kind,'standard');
 for(const id of ['eclipse','boreal','equinox']){
  const item=premiumPreview(id);
  assert.ok(!['damage','speed','rate','weapon','shield'].some(k=>Object.hasOwn(item,k)));
 }
});
