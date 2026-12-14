export const FLEET=Object.freeze([
 {id:'vanguard',name:'Vanguarda',code:'XF—01',kind:'player',role:'Equilíbrio de combate',copy:'Canhões duplos rápidos. Boa mobilidade e escudo equilibrado.',color:'#80e8ff',weapon:'twin',damage:17,rate:.28,speed:215,shield:110,stats:[75,80,73]},
 {id:'lancer',name:'Lança',code:'XF—02',kind:'lancer',role:'Perfuração de longo alcance',copy:'Lança de íons pesada. Cada disparo atravessa dois alvos alinhados.',color:'#cdb3ff',weapon:'rail',damage:35,rate:.38,speed:220,shield:100,stats:[95,83,67]},
 {id:'cyclone',name:'Ciclone',code:'XF—03',kind:'cyclone',role:'Controle de formações',copy:'Três feixes em leque estreito. Cobre uma área maior à frente.',color:'#ffcb87',weapon:'fan',damage:12,rate:.3,speed:230,shield:95,stats:[78,90,63]},
 {id:'bastion',name:'Bastião',code:'XF—04',kind:'bastion',role:'Defesa de campo',copy:'Escudo de alta capacidade e dois canhões de impacto. Avança mais devagar.',color:'#81ffd8',weapon:'impact',damage:21,rate:.34,speed:205,shield:150,stats:[82,67,100]}
]);
// Candidate-only hull; never included in the production wallet or stock fleet.
export const V9_PREMIUM_SHIP=Object.freeze({id:'premium-preview',name:'Aurora',code:'XF—05',kind:'premium',role:'Interceptação de alto escudo',color:'#ffdb9a',weapon:'fan',damage:15,rate:.27,speed:228,shield:128,stats:[89,88,86]});
// Separate steering response from weapon balance and saved upgrades.
const HANDLING=Object.freeze({
 vanguard:Object.freeze({turn:1,grip:1,style:'Curva e freio equilibrados'}),
 lancer:Object.freeze({turn:.92,grip:.79,style:'Freio lateral mais leve · mantenha o deslizamento enquanto alinha o tiro'}),
 cyclone:Object.freeze({turn:1.16,grip:1.15,style:'Gira mais rápido · freio lateral mais forte'}),
 bastion:Object.freeze({turn:.82,grip:1.35,style:'Gira mais devagar · freio lateral mais forte da frota'})
});
export const hullHandling=id=>HANDLING[id]??HANDLING.vanguard;
export const emptyUpgrades=()=>({hull:0,cannon:0,pulse:0,magnet:0});
export const shipSpec=id=>FLEET.find(s=>s.id===id)||FLEET[0];
export function normalizeFleet(inventory){
 const legacy={...emptyUpgrades(),...inventory.upgrades};
 const fleet=inventory.fleet&&typeof inventory.fleet==='object'&&!Array.isArray(inventory.fleet)?inventory.fleet:{};
 const result={};for(const s of FLEET){const u=fleet[s.id]|| (s.id==='vanguard'?legacy:{});result[s.id]=emptyUpgrades();for(const k of Object.keys(result[s.id]))result[s.id][k]=Math.max(0,Math.min(3,Number(u[k])||0))|0;}
 inventory.fleet=result;inventory.selectedShip=shipSpec(inventory.selectedShip).id;inventory.upgrades={...result[inventory.selectedShip]};
 const records=inventory.killRecords;inventory.killRecords={total:Math.max(0,Number(records?.total)||0),1:Math.max(0,Number(records?.[1])||0),2:Math.max(0,Number(records?.[2])||0),3:Math.max(0,Number(records?.[3])||0)};
 return inventory;
}
export function shotPattern(ship,level,overload=false){
 if(ship.weapon==='rail')return Array.from({length:overload?3:level},(_,i)=>({offset:(i-((overload?3:level)-1)/2)*10,angle:0,pierces:1}));
 if(ship.weapon==='fan')return Array.from({length:overload?5:level+2},(_,i)=>({offset:0,angle:(i-((overload?5:level+2)-1)/2)*.055,pierces:0}));
 const offsets=overload?(level>=3?[-16,-8,0,8,16]:[-12,0,12]):level>=3?[-14,-5,5,14]:level>=2?[-11,0,11]:[-7,7];
 return offsets.map(offset=>({offset,angle:0,pierces:0}));
}
