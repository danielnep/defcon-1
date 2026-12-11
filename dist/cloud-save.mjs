const KEY='defcon1-cloud-token', REV='defcon1-cloud-revision', MEMORY='defcon1-agents-v1', LOCAL='defcon1-edition2016';
const PILOT_KEYS=['cores','upgrades','fleet','selectedShip','killRecords','records','achievements','checkpoint','seenLessons'];
const auxKeys=['hull','survey','mobile-brief','blackbox-pending'];
const parse=(storage,k)=>JSON.parse(storage.getItem(k)||'null');
const tokenPattern=/^[a-f0-9]{64}$/;
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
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
  if(p.rewards)rewards[p.id]=p.rewards;
  for(const key of auxKeys)if(typeof extras?.[key]==='string')aux['defcon1-'+key+'-'+p.id]=extras[key];
 }
 const {active,serial,local}=snapshot.settings;
 if(!profiles[active])throw Error('invalid active pilot');
 return {memory:{version:1,active,serial,profiles},local:{...local,...profiles[active].inventory},rewards,aux};
}
export function createCloudSave({storage,readReward,writeRewards,notify=()=>{},fetcher=globalThis.fetch,crypto=globalThis.crypto}){
 let timer=null,busy=false,last='',status='Cópia local ativa; sincronização pendente.',enabled=true;
 const say=s=>{status=s;notify(s);};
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
   const t=token(),snapshot=await collectSave(storage,readReward);if(!snapshot)return false;
   const body=JSON.stringify(snapshot);if(body===last)return true;
   const revision=Number(storage.getItem(REV)||0);
   const response=await request(t,'PUT',{revision,snapshot});
   if(response.status===409){say('Conflito de versões: use RECUPERAR para revisar o backup. Cópia local preservada.');return false;}
   if(!response.ok)throw Error('save failed');
   const result=await response.json();if(!Number.isSafeInteger(result.revision)||result.revision<=revision)throw Error('invalid revision');
   storage.setItem(REV,String(result.revision));last=body;say('Backup na VPS sincronizado.');return true;
  }catch{say('Sem conexão com o backup. Progresso local preservado.');return false;}finally{busy=false;}
 }
 const locked=fn=>globalThis.navigator?.locks?.request?globalThis.navigator.locks.request('defcon1-cloud-save',fn):fn();
 async function sync(){try{return await locked(syncInner);}catch{return false;}}
 async function restore(t){
  if(!tokenPattern.test(t||''))throw Error('Código inválido.');
  return locked(async()=>{
   if(busy)throw Error('Sincronização em andamento.');
   busy=true;enabled=false;
   try{
    const response=await request(t,'GET');if(!response.ok)throw Error('Backup não encontrado.');
    const {snapshot,revision}=await response.json();
    if(!Number.isSafeInteger(revision)||revision<1)throw Error('Backup inválido.');
    const unpacked=unpackSave(snapshot);
    const previous=await collectSave(storage,readReward);
    if(previous)storage.setItem('defcon1-recovery-local-backup',JSON.stringify(previous));
    await writeRewards(unpacked.rewards);
    storage.setItem(MEMORY,JSON.stringify(unpacked.memory));storage.setItem(LOCAL,JSON.stringify(unpacked.local));
    for(const id of Object.keys(unpacked.memory.profiles))for(const key of auxKeys)storage.removeItem('defcon1-'+key+'-'+id);
    for(const [key,value] of Object.entries(unpacked.aux))storage.setItem(key,value);
    storage.setItem(KEY,t);storage.setItem(REV,String(revision));last=JSON.stringify(snapshot);
    say('Backup recuperado. Reabra o jogo para aplicar.');return true;
   }catch(e){enabled=true;throw e;}finally{busy=false;}
  });
 }
 function schedule(){if(timer!==null||!enabled)return;timer=setTimeout(()=>{timer=null;void sync();},3000);}
 return {sync,schedule,restore,token,get status(){return status;}};
}
