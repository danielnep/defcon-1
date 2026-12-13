import {HOSTILE_RANKS} from './reform-escalation.mjs';
import {wingAllocation} from './orbital-defense.mjs';
import {COMMAND_WAVES} from './intercept-mission.mjs';
import {SUPER_REWARDS} from './super-reward.mjs';
// All labels derive from authoritative simulation state; none counts fake spawns.
export function battleReadout(g){
 const m=g?.interceptMission,c=m?.command,stage=g?.stage;
 if(!g||g.mode!=='campaign')return null;
 const living=g.orbitalDock?.wings.filter(w=>!w.dead&&w.hp>0)||[];
 const split=wingAllocation(living.length,g.orbitalDock?.wingAttack??50,g.orbitalDock?.wingRecall);
 const hostiles=g.enemies.filter(e=>!e.dead&&e.hp>0).length;
 const reward=g.superReward&&SUPER_REWARDS[g.superReward.id]||null;
 let phase='PREPARAÇÃO',wave='0 / 1';
 if(g.escalation){
  const e=g.escalation,rank=HOSTILE_RANKS[e.rank];
  phase=e.mother?'NAVE-MÃE':rank.name.toUpperCase();
  wave=e.mother?'NÊMESIS':`${e.kills} / ${rank.quota}`;
 }else if(g.contactMission){phase='RESGATE';wave=`${g.contactMission.sent} / ${g.contactMission.sorties.length}`;}
 else if(stage===1){
  if(!c||c.phase==='report'){phase='PERSEGUIÇÃO';wave='MENSAGEIRO';}
  else if(c.phase==='capital'||c.phase==='capitalPending'){phase='ASSALTO FINAL';wave=`${c.waves} / ${COMMAND_WAVES.length}`;}
  else {phase='ONDAS HOSTIS';wave=`${c.waves} / ${COMMAND_WAVES.length}`;}
 }else if(stage===2){phase='CORREDOR HOSTIL';wave=`${g.siegeMission?.crossed||0} / ${g.siegeMission?.gates.length||3}`;}
 else if(stage===3){phase='RUPTURA';wave='MATRIZ';}
 else if(stage===4){phase='NAVE-MÃE';wave=g.coreMission?.phase==='escape'?'RETIRADA':'NÊMESIS';}
 const target=g.escalation?(g.escalation.mother?g.boss:null):(stage===1?m?.destination:stage===3?g.hostileCarrier:stage===4?g.boss:null);
 const capital=target&&!target.dead&&target.hp>0?Math.max(0,Math.round(target.hp/target.maxHp*100)):null;
 return {phase,wave,hostiles,guard:split.guard,strike:split.strike,
  kills:g.kills,capital,reward:reward?{name:reward.name,detail:reward.detail,
   remaining:Math.max(0,Math.ceil(g.superReward.remaining)),seconds:reward.seconds,accent:reward.accent}:null};
}
