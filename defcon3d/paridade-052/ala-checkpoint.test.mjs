import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const m=n=>import(pathToFileURL(process.env.DEFCON_RUNTIME+'/'+n));
const {Game}=await m('engine.mjs');const {storeReformCampaign,readReformCampaign,restoreReformCampaign}=await m('reform-save.mjs');const {orderOrbitalWing}=await m('orbital-defense.mjs');
for(const [label,attack,recall,mod,expected] of [['70% defesa',30,false,undefined,[30,false]],['ataque total',100,false,undefined,[100,false]],['defesa total',0,false,undefined,[0,false]],['reagrupar',30,true,undefined,[30,true]],['legado',30,false,null,[50,false]],['inválido',30,false,{attack:101,recall:true},[50,false]],['tipo errado',30,false,{attack:'30',recall:true},[50,false]]]){
 const g=new Game({mode:'campaign',reform:true}),h=new Game({mode:'campaign',reform:true});let raw;
 const store={setItem:(_k,v)=>raw=v,getItem:()=>raw};
 orderOrbitalWing(g,'split',attack);if(recall)orderOrbitalWing(g,'recall');g.orbitalDock.hp=153;g.orbitalDock.interwaveSpent=0;
 assert(storeReformCampaign(store,g));if(mod!==undefined){const q=JSON.parse(raw);if(mod===null)delete q.wingOrder;else q.wingOrder=mod;raw=JSON.stringify(q);}
 assert(restoreReformCampaign(h,readReformCampaign(store)));assert.deepEqual([h.orbitalDock.wingAttack,h.orbitalDock.wingRecall],expected);assert.equal(h.orbitalDock.hp,153);assert.equal(h.orbitalDock.interwaveSpent,0);
 console.log(label,JSON.stringify(expected),'casco 153');
}
