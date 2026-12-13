import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const m=f=>import(pathToFileURL(process.env.DEFCON_RUNTIME+'/'+f));
const {battleReadout}=await m('battle-readout.mjs');const {DEFENSE_WAVES,reformWaveStatus}=await m('reform-escalation.mjs');
for(let wave=0;wave<DEFENSE_WAVES.length;wave++){
 const row=DEFENSE_WAVES[wave];const g={mode:'campaign',escalation:{wave,rank:row.rank,kills:1,mother:false},enemies:[],kills:1};
 const ui=battleReadout(g).wave,main=reformWaveStatus(g.escalation);
 console.log(JSON.stringify({wave:wave+1,quota:row.quota,ui,main,match:ui==='1 / '+row.quota}));
 if(process.env.EXPECT_FIXED)assert.equal(ui,'1 / '+row.quota);
}
const g={mode:'campaign',escalation:{wave:7,rank:5,kills:0,mother:true},boss:{hp:90,maxHp:100},enemies:[],kills:61};assert.equal(battleReadout(g).wave,'NÊMESIS');assert.equal(battleReadout(g).capital,90);
