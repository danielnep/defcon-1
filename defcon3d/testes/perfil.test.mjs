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
import {readCampaign,saveCampaign,applyCheckpoint,checkpointKey} from '../src/checkpoint.mjs';
import {combatState} from '../src/combate.mjs';
test('checkpoint de campanha recupera a onda, casco e créditos sem tocar na versão anterior',()=>{
 const s=memory(),g=combatState('campaign');s.setItem('defcon1-reform-campaign-v1','inalterado');
 g.progress.rank=2;g.protections=2;g.hull=74;g.kills.pilot=3;g.kills.defense=2;g.events=['wave'];
 assert(saveCampaign(s,g));const fresh=combatState('campaign');assert(applyCheckpoint(fresh,readCampaign(s)));
 assert.equal(fresh.progress.rank,2);assert.equal(fresh.hull,74);assert.equal(fresh.points,500);assert.equal(fresh.protections,2);
 assert.equal(s.getItem('defcon1-reform-campaign-v1'),'inalterado');
 s.setItem(checkpointKey,JSON.stringify({v:1,rank:99}));assert.equal(readCampaign(s),null);
});
import {chooseLivery} from '../src/insignias.mjs';
test('pintura bloqueada não é equipada, prêmio aparece na conclusão e persiste sem gastos',()=>{
 const storage=memory(),p=makeProfile();assert.equal(p.livery,'padrao');assert(!chooseLivery(p,'vigilia'));
 finishSortie(p,{mode:'proof',outcome:'protected',kills:{pilot:1},points:100});
 assert(chooseLivery(p,'vigilia'));assert(!chooseLivery(p,'aurora'));assert.equal(p.points,100);
 keepProfile(storage,p);assert.equal(loadProfile(storage).livery,'vigilia');
 storage.setItem(profileKey,JSON.stringify({...p,livery:'aurora'}));assert.equal(loadProfile(storage).livery,'padrao');
});
