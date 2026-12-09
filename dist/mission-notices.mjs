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
 // The mission layer may use this explicit ID for a future pre-event timing gate.
 hasCompleted(id){return this.completed.has(id);}
}
