import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const m=f=>import(pathToFileURL(process.env.DEFCON_RUNTIME+'/'+f));const {Game}=await m('engine.mjs');const {storeReformCampaign,readReformCampaign,restoreReformCampaign}=await m('reform-save.mjs');
for (const [label,previous,override,expected] of [['creditado',5,undefined,5],['nenhum',0,undefined,0],['legado',5,null,0],['inválido',5,-4,0]]){
 const g=new Game({mode:'campaign',reform:true});g.cores=7;g.reformPlasmaPaid=previous;g.orbitalDock.hp=153;let s;
 const store={setItem:(_k,v)=>s=v,getItem:()=>s};assert(storeReformCampaign(store,g));if(override!==undefined){const x=JSON.parse(s);if(override===null)delete x.plasmaPaid;else x.plasmaPaid=override;s=JSON.stringify(x);}
 const h=new Game({mode:'campaign',reform:true});assert(restoreReformCampaign(h,readReformCampaign(store)));assert.equal(h.reformPlasmaPrior,expected);assert.equal(h.cores,0);assert.equal(h.orbitalDock.hp,153);
 console.log(label,JSON.stringify({totalExibido:h.reformPlasmaPrior,creditavel:h.cores,base:h.orbitalDock.hp}));
}
