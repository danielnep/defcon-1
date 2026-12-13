import {chooseLivery} from './insignias.mjs';
const KEY='dextplay.defcon3d.clean-rebuild.v1';
const ids=['vanguarda','andorinha','pioneira','meridiano','apogeu','nacar','alvorada','vetor','orbital','zefero'];
const medals=Object.freeze({first:'Primeira interceptação',pilot:'Defensora da Terra',campaign:'Nêmesis vencida',duel:'Ás do Duelo',ten:'Dez interceptações'});
const known=(k)=>Object.hasOwn(medals,k);
const inputInt=(v)=>Number.isSafeInteger(v)&&v>=0&&v<=100000000?v:0;
export function makeProfile(){return {version:1,ship:'vanguarda',livery:'padrao',points:0,best:0,intercepted:0,sorties:0,medals:[]};}
export function loadProfile(storage){
 const p=makeProfile();let s;
 try{s=JSON.parse(storage.getItem(KEY)||'{}');}catch{return p;}
 if(!s||s.version!==1)return p;
 if(ids.includes(s.ship))p.ship=s.ship;
 for(const k of ['points','best','intercepted','sorties'])p[k]=inputInt(s[k]);
 if(Array.isArray(s.medals))p.medals=[...new Set(s.medals.slice(0,16).filter(known))];
 chooseLivery(p,s.livery);
 return p;
}
export function keepProfile(storage,p){try{storage.setItem(KEY,JSON.stringify(p));return true;}catch{return false;}}
export function pickShip(p,id){if(!ids.includes(id))return false;p.ship=id;return true;}
export function finishSortie(p,g){
 if(!g||g.credited||!g.outcome||g.mode==='free')return null;
 g.credited=true;const count=(g.kills?.pilot||0)+(g.kills?.defense||0);
 const points=inputInt(g.points);p.points+=points;p.best=Math.max(p.best,points);p.intercepted+=count;p.sorties++;
 const current=new Set(p.medals),added=[];
 for(const [id,reached] of [
  ['first',count>0],['pilot',g.outcome==='protected'&&g.kills?.pilot>0],
  ['campaign',g.outcome==='protected'&&g.mode==='campaign'],
  ['duel',g.outcome==='protected'&&g.mode==='duel'],['ten',p.intercepted>=10]
 ]){
   if(reached&&!current.has(id)){current.add(id);added.push(medals[id]);}
 }
 p.medals=[...current];return {points,added};
}
export const profileKey=KEY;
