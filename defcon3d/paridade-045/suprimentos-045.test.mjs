import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const m=f=>import(pathToFileURL(process.env.DEFCON_RUNTIME+'/'+f));
const {rewardBeaconSignal,placeRewardBeacons}=await m('beacon-layout.mjs');
const {LESSONS}=await m('guide.mjs');
test('os sinais nomeiam carga, energia, escudo e casco sem conflitar',()=>{
 assert.deepEqual(rewardBeaconSignal('boost'),{label:'IMPULSO',mark:'ϟ'});
 assert.deepEqual(rewardBeaconSignal('energy'),{label:'ENERGIA',mark:'◇'});
 assert.deepEqual(rewardBeaconSignal('guard'),{label:'ESCUDO',mark:'⬡'});
 assert.deepEqual(rewardBeaconSignal('repair'),{label:'REPARO',mark:'+'});
 assert.equal(rewardBeaconSignal(undefined).label,'ITEM');
 assert(LESSONS.energy.tip.includes('não repõe a barra')&&LESSONS.boost.copy.includes('raio verde')&&LESSONS.space.tip.includes('tira vida do casco'));
});
test('a geometria de um marcador mantém o rótulo com a posição calculada',()=>{
 for(const [w,h] of [[800,360],[568,320],[390,720]]){
  const a=placeRewardBeacons([{x:w+1,y:h-70,...rewardBeaconSignal('boost')}],w,h)[0];
  assert(a&&a.label==='IMPULSO'&&a.mark==='ϟ'&&a.rect.right<=w&&a.rect.bottom<=h);
 }
});
