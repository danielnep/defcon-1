// Presentation only: no game RNG, collision, loot or gameplay state changes.
export class RockFragments{
 constructor(){this.reset();}
 reset(){this.items=[];this.seen=new Set();}
 accept(event){
  if(event.type!=='rock:break'||this.seen.has(event.rockId))return false;
  this.seen.add(event.rockId);
  const count=8;
  for(let i=0;i<count;i++){
   const angle=Math.atan2(event.ny,event.nx)+i*Math.PI*2/count;
   const speed=48+17*(i%4),life=.36+.035*(i%4);
   this.items.push({x:event.x+Math.cos(angle)*event.r*.36,y:event.y+Math.sin(angle)*event.r*.36,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r:Math.max(2,event.r*(.13+.025*(i%3))),angle,life,total:life,color:'#b1a9bc',kind:'debris'});
  }
  if(this.items.length>64)this.items.splice(0,this.items.length-64);
  return true;
 }
 step(dt){
  for(const f of this.items){f.x+=f.vx*dt;f.y+=f.vy*dt;f.life-=dt;}
  this.items=this.items.filter(f=>f.life>0);
 }
}
