import {test} from 'node:test';import assert from 'node:assert/strict';
import {makeProfile,loadProfile,keepProfile,finishSortie,pickShip,profileKey} from '../src/perfil.mjs';
const memory=()=>{let records={};return {getItem:k=>records[k],setItem:(k,v)=>{records[k]=v;}};};
test('seleção nova persiste e a versão anterior permanece intacta',()=>{
 const s=memory();s.setItem('defcon1-reform-campaign-v1','preservado');const p=loadProfile(s);assert(pickShip(p,'zefero'));assert(!pickShip(p,'cargueiro'));assert(keepProfile(s,p));
 assert.equal(loadProfile(s).ship,'zefero');assert.equal(s.getItem('defcon1-reform-campaign-v1'),'preservado');
 s.setItem(profileKey,JSON.stringify({version:0,ship:'zefero'}));assert.deepEqual(loadProfile(s),makeProfile());
});
test('prêmios e pontuação creditam uma vez por partida encerrada',()=>{
 const p=makeProfile(),g={mode:'proof',outcome:'protected',kills:{pilot:1,defense:0},points:100};
 assert.deepEqual(finishSortie(p,g),{points:100,added:['Primeira interceptação','Defensora da Terra']});
 assert.equal(finishSortie(p,g),null);assert.equal(p.intercepted,1);assert.equal(p.best,100);assert.equal(p.sorties,1);
 assert.equal(finishSortie(p,{mode:'campaign',outcome:null}),null);
});
