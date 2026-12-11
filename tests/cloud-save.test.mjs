import test from 'node:test';
import assert from 'node:assert/strict';
import {collectSave,unpackSave,createCloudSave} from '../dist/cloud-save.mjs';
const fixture=()=>{const map=new Map(Object.entries({
 'defcon1-edition2016':JSON.stringify({sound:false,cores:8,checkpoint:{sector:2}}),
 'defcon1-agents-v1':JSON.stringify({version:1,serial:2,active:'pilot-1',profiles:{
 'pilot-1':{id:'pilot-1',name:'A',inventory:{cores:8,checkpoint:{sector:2}},history:[{id:'run1'}],rewards:{missions:1}},
 'pilot-2':{id:'pilot-2',name:'B',inventory:{cores:3,checkpoint:null},history:[],rewards:{missions:0}}
 }}),'defcon1-hull-pilot-1':'delta'}));return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};};
const readReward=async id=>({wallet:{cores:id==='pilot-1'?8:3}});
test('snapshot separates two pilots and reconstructs local save',async()=>{
 const storage=fixture(),s=await collectSave(storage,readReward),r=unpackSave(s);
 assert.equal(s.settings.local.sound,false);assert.equal(s.settings.local.cores,undefined);
 assert.equal(s.profiles[0].inventory.checkpoint,undefined);assert.equal(s.profiles[0].checkpoint.sector,2);
 assert.equal(r.memory.profiles['pilot-2'].inventory.cores,3);assert.equal(r.rewards['pilot-1'].wallet.cores,8);
 assert.equal(r.aux['defcon1-hull-pilot-1'],'delta');assert.equal(r.local.checkpoint.sector,2);
});
test('network failure and version conflict preserve local progress',async()=>{
 const storage=fixture(),original=storage.getItem('defcon1-agents-v1');
 let mode='offline',calls=0;
 const sync=createCloudSave({storage,readReward,writeRewards:async()=>{},fetcher:async()=>{calls++;if(mode==='offline')throw Error();return {ok:false,status:409};}});
 assert.equal(await sync.sync(),false);mode='conflict';assert.equal(await sync.sync(),false);
 assert.equal(calls,2);assert.equal(storage.getItem('defcon1-agents-v1'),original);
 assert.equal(storage.getItem('defcon1-cloud-revision'),null);
});
test('sync deduplicates snapshots and restore preserves previous local state',async()=>{
 const storage=fixture();let writes=0,received,backup;
 const sync=createCloudSave({storage,readReward,writeRewards:async r=>{backup=r;},fetcher:async(url,opts)=>{
  if(opts.method==='PUT'){writes++;received=JSON.parse(opts.body).snapshot;return {ok:true,json:async()=>({revision:1})};}
  return {ok:true,json:async()=>({revision:1,snapshot:received})};
 }});
 assert.equal(await sync.sync(),true);assert.equal(await sync.sync(),true);assert.equal(writes,1);
 await sync.restore(sync.token());assert.equal(backup['pilot-1'].wallet.cores,8);
 assert.ok(storage.getItem('defcon1-recovery-local-backup'));
});
