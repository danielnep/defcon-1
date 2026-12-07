// Cosmetic-only pseudo-3D: no physics, loot or gameplay RNG dependency.
const TAU=Math.PI*2, CAP=64, SEEN_CAP=384;
const PALETTE=['#8a849d','#9d8c84','#a8a8bf','#7e91a2'];
export function rockFragmentScale(z){return 192/(192+Math.max(-42,Math.min(65,z)));}
function rng(seed){let h=2166136261;for(const ch of String(seed)){h=Math.imul(h^ch.charCodeAt(0),16777619);}return ()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296;};}
export class RockFragments{
 constructor(){this.reset();}
 reset(){this.items=[];this.seen=new Set();}
 accept(event){
  if(event.type!=='rock:break'||this.seen.has(event.rockId))return false;
  this.seen.add(event.rockId);
  if(this.seen.size>SEEN_CAP)this.seen.delete(this.seen.values().next().value);
  const random=rng(event.rockId), rotation=TAU*random(), count=event.r>=34?12:8;
  // Individual jitter within each sector gives varied breaks without empty quadrants.
  for(let i=0;i<count;i++){
   const angle=rotation+(i+(random()-.5)*.76)*TAU/count, speed=64+random()*142;
   const life=.27+random()*.19,large=i%3===0,r=Math.max(1.1,event.r*(large?.13+random()*.05:.047+random()*.052));
   const front=i%2===0, layer=front?'near':'far', z=front?-4:4,vz=(front?-1:1)*(27+random()*79);
   this.items.push({x:event.x+Math.cos(angle)*event.r*.36,y:event.y+Math.sin(angle)*event.r*.36,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r,angle,life,total:life,z,vz,layer,spin:(random()-.5)*11,shape:.68+random()*.29,color:PALETTE[Math.floor(random()*PALETTE.length)],kind:'asteroid-fragment'});
  }
  if(this.items.length>CAP)this.items.splice(0,this.items.length-CAP);
  return true;
 }
 step(dt){
  let write=0;
  for(const f of this.items){f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.angle+=f.spin*dt;f.life-=dt;if(f.life>0)this.items[write++]=f;}
  this.items.length=write;
 }
}
