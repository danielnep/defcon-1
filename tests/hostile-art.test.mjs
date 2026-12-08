import test from 'node:test';
import assert from 'node:assert/strict';
import {earthDispenserOutline,hostilePlanform} from '../dist/capital-mesh.mjs';
import {enemyCraftOutline} from '../dist/craft.mjs';
test('caças hostis têm quatro silhuetas próprias, nenhuma para Vanguarda',()=>{
 const d=['scout','hunter','gunner','tank'].map(enemyCraftOutline);
 assert.equal(new Set(d).size,4);assert.ok(d.every(v=>v.startsWith('M')));
 assert.equal(enemyCraftOutline('player'),null);
});
test('plataforma tem oito lados iguais e as três matrizes hostis não repetem a silhueta',()=>{
 const sizes=earthDispenserOutline.map(([x,y],i,a)=>Math.hypot(x-a[(i+1)%8][0],y-a[(i+1)%8][1]));
 assert.ok(Math.max(...sizes)-Math.min(...sizes)<.2);
 const forms=['vespa','manta','forja'].map(hostilePlanform);
 assert.equal(new Set(forms.map(v=>JSON.stringify(v))).size,3);
 assert.ok(forms.every(v=>v.length>8));
});
