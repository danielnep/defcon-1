import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const {reformWaveStatus}=await import(pathToFileURL(resolve(process.env.DEFCON_RUNTIME,'reform-escalation.mjs')));
test('a primeira onda informa a quota de abate real, não a quota do perfil',()=>assert.equal(reformWaveStatus({wave:0,rank:0,kills:0}),'ONDA 1/8 · SONDA · 0/4'));
test('as ondas do mesmo perfil aparecem separadas, com suas quotas próprias',()=>{
 assert.match(reformWaveStatus({wave:2,rank:2,kills:5}),/ONDA 3\/8.*MANTA.*5\/6/);
 assert.match(reformWaveStatus({wave:3,rank:2,kills:5}),/ONDA 4\/8.*MANTA.*5\/7/);
});
test('o estado da nave-mãe não finge que é outra onda de escolta',()=>assert.equal(reformWaveStatus({wave:7,rank:5,kills:12,mother:true}),'NAVE-MÃE / NÊMESIS'));
