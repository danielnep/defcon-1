const KEY='defcon1-cloud-token', REV='defcon1-cloud-revision', MEMORY='defcon1-agents-v1', LOCAL='defcon1-edition2016';
const PILOT_KEYS=['cores','upgrades','fleet','selectedShip','killRecords','records','achievements','checkpoint','seenLessons'];
const auxKeys=['hull','survey','mobile-brief','blackbox-pending'];
const parse=(storage,k)=>JSON.parse(storage.getItem(k)||'null');
const tokenPattern=/^[a-f0-9]{64}$/;
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const canonical=x=>JSON.stringify(x,(_,v)=>object(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
export const RESTORE_JOURNAL='defcon1-restore-journal-v1';
export const RESTORE_GENERATION='defcon1-restore-generation';
export const withSaveLock=fn=>globalThis.navigator?.locks?.request?globalThis.navigator.locks.request('defcon1-cloud-save',fn):fn();
const locked=withSaveLock;
export function createSaveSession(storage){
 let generation;try{generation=storage.getItem(RESTORE_GENERATION);}catch{}
 const current=()=>{try{return generation===storage.getItem(RESTORE_GENERATION)&&!storage.getItem(RESTORE_JOURNAL);}catch{return generation===undefined;}};
 const assertCurrent=()=>{if(!current())throw Error('Backup recuperado em outra aba. Reabra o jogo para continuar.');};
 return {current,assertCurrent,getItem:key=>storage.getItem(key),setItem(key,value){assertCurrent();storage.setItem(key,value);},removeItem(key){assertCurrent();storage.removeItem(key);}};
}
const setStored=(storage,key,value)=>value===null?storage.removeItem(key):storage.setItem(key,value);
async function rollbackRestore(storage,writeRewards){
 const raw=storage.getItem(RESTORE_JOURNAL);if(!raw)return false;
 const journal=JSON.parse(raw);
 const keys=Array.isArray(journal?.originals)?journal.originals.map(entry=>entry?.[0]):[];
 if(journal?.version!==1||!Array.isArray(journal.originals)||!object(journal.rewards)||
  new Set(keys).size!==keys.length||![MEMORY,LOCAL,KEY,REV].every(key=>keys.includes(key))||
  Object.entries(journal.rewards).some(([id,state])=>!/^pilot-\d{1,6}$/.test(id)||state!==null&&!object(state))||
  journal.originals.some(entry=>!Array.isArray(entry)||entry.length!==2||
   ![MEMORY,LOCAL,KEY,REV,RESTORE_GENERATION].includes(entry[0])&&!/^defcon1-(hull|survey|mobile-brief|blackbox-pending)-pilot-\d{1,6}$/.test(entry[0])||
   entry[1]!==null&&typeof entry[1]!=='string'))throw Error('Registro de recuperação inválido.');
 let failure=null;
 try{await writeRewards(journal.rewards);}catch(error){failure=error;}
 for(const [key,value] of journal.originals)try{setStored(storage,key,value);}catch(error){failure??=error;}
 if(failure)throw failure;
 storage.removeItem(RESTORE_JOURNAL);
 return true;
}
// Must complete before the app constructs its in-memory profiles. A tab closing
// between localStorage and IndexedDB commits is repaired on the next opening.
export const recoverInterruptedRestore=({storage,writeRewards})=>locked(()=>rollbackRestore(storage,writeRewards));
export async function collectSave(storage,readReward){
 const mem=parse(storage,MEMORY),local=parse(storage,LOCAL);
 if(!object(mem?.profiles)||!object(local)||!mem.profiles[mem.active])return null;
 const settings={...local};for(const k of PILOT_KEYS)delete settings[k];
 const profiles=[];
 for(const p of Object.values(mem.profiles)){
  const {id,name,history,inventory={},...progress}=p;
  const {checkpoint=null,...items}=inventory;
  const aux={};for(const k of auxKeys){const v=storage.getItem('defcon1-'+k+'-'+id);if(v!==null)aux[k]=v;}
  profiles.push({id,name,history:history||[],inventory:items,checkpoint,progress:{...progress,aux},rewards:await readReward(id)});
 }
 return {settings:{active:mem.active,serial:mem.serial,local:settings},profiles};
}
export function unpackSave(snapshot){
 if(!snapshot?.profiles?.length||snapshot.profiles.length>8||!object(snapshot.settings?.local))throw Error('invalid save');
 const profiles={},rewards={},aux={};
 for(const p of snapshot.profiles){
  if(!/^pilot-\d{1,6}$/.test(p.id)||profiles[p.id]||!object(p.progress)||!object(p.inventory)||!Array.isArray(p.history))throw Error('invalid pilot');
  const {aux:extras,...progress}=p.progress;
  profiles[p.id]={...progress,id:p.id,name:p.name,history:p.history,inventory:{...p.inventory,checkpoint:p.checkpoint}};
  // A pilot without a remote ledger must not inherit another installation's
  // ledger merely because both installations use the same local pilot id.
  rewards[p.id]=p.rewards??null;
  for(const key of auxKeys)if(typeof extras?.[key]==='string')aux['defcon1-'+key+'-'+p.id]=extras[key];
 }
 const {active,serial,local}=snapshot.settings;
 if(!profiles[active])throw Error('invalid active pilot');
 return {memory:{version:1,active,serial,profiles},local:{...local,...profiles[active].inventory},rewards,aux};
}
export function createCloudSave({storage,readReward,writeRewards,notify=()=>{},fetcher=globalThis.fetch,crypto=globalThis.crypto}){
 const session=createSaveSession(storage);
 let timer=null,busy=false,last='',status='Cópia local ativa; sincronização pendente.',enabled=true;
 const say=s=>{status=s;try{notify(s);}catch{ /* UI failure must not change a committed save. */ }};
 function token(){
  let t=storage.getItem(KEY);
  if(!tokenPattern.test(t||'')){t=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');storage.setItem(KEY,t);storage.removeItem(REV);}
  return t;
 }
 async function request(t,method,body){
  return fetcher('/api/save',{method,headers:{Authorization:'Bearer '+t,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',signal:AbortSignal.timeout(8000)});
 }
 async function syncInner(){
  if(busy||!enabled)return false;busy=true;
  try{
   if(!session.current()){say('Backup recuperado em outra aba. Reabra o jogo para continuar.');return false;}
   if(storage.getItem(RESTORE_JOURNAL)){say('Recuperação interrompida. Reabra o jogo para recuperar a cópia local.');return false;}
   const t=token(),snapshot=await collectSave(storage,readReward);if(!snapshot)return false;
   const body=JSON.stringify(snapshot);if(body===last)return true;
   const revision=Number(storage.getItem(REV)||0);
   const response=await request(t,'PUT',{revision,snapshot});
   if(response.status===409){
    // A PUT may have committed even if its acknowledgement never arrived.
    // Only adopt the server revision when its complete snapshot is identical.
    try{
     const remote=await request(t,'GET');
     if(remote.ok){const saved=await remote.json();
      if(Number.isSafeInteger(saved.revision)&&saved.revision>revision&&canonical(saved.snapshot)===canonical(snapshot)){
       storage.setItem(REV,String(saved.revision));last=body;say('Backup na VPS sincronizado.');return true;
      }
     }
    }catch{ /* Preserve both versions if reconciliation is unavailable. */ }
    say('Conflito de versões: use RECUPERAR para revisar o backup. Cópia local preservada.');return false;
   }
   if(!response.ok)throw Error('save failed');
   const result=await response.json();if(!Number.isSafeInteger(result.revision)||result.revision<=revision)throw Error('invalid revision');
   storage.setItem(REV,String(result.revision));last=body;say('Backup na VPS sincronizado.');return true;
  }catch{say('Sem conexão com o backup. Progresso local preservado.');return false;}finally{busy=false;}
 }
 async function sync(){try{return await locked(syncInner);}catch{return false;}}
 async function restore(t){
  if(!tokenPattern.test(t||''))throw Error('Código inválido.');
  return locked(async()=>{
   if(busy)throw Error('Sincronização em andamento.');
   busy=true;enabled=false;
   try{
    session.assertCurrent();
    if(storage.getItem(RESTORE_JOURNAL))throw Object.assign(Error('Reabra o jogo para concluir a recuperação anterior.'),{rollbackFailed:true});
    const response=await request(t,'GET');if(!response.ok)throw Error('Backup não encontrado.');
    const {snapshot,revision}=await response.json();
    if(!Number.isSafeInteger(revision)||revision<1)throw Error('Backup inválido.');
    const unpacked=unpackSave(snapshot);
    const previous=await collectSave(storage,readReward);
    if(previous)storage.setItem('defcon1-recovery-local-backup',JSON.stringify(previous));
    const changes=new Map([[MEMORY,JSON.stringify(unpacked.memory)],[LOCAL,JSON.stringify(unpacked.local)],[KEY,t],[REV,String(revision)]]);
    changes.set(RESTORE_GENERATION,crypto.randomUUID());
    for(const id of Object.keys(unpacked.memory.profiles))for(const key of auxKeys)changes.set('defcon1-'+key+'-'+id,null);
    for(const [key,value] of Object.entries(unpacked.aux))changes.set(key,value);
    const originals=new Map([...changes.keys()].map(key=>[key,storage.getItem(key)]));
    const oldRewards={};for(const id of Object.keys(unpacked.rewards))oldRewards[id]=await readReward(id);
    storage.setItem(RESTORE_JOURNAL,JSON.stringify({version:1,originals:[...originals],rewards:oldRewards}));
    try{
     // Quota failures must occur before the atomic IndexedDB transaction.
     for(const [key,value] of changes)setStored(storage,key,value);
     await writeRewards(unpacked.rewards);
     storage.removeItem(RESTORE_JOURNAL);
    }catch(error){
     try{await rollbackRestore(storage,writeRewards);}catch{
      enabled=false;throw Object.assign(Error('Recuperação interrompida: cópia anterior preservada. Reabra o jogo para tentar novamente.'),{rollbackFailed:true,cause:error});
     }
     throw error;
    }
    last=JSON.stringify(snapshot);
    say('Backup recuperado. Reabra o jogo para aplicar.');return true;
   }catch(e){enabled=!e.rollbackFailed;throw e;}finally{busy=false;}
  });
 }
 function schedule(){if(timer!==null||!enabled)return;timer=setTimeout(()=>{timer=null;void sync();},3000);}
 return {sync,schedule,restore,token,get status(){return status;}};
}
