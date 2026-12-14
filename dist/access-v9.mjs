import {FLEET, emptyUpgrades} from './fleet.mjs';
export const PREMIUM_HULL='premium-preview';
export const DEMO_SECONDS=90;
export const TEST_LEDGER='defcon-v9-teste-progression-v1';
const prefix='acesso-v9:';
const pilotKey=p=>/^pilot-\d{1,6}$/.test(p)?prefix+p:null;
const free=()=>({tier:'free',hull:null,module:false});
export function readAccess(storage,pilot){
 const key=pilotKey(pilot); if(!key)return free();
 try{
  const v=JSON.parse(storage?.getItem(key));
  return {tier:v?.tier==='premium'?'premium':'free',hull:v?.hull===PREMIUM_HULL?PREMIUM_HULL:null,module:v?.module===true};
 }catch{return free();}
}
export function updateAccess(storage,pilot,patch){
 const key=pilotKey(pilot);if(!key||!storage)return false;
 const next={...readAccess(storage,pilot),...patch};
 if(!['free','premium'].includes(next.tier)||![null,PREMIUM_HULL].includes(next.hull)||typeof next.module!=='boolean')return false;
 try{const raw=JSON.stringify(next);storage.setItem(key,raw);return storage.getItem(key)===raw;}catch{return false;}
}
export function flightLoadout(access,id,fleet){
 const full=access?.tier==='premium';
 const ship=full&&id===PREMIUM_HULL?id:FLEET.some(s=>s.id===id)?id:FLEET[0].id;
 return {ship,upgrades:{...emptyUpgrades(),...(fleet?.[ship]??{})},v9PremiumHull:ship===PREMIUM_HULL,v9Module:full&&access.module===true};
}
export const demoEnded=(tier,seconds)=>tier==='free'&&seconds>=DEMO_SECONDS;
export function scopedRecordStorage(storage,tier){
 if(!storage||tier!=='premium')return storage;
 return {getItem:k=>storage.getItem(prefix+'premium:'+k),setItem:(k,v)=>storage.setItem(prefix+'premium:'+k,v),removeItem:k=>storage.removeItem(prefix+'premium:'+k)};
}
