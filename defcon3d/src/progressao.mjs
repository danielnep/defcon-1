import raw from '../arte/waves.json' with {type:'json'};
export const threats=Object.freeze(raw.map(x=>Object.freeze({...x})));
export const mother=Object.freeze({id:'nemesis',nome:'Nêmesis',vida:27,ritmo:3.0,deriva:1.2,periodo:3.6,comportamento:'Nave-mãe',armamento:'Pulsos alternados',cor:'ffd2a4'});
export const createProgress=(mode='proof')=>({mode,rank:0,kills:0,total:0,complete:false,capitalPending:false});
export function creditThreat(p){
 if(p.complete)return null;
 p.total++;
 if(p.mode==='proof'){p.complete=true;return {kind:'victory'};}
 if(p.capitalPending){p.complete=true;return {kind:'victory'};}
 p.kills++;
 const current=threats[p.rank];
 if(p.kills<(p.mode==='duel'?1:current.abates))return null;
 p.kills=0;
 if(p.rank+1<threats.length){p.rank++;return {kind:'wave',threat:threats[p.rank]};}
 if(p.mode==='infinite'){p.rank=0;return {kind:'cycle',threat:threats[0]};}
 if(p.mode==='duel'){p.complete=true;return {kind:'victory'};}
 p.capitalPending=true;return {kind:'mother',threat:mother};
}
export const profileFor=(p)=>p.capitalPending?mother:threats[p.rank];
