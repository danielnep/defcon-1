import {ARSENAL} from './hangar-arsenal.mjs';
export const DEPOSIT_IDS=Object.freeze(['orbital-01','orbital-02','orbital-03','orbital-04','orbital-05']);
export const FLIGHT_CONFIGS=Object.freeze(['original','interceptor','bastiao']);
const empty=()=>({blackBox:false,selectionPending:false,config:'original',deposits:[],arsenal:'none',weapons:[]});
const rejected=(state,reason)=>({state,changed:false,reason});
const depositSet=new Set(DEPOSIT_IDS);
const HULLS=Object.freeze(['vanguard','lancer','cyclone','bastion']);
export const UPGRADE_PRICES=Object.freeze({hull:Object.freeze([25,50,85]),cannon:Object.freeze([30,60,100]),pulse:Object.freeze([25,50,90]),magnet:Object.freeze([15,35,60])});
const qty=(v,limit=1000000)=>Number.isFinite(v)?Math.min(limit,Math.max(0,Math.floor(v))):0;
const walletFrom=(legacy,depositCount)=>({
 cores:qty(qty(legacy?.cores)+depositCount),
 fleet:Object.fromEntries(HULLS.map(h=>[h,Object.fromEntries(Object.keys(UPGRADE_PRICES).map(k=>[k,qty(legacy?.fleet?.[h]?.[k],3)]))])),
 runs:{},
});
const withWallet=(s,w,reason)=>({state:{...s,wallet:w},changed:true,reason});
// The ledger is not a checkpoint. A run can only propose a reward; eligibility
// and atomic deduplication are decided by the profile ledger.
export function applyReward(current,action){
 const s=current??empty(),a=action??{},w=s.wallet;
 if(a.type==='wallet:init')return w?rejected(s,'ready'):withWallet(s,walletFrom(a.legacy,s.deposits.length),'initialized');
 if(a.type==='wallet:credit'){
  if(!w||typeof a.runId!=='string'||!/^[-\w:]{1,144}$/.test(a.runId))return rejected(s,'ineligible');
  const incoming=qty(a.earned),baseline=qty(a.baseline);
  const previous=Object.hasOwn(w.runs,a.runId)?w.runs[a.runId]:baseline;
  if(incoming<=previous)return rejected(s,'already-credited');
  return withWallet(s,{...w,cores:qty(w.cores+incoming-previous),runs:{...w.runs,[a.runId]:incoming}},'credited');
 }
 if(a.type==='wallet:upgrade'){
  if(!w||!HULLS.includes(a.ship)||!Object.hasOwn(UPGRADE_PRICES,a.key))return rejected(s,'ineligible');
  const installed=w.fleet[a.ship],level=installed[a.key],price=UPGRADE_PRICES[a.key][level];
  if(level!==a.expectedLevel)return rejected(s,'stale');
  if(!price)return rejected(s,'max-level');
  if(w.cores<price)return rejected(s,'insufficient');
  return withWallet(s,{...w,cores:w.cores-price,fleet:{...w.fleet,[a.ship]:{...installed,[a.key]:level+1}}},'purchased');
 }
 if(a.type==='wallet:weapon'){
  if(!w||!Object.hasOwn(ARSENAL,a.id))return rejected(s,'ineligible');
  const owned=s.weapons??[];
  if(owned.includes(a.id))return rejected(s,'already-purchased');
  if(w.cores<ARSENAL[a.id].price)return rejected(s,'insufficient');
  return {state:{...s,weapons:[...owned,a.id],arsenal:a.id,wallet:{...w,cores:w.cores-ARSENAL[a.id].price}},changed:true,reason:'purchased'};
 }
 if(a.type==='equip-weapon'){
  if(a.id!=='none'&&!(s.weapons??[]).includes(a.id))return rejected(s,'locked');
  if((s.arsenal??'none')===a.id)return rejected(s,'unchanged');
  return {state:{...s,arsenal:a.id},changed:true,reason:'equipped'};
 }
 if(a.type==='claim-vespeiro'){
  if(a.mode!=='campaign'||a.target!=='vespeiro'||a.destroyed!==true||a.playerAlive!==true||!Number.isFinite(a.effectiveDamage)||a.effectiveDamage<=0)return rejected(s,'ineligible');
  if(s.blackBox)return rejected(s,'already-claimed');
  return {state:{...s,blackBox:true,selectionPending:true},changed:true,reason:'black-box'};
 }
 if(a.type==='deposit'){
  if(a.mode!=='flight'||!depositSet.has(a.id))return rejected(s,'ineligible');
  if(s.deposits.includes(a.id))return rejected(s,'already-claimed');
  return {state:{...s,deposits:[...s.deposits,a.id],...(w?{wallet:{...w,cores:qty(w.cores+1)}}:{})},changed:true,reason:'deposit'};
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

// Restore every destination pilot in one transaction, including explicit empty
// ledgers; never retain a wallet from a different installation with the same id.
export function replaceRewards(db,rewards){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readwrite');
  for(const [id,state] of Object.entries(rewards)){
   if(state===null)tx.objectStore(STORE).delete(id);else tx.objectStore(STORE).put(state,id);
  }
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error??Error('Recompensas não recuperadas'));tx.onerror=()=>{};
 });
}
