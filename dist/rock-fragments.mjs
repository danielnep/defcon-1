// Pseudo-3D fragments bounce off the visible hulls without damage or gameplay RNG.
const TAU=Math.PI*2, CAP=64, SEEN_CAP=384;
const PALETTE=['#8a849d','#9d8c84','#a8a8bf','#7e91a2'];
export function rockFragmentScale(z){return 192/(192+Math.max(-42,Math.min(65,z)));}
export function rockFragmentOpacity(f){
 const hold=.25, fade=Math.min(1,Math.max(0,(f.total-f.age)/(f.total-hold)));
 return fade*fade*(3-2*fade);
}
function rng(seed){let h=2166136261;for(const ch of String(seed)){h=Math.imul(h^ch.charCodeAt(0),16777619);}return ()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296;};}
const hullClearance=(f,b)=>(b.bodyR||b.r||12)+4+f.r*1.30;
function rebound(f,b,nx,ny,r){
 const vx=b.vx||0,vy=b.vy||0;
 const inward=(f.vx-vx)*nx+(f.vy-vy)*ny;
 if(inward<0){const impulse=-inward*1.63;f.vx+=impulse*nx;f.vy+=impulse*ny;}
 f.x=b.x+nx*(r+.35);f.y=b.y+ny*(r+.35);
}
function separateFromHull(f,b){
 const x=f.x-b.x,y=f.y-b.y,r=hullClearance(f,b);
 if(Math.abs(x)>=r||Math.abs(y)>=r)return;
 const dist=Math.hypot(x,y);
 if(dist<r)rebound(f,b,dist>1e-6?x/dist:1,dist>1e-6?y/dist:0,r);
}
function intersectHull(f,oldX,oldY,b,dt){
 const r=hullClearance(f,b),x0=oldX-(b.x-(b.vx||0)*dt),y0=oldY-(b.y-(b.vy||0)*dt);
 const x1=f.x-b.x,y1=f.y-b.y,dx=x1-x0,dy=y1-y0;
 if(Math.min(x0,x1)>r||Math.max(x0,x1)<-r||Math.min(y0,y1)>r||Math.max(y0,y1)<-r)return;
 const a=dx*dx+dy*dy,b2=x0*dx+y0*dy,c=x0*x0+y0*y0-r*r,disc=b2*b2-a*c;
 if(c>=0&&a>1e-8&&b2<0&&disc>=0){
  const t=(-b2-Math.sqrt(disc))/a;
  if(t>=0&&t<=1){
   rebound(f,b,(x0+dx*t)/r,(y0+dy*t)/r,r);
   const spare=dt*(1-t);f.x+=f.vx*spare;f.y+=f.vy*spare;separateFromHull(f,b);return;
  }
 }
 separateFromHull(f,b);
}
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
   const life=.64+random()*.25,large=i%3===0,r=Math.max(1.1,event.r*(large?.13+random()*.05:.047+random()*.052));
   const front=i%2===0, layer=front?'near':'far', z=front?-4:4,vz=(front?-1:1)*(27+random()*79);
   this.items.push({x:event.x+Math.cos(angle)*event.r*.36,y:event.y+Math.sin(angle)*event.r*.36,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r,angle,life,total:life,age:0,z,vz,layer,spin:(random()-.5)*11,shape:.68+random()*.29,color:PALETTE[Math.floor(random()*PALETTE.length)],kind:'asteroid-fragment'});
  }
  if(Number.isFinite(event.hullX)){
   const b={x:event.hullX,y:event.hullY,r:event.hullR,vx:event.hullVx,vy:event.hullVy};
   const begin=this.items.length-count;
   for(let i=begin;i<this.items.length;i++)separateFromHull(this.items[i],b);
  }
  if(this.items.length>CAP)this.items.splice(0,this.items.length-CAP);
  return true;
 }
 step(dt,hulls=[]){
  let write=0;
  for(const f of this.items){
   f.age+=dt;f.life-=dt;if(f.life<=0)continue;
   const x=f.x,y=f.y;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.angle+=f.spin*dt;
   for(const b of hulls)intersectHull(f,x,y,b,dt);
   for(const b of hulls)separateFromHull(f,b);
   this.items[write++]=f;
  }
  this.items.length=write;
 }
}
