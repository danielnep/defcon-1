export const wrapViewAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(a,lo,hi)=>Math.max(lo,Math.min(hi,a));
export function spin(x,y,r){const c=Math.cos(r),s=Math.sin(r);return {x:x*c-y*s,y:x*s+y*c};}
const ease=(a,b,t,rate)=>a+(b-a)*(1-Math.exp(-Math.min(.055,Math.max(0,t))*rate));
export function followFlightView(prev,p,dt,{brake=false,reduced=false}={}){
 const target=wrapViewAngle(-Math.PI/2-p.angle);
 const d=wrapViewAngle(target-(prev?.yaw??target)),follow=reduced?1:1-Math.exp(-Math.max(0,Math.min(.055,dt))*23);
 const yaw=prev?wrapViewAngle(target-clamp(d*(1-follow),-.16,.16)):target;
 const wantBank=reduced?0:clamp(-(p.turnRate||0)*.068,-.38,.38);
 const wantPitch=reduced?0:brake?-.21:p.dashTime>0?.19:0;
 return {yaw,bank:ease(prev?.bank??0,wantBank,dt,wantBank?18:13),pitch:ease(prev?.pitch??0,wantPitch,dt,wantPitch?19:11)};
}
export function fromScene(p,w,h,zoom,yaw){const a=spin(p.x-w*.5,p.y-h*.5,yaw);return {x:w*.5+a.x*zoom,y:h*.5+a.y*zoom};}
export function toScene(x,y,w,h,zoom,yaw){const a=spin((x-w*.5)/zoom,(y-h*.5)/zoom,-yaw);return {x:w*.5+a.x,y:h*.5+a.y};}

