export const ESCALATION_SECONDS=4.2;
export const HOSTILE_RANKS=Object.freeze([
 ['Sonda','scout','bolt','sine','rail',6,49,83,8,2.95],
 ['Agulha','hunter','dual','flank','needle',8,71,109,11,2.75],
 ['Manta','gunner','fan','orbit','ray',10,96,85,13,2.9],
 ['Ferrão','hunter','missile','standoff','wedge',12,132,105,15,3.05],
 ['Prisma','gunner','beam','crosscut','prism',14,174,75,17,3.5],
 ['Bastião de Ruptura','tank','grenade','guard','fortress',16,223,70,20,3.25]
].map(([name,body,weapon,motion,shape,quota,hp,speed,damage,cooldown])=>Object.freeze({name,body,weapon,motion,shape,quota,hp,speed,damage,cooldown})));
export const rankForKills=k=>[0,6,14,24,36,50].reduce((rank,cut,i)=>k>=cut?i:rank,0);
export const createEscalation=()=>({rank:0,kills:0,nextAt:null,mother:false});
export function countRankKill(state,rank,time){
 if(state.mother||state.nextAt!==null||rank!==state.rank)return null;
 if(++state.kills<HOSTILE_RANKS[rank].quota)return null;
 state.nextAt=time+ESCALATION_SECONDS;
 return {mother:rank===HOSTILE_RANKS.length-1,next:HOSTILE_RANKS[rank+1]?.name??'Nêmesis',count:state.kills};
}
export function advanceRank(state,time){
 if(state.nextAt===null||time+1e-9<state.nextAt)return false;
 state.nextAt=null;state.kills=0;
 if(state.rank>=HOSTILE_RANKS.length-1)state.mother=true;else state.rank++;
 return true;
}
