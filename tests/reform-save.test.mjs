import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {readReformCampaign,storeReformCampaign,restoreReformCampaign,clearReformCampaign,REFORM_CAMPAIGN_KEY} from '../dist/reform-save.mjs';
const storage=()=>{const m=new Map([['defcon1-edition2016','clássico intacto']]);return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
const game=()=>new Game({mode:'campaign',reform:true,random:()=>.4});
test('aguarda o rádio de novo, preserva seis contadores e não toca no clássico',()=>{
 const s=storage(),g=game();
 for(let i=0;i<6;i++)g.killEnemy(g.spawnEnemy('scout',0,-350));
 g.player.hp=47;g.player.shield=7;g.player.reserveUsed=true;
 assert.equal(storeReformCampaign(s,g),true);
 const saved=readReformCampaign(s);assert.equal(saved.phase,'alert');
 const next=game();next.drain();assert.equal(restoreReformCampaign(next,saved),true);
 assert.deepEqual(next.reformKills,[6,0,0,0,0,0]);assert.equal(next.player.hp,47);assert.equal(next.player.shield,7);
 assert.equal(next.drain().filter(e=>e.type==='reformAdvance').length,1);
 next.reformNoticeDone=()=>false;next.time=10;assert.equal(next.advanceReform(),false);
 next.reformNoticeDone=()=>true;assert.equal(next.advanceReform(),true);assert.equal(next.escalation.rank,1);
 assert.equal(s.getItem('defcon1-edition2016'),'clássico intacto');assert.equal(clearReformCampaign(s),true);assert.equal(readReformCampaign(s),null);
});
test('reentrada na Nêmesis, sem duplicar adversário ou recompensa',()=>{
 const s=storage(),g=game();g.escalation.rank=5;g.escalation.mother=true;g.spawnBoss();
 assert.equal(storeReformCampaign(s,g),true);const n=game();n.drain();
 assert.equal(restoreReformCampaign(n,readReformCampaign(s)),true);
 assert.equal(n.drain().filter(e=>e.type==='boss').length,1);assert.ok(n.boss?.final);
 assert.equal(n.advanceReform(),false);assert.equal(n.cores,0);
});
test('arquivos corrompidos, rank inventado, estados encerrados e storage bloqueado não restauram',()=>{
 const s=storage(),g=game();assert.ok(storeReformCampaign(s,g));const raw=JSON.parse(s.getItem(REFORM_CAMPAIGN_KEY));
 for(const wrong of [{rank:6},{phase:'mother'},{count:6},{kills:2},{ship:'invalid'},{hp:0}]){
  s.setItem(REFORM_CAMPAIGN_KEY,JSON.stringify({...raw,...wrong}));assert.equal(readReformCampaign(s),null);
 }
 s.setItem(REFORM_CAMPAIGN_KEY,'{');assert.equal(readReformCampaign(s),null);
 g.state='dead';assert.equal(storeReformCampaign(s,g),false);
 assert.equal(storeReformCampaign({setItem(){throw Error('quota');}},game()),false);
});

test('pausa salva uma onda incompleta e não cria rádio novo antes da cota',()=>{
 const s=storage(),g=game();
 const first=g.spawnEnemy('scout',0,-350);g.killEnemy(first);g.pause();
 assert.equal(storeReformCampaign(s,g),true);
 const next=game();next.drain();assert.equal(restoreReformCampaign(next,readReformCampaign(s)),true);
 assert.equal(next.escalation.kills,1);assert.equal(next.drain().some(e=>e.type==='reformAdvance'),false);
 const target=next.spawnEnemy('scout',0,-350);next.killEnemy(target);assert.equal(next.escalation.kills,2);
});
