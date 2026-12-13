import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const m=name=>import(pathToFileURL(process.env.DEFCON_RUNTIME+'/'+name));
const {repairBetweenWaves,interwaveBots}=await m('interwave-repair.mjs');
const {readReformCampaign,restoreReformCampaign,storeReformCampaign,REFORM_CAMPAIGN_KEY}=await m('reform-save.mjs');
const {Game}=await m('engine.mjs');
function world(hp=100,wave=0){
 const events=[];
 return {mode:'campaign',state:'playing',time:12,orbitalDock:{x:0,y:0,hp,maxHp:160,hit:0,field:0},escalation:{wave,nextAt:14,mother:false},enemies:[],events,emit:(name,data)=>events.push({name,data})};
}
test('cura 7, uma vez por onda, sem elevar o escudo',()=>{
 const g=world();assert.equal(repairBetweenWaves(g),7);assert.equal(repairBetweenWaves(g),0);assert.equal(g.orbitalDock.field,0);assert.equal(g.orbitalDock.hp,107);
 assert.equal(g.events.length,1);assert.equal(interwaveBots(g).length,3);
 g.escalation.wave++;assert.equal(repairBetweenWaves(g),7);assert.equal(g.orbitalDock.hp,114);
});
test('limita ao casco faltante e sem animação quando inteiro',()=>{
 const g=world(157);assert.equal(repairBetweenWaves(g),3);assert.equal(g.orbitalDock.hp,160);
 const f=world(160);assert.equal(repairBetweenWaves(f),0);assert.equal(interwaveBots(f),null);
});
test('não cura fora do intervalo, nem inimigo vivo, dano recente ou ordem pendente',()=>{
 for(const fn of [g=>g.escalation.nextAt=99,g=>g.escalation.nextAt=12,g=>g.escalation.nextAt=null,g=>g.enemies=[{hp:5,dead:false}],g=>g.orbitalDock.hit=.04,g=>g.escalation.pendingOrder={},g=>g.mode='endless',g=>g.state='paused']){
  const g=world();fn(g);assert.equal(repairBetweenWaves(g),0);assert.equal(g.orbitalDock.hp,100);assert.equal(interwaveBots(g),null);
 }
});
test('não ressuscita a Base e Nêmesis invalida reparo e efeito',()=>{
 const g=world(0);assert.equal(repairBetweenWaves(g),0);assert.equal(g.orbitalDock.hp,0);
 const b=world();repairBetweenWaves(b);b.escalation.mother=true;assert.equal(repairBetweenWaves(b),0);assert.equal(interwaveBots(b),null);
});
test('recarga mantém casco e marcador sem duplicar benefício',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const g=new Game({mode:'campaign',reform:true});g.orbitalDock.hp=105;g.orbitalDock.interwaveSpent=0;
 assert(storeReformCampaign(storage,g));const s=readReformCampaign(storage);assert.equal(s.dockRepair.hull,105);
 const again=new Game({mode:'campaign',reform:true});assert(restoreReformCampaign(again,s));assert.equal(again.orbitalDock.hp,105);
 again.escalation.nextAt=again.time+1;assert.equal(repairBetweenWaves(again),0);
 delete s.dockRepair;store.set(REFORM_CAMPAIGN_KEY,JSON.stringify(s));assert(readReformCampaign(storage));
 s.dockRepair={hull:161,spent:0};store.set(REFORM_CAMPAIGN_KEY,JSON.stringify(s));assert.equal(readReformCampaign(storage),null);
});
test('retomar snapshot sem os inimigos pendentes não dá bônus indevido',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const g=new Game({mode:'campaign',reform:true});g.orbitalDock.hp=95;g.escalation.pendingOrder={};
 assert(storeReformCampaign(storage,g));const s=readReformCampaign(storage);assert.equal(s.dockRepair.spent,0);
});
test('snapshot de campanha da prévia não sobrescreve nem apaga salva anterior',()=>{
 const legacy='defcon1-reform-campaign-v1',saved=JSON.stringify({marker:'checkpoint de outra revisão'}),map=new Map([[legacy,saved]]);
 const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const g=new Game({mode:'campaign',reform:true});assert(storeReformCampaign(storage,g));
 assert.notEqual(REFORM_CAMPAIGN_KEY,legacy);
 assert.equal(map.get(legacy),saved);assert(readReformCampaign(storage));
});
