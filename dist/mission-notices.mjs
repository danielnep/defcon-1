// One channel for mission instructions, using active flight time, not wall-clock time.
// Mission simulation remains the source of truth; no gameplay is triggered by the DOM.
export class MissionNotices {
 constructor(){this.reset();}
 reset(){this.active=null;this.pending=[];this.completed=new Set();}
 enqueue({source='COMANDO ORBITAL',title='',copy='',tone='intel',id=null}={}){
  if(!title)return false;
  const key=id||[source,title,copy].join('|');
  if(this.active?.key===key||this.pending.some(n=>n.key===key))return false;
  const words=(title+' '+copy).trim().split(/\s+/).length;
  this.pending.push({key,source,title,copy,tone,duration:Math.max(3.2,Math.min(10,1.2+words*.32))});
  return true;
 }
 tick(dt,playing=true){
  if(!playing)return {notice:null,started:false};
  if(this.active){
   this.active.remaining-=Math.max(0,Number.isFinite(dt)?dt:0);
   if(this.active.remaining<=1e-8){this.completed.add(this.active.key);this.active=null;}
  }
  let started=false;
  if(!this.active&&this.pending.length){
   const next=this.pending.shift();
   this.completed.delete(next.key);
   this.active={...next,remaining:next.duration};started=true;
  }
  return {notice:this.active,started};
 }
 // Stable event IDs must be unique within a run. Repeated polling never creates duplicate messages.
 before(id,notice){
  if(this.hasCompleted(id))return true;
  this.enqueue({...notice,id});return false;
 }
 // Completion is measured from actual presentation, not a separate countdown.
 hasCompleted(id){return this.completed.has(id);}
}

// Only campaign events opt in. Headless/legacy consumers without the presentation port
// retain their original timing. The caller remains responsible for mission conditions.
export function beforeMissionEvent(game,id,notice){
 return !game.extendedCampaign||!game.missionNoticeReady||game.missionNoticeReady(id,notice);
}
export const openingNotice=Object.freeze({source:'ALERTA VERMELHO',title:'Base Orbital da Terra',copy:'O primeiro intruso atacou. Origem desconhecida. Decole da base e intercepte os próximos.',tone:'alert'});
export const courierNotice=Object.freeze({source:'CENTRAL DE INTELIGÊNCIA',title:'Mensageiro prestes a partir',copy:'Prepare a interceptação. Siga o sinal âmbar no radar.',tone:'intel'});
