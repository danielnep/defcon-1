import test from 'node:test';
import assert from 'node:assert/strict';
import {collectSave,unpackSave,createCloudSave,recoverInterruptedRestore,RESTORE_JOURNAL,createSaveSession} from '../dist/cloud-save.mjs';
import {Memoria} from '../dist/agents/memoria/index.mjs';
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
 assert.equal(calls,3);assert.equal(storage.getItem('defcon1-agents-v1'),original);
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

test('a lost acknowledgement reconciles only an identical remote snapshot',async()=>{
 const storage=fixture();let remote,revision=0,lose=true;
 const sync=createCloudSave({storage,readReward,writeRewards:async()=>{},fetcher:async(url,opts)=>{
  if(opts.method==='GET')return {ok:true,json:async()=>({revision,snapshot:remote})};
  const input=JSON.parse(opts.body);
  if(input.revision!==revision)return {ok:false,status:409};
  remote=input.snapshot;revision++;
  if(lose){lose=false;throw Error('response lost after commit');}
  return {ok:true,json:async()=>({revision})};
 }});
 assert.equal(await sync.sync(),false);
 assert.equal(await sync.sync(),true);
 assert.equal(storage.getItem('defcon1-cloud-revision'),'1');
 assert.equal(revision,1,'retry must not credit or write twice');
});

test('restore rolls back local writes on quota failure without installing new rewards',async()=>{
 const storage=fixture(),before=storage.getItem('defcon1-agents-v1');
 const snapshot=await collectSave(storage,readReward);snapshot.profiles[0].name='Restored';snapshot.profiles[0].rewards.wallet.cores=999;
 let failed=false,writes=0;const set=storage.setItem;
 storage.setItem=(key,value)=>{if(key==='defcon1-edition2016'&&!failed){failed=true;throw Error('quota');}set(key,value);};
 const sync=createCloudSave({storage,readReward,writeRewards:async r=>{writes++;assert.equal(r['pilot-1'].wallet.cores,8);},fetcher:async()=>({ok:true,json:async()=>({revision:2,snapshot})})});
 await assert.rejects(sync.restore('a'.repeat(64)),/quota/);
 assert.equal(storage.getItem('defcon1-agents-v1'),before);
 assert.equal(storage.getItem('defcon1-cloud-token'),null);
 assert.equal(writes,1);
});

test('failed reward transaction restores all local keys and leaves recovery backup',async()=>{
 const storage=fixture(),before=await collectSave(storage,readReward);
 const snapshot=structuredClone(before);snapshot.profiles[0].name='Restored';snapshot.profiles[0].progress.aux.hull='other';
 let first=true;
 const sync=createCloudSave({storage,readReward,writeRewards:async()=>{if(first){first=false;throw Error('transaction aborted');}},fetcher:async()=>({ok:true,json:async()=>({revision:2,snapshot})})});
 await assert.rejects(sync.restore('b'.repeat(64)),/transaction aborted/);
 assert.deepEqual(await collectSave(storage,readReward),before);
 assert.equal(storage.getItem('defcon1-cloud-token'),null);
 assert.equal(storage.getItem('defcon1-cloud-revision'),null);
 assert.ok(storage.getItem('defcon1-recovery-local-backup'));
});

test('restoring a pilot without a ledger explicitly clears a same-id destination wallet',async()=>{
 const storage=fixture(),snapshot=await collectSave(storage,readReward);snapshot.profiles[0].rewards=null;
 let applied;
 const sync=createCloudSave({storage,readReward,writeRewards:async r=>{applied=r;},fetcher:async()=>({ok:true,json:async()=>({revision:3,snapshot})})});
 await sync.restore('c'.repeat(64));
 assert.equal(applied['pilot-1'],null);assert.equal(storage.getItem(RESTORE_JOURNAL),null);
});

test('an interrupted restore blocks another tab upload and rolls back before reopening',async()=>{
 const storage=fixture(),before=await collectSave(storage,readReward),snapshot=structuredClone(before);
 snapshot.profiles[0].name='Remote';snapshot.profiles[0].rewards.wallet.cores=999;
 let savedJournal,partial,first=true,calls=0;
 const sync=createCloudSave({storage,readReward,writeRewards:async()=>{
  if(first){first=false;savedJournal=storage.getItem(RESTORE_JOURNAL);
   partial=new Map(JSON.parse(savedJournal).originals.map(([k])=>[k,storage.getItem(k)]));throw Error('closed tab');}
 },fetcher:async()=>({ok:true,json:async()=>({revision:3,snapshot})})});
 await assert.rejects(sync.restore('d'.repeat(64)),/closed tab/);
 // Reconstruct the persisted state at the exact interruption point.
 for(const [k,v] of partial)v===null?storage.removeItem(k):storage.setItem(k,v);
 storage.setItem(RESTORE_JOURNAL,savedJournal);
 const another=createCloudSave({storage,readReward,writeRewards:async()=>{},fetcher:async()=>{calls++;throw Error('must not upload');}});
 assert.equal(await another.sync(),false);assert.equal(calls,0);
 let recovered;
 assert.equal(await recoverInterruptedRestore({storage,writeRewards:async r=>{recovered=r;}}),true);
 assert.equal(recovered['pilot-1'].wallet.cores,8);
 assert.deepEqual(await collectSave(storage,readReward),before);
 assert.equal(storage.getItem('defcon1-cloud-token'),null);assert.equal(storage.getItem(RESTORE_JOURNAL),null);
 assert.equal(await recoverInterruptedRestore({storage,writeRewards:async()=>assert.fail('already recovered')}),false);
});

test('conflict reconciliation never accepts a different snapshot or invalid revision',async()=>{
 for(const kind of ['different','invalid']){
  const storage=fixture(),remote=await collectSave(storage,readReward);
  if(kind==='different')remote.profiles[0].inventory.cores=700;
  const sync=createCloudSave({storage,readReward,writeRewards:async()=>{},fetcher:async(_,opts)=>opts.method==='PUT'?{ok:false,status:409}:{ok:true,json:async()=>({revision:kind==='invalid'?0:2,snapshot:remote})}});
  assert.equal(await sync.sync(),false);assert.equal(storage.getItem('defcon1-cloud-revision'),null);
 }
});

test('identical snapshots reconcile despite object property ordering',async()=>{
 const storage=fixture(),snapshot=await collectSave(storage,readReward),remote={profiles:snapshot.profiles,settings:snapshot.settings};
 const sync=createCloudSave({storage,readReward,writeRewards:async()=>{},fetcher:async(_,opts)=>opts.method==='PUT'?{ok:false,status:409}:{ok:true,json:async()=>({revision:4,snapshot:remote})}});
 assert.equal(await sync.sync(),true);assert.equal(storage.getItem('defcon1-cloud-revision'),'4');
});

test('an incomplete recovery journal remains blocked and is never discarded',async()=>{
 const storage=fixture();storage.setItem(RESTORE_JOURNAL,JSON.stringify({version:1,originals:[],rewards:{}}));
 await assert.rejects(recoverInterruptedRestore({storage,writeRewards:async()=>assert.fail('invalid journal')}),/inválido/);
 assert.ok(storage.getItem(RESTORE_JOURNAL));
});

test('a successful restore invalidates old tab profile writers, rewards and upload',async()=>{
 const storage=fixture(),session=createSaveSession(storage),memory=new Memoria({storage:session});
 const snapshot=await collectSave(storage,readReward);snapshot.profiles[0].name='Recovered pilot';
 let uploads=0;
 const stale=createCloudSave({storage,readReward,writeRewards:async()=>{},fetcher:async()=>{uploads++;throw Error('stale upload');}});
 const restore=createCloudSave({storage,readReward,writeRewards:async()=>{},fetcher:async()=>({ok:true,json:async()=>({revision:2,snapshot})})});
 await restore.restore('e'.repeat(64));const preserved=storage.getItem('defcon1-agents-v1');
 memory.current.name='Old tab';memory.dirty=true;assert.equal(memory.flush(),false);
 assert.throws(()=>session.setItem('defcon1-edition2016','old'),/outra aba/);
 assert.throws(()=>session.assertCurrent(),/outra aba/,'reward gate rejects old sessions');
 assert.equal(await stale.sync(),false);assert.equal(uploads,0);
 assert.equal(storage.getItem('defcon1-agents-v1'),preserved);
 assert.equal(createSaveSession(storage).current(),true,'newly opened tab accepts restored generation');
});
