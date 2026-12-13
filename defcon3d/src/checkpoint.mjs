const KEY='dextplay.defcon3d.campaign-checkpoint.v1';
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
export function readCampaign(storage){
 try{
  const p=JSON.parse(storage.getItem(KEY)||'null');
  if(!p||p.v!==1||!int(p.rank,0,5)||typeof p.capital!=='boolean'||(p.capital&&p.rank!==5)||!int(p.hull,1,100)||!int(p.protections,1,3)||!int(p.pilot,0,23)||!int(p.defense,0,23)||p.pilot+p.defense>23)return null;
  return {rank:p.rank,capital:p.capital,hull:p.hull,protections:p.protections,pilot:p.pilot,defense:p.defense};
 }catch{return null;}
}
export function saveCampaign(storage,g){
 if(g.mode!=='campaign'||g.outcome||!g.events.some(e=>e==='wave'||e==='mother'))return false;
 const p={v:1,rank:g.progress.rank,capital:g.progress.capitalPending,hull:g.hull,protections:g.protections,pilot:g.kills.pilot,defense:g.kills.defense};
 try{storage.setItem(KEY,JSON.stringify(p));return true;}catch{return false;}
}
export function clearCampaign(storage){try{storage.removeItem(KEY);}catch{}}
export function applyCheckpoint(g,p){
 if(g.mode!=='campaign'||!p)return false;
 g.progress.rank=p.rank;g.progress.capitalPending=p.capital;g.hull=p.hull;g.protections=p.protections;
 g.kills.pilot=p.pilot;g.kills.defense=p.defense;g.progress.total=p.pilot+p.defense;g.points=100*g.progress.total;
 return true;
}
export const checkpointKey=KEY;
