export const DEPOSIT_IDS=Object.freeze(['orbital-01','orbital-02','orbital-03','orbital-04','orbital-05']);
export const FLIGHT_CONFIGS=Object.freeze(['original','interceptor','bastiao']);
const empty=()=>({blackBox:false,selectionPending:false,config:'original',deposits:[]});
const rejected=(state,reason)=>({state,changed:false,reason});
const depositSet=new Set(DEPOSIT_IDS);
// The ledger is not a checkpoint. A run can only propose a reward; eligibility
// and atomic deduplication are decided by the profile ledger.
export function applyReward(current,action){
 const s=current??empty(),a=action??{};
 if(a.type==='claim-vespeiro'){
  if(a.mode!=='campaign'||a.target!=='vespeiro'||a.destroyed!==true||a.playerAlive!==true||!Number.isFinite(a.effectiveDamage)||a.effectiveDamage<=0)return rejected(s,'ineligible');
  if(s.blackBox)return rejected(s,'already-claimed');
  return {state:{...s,blackBox:true,selectionPending:true},changed:true,reason:'black-box'};
 }
 if(a.type==='deposit'){
  if(a.mode!=='flight'||!depositSet.has(a.id))return rejected(s,'ineligible');
  if(s.deposits.includes(a.id))return rejected(s,'already-claimed');
  return {state:{...s,deposits:[...s.deposits,a.id]},changed:true,reason:'deposit'};
 }
 if(a.type==='equip'){
  if(!FLIGHT_CONFIGS.includes(a.id)||(a.id!=='original'&&!s.blackBox))return rejected(s,'locked');
  if(a.id===s.config&&!s.selectionPending)return rejected(s,'unchanged');
  return {state:{...s,config:a.id,selectionPending:false},changed:true,reason:'equipped'};
 }
 return rejected(s,'unchanged');
}
export const depositCredits=state=>state?.deposits?.length??0;
const STORE='profiles';
export function openRewardLedger(storage=globalThis.indexedDB,name='defcon1-rewards-v1'){
 return new Promise((resolve,reject)=>{
  if(!storage){reject(new Error('Armazenamento de recompensas indisponível'));return;}
  const req=storage.open(name,1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE);};
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>reject(new Error('Outra aba bloqueou o armazenamento de recompensas'));
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db);};
 });
}
export async function transactReward(db,profileId,action){
 if(typeof profileId!=='string'||!profileId.trim())throw new TypeError('Perfil inválido');
 // IndexedDB serializes readwrite transactions over the same store, including
 // transactions opened by a second tab. Report success only on durable commit.
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),read=store.get(profileId);
  let result;
  read.onsuccess=()=>{result=applyReward(read.result,action);if(result.changed)store.put(result.state,profileId);};
  tx.onabort=()=>reject(tx.error??new Error('Recompensa não foi gravada'));
  tx.onerror=()=>reject(tx.error??new Error('Falha ao gravar recompensa'));
  tx.oncomplete=()=>resolve(result);
 });
}
export async function readRewards(db,profileId){
 if(typeof profileId!=='string'||!profileId.trim())throw new TypeError('Perfil inválido');
 return new Promise((resolve,reject)=>{
  const req=db.transaction(STORE,'readonly').objectStore(STORE).get(profileId);
  req.onsuccess=()=>resolve(req.result??empty());
  req.onerror=()=>reject(req.error);
 });
}
