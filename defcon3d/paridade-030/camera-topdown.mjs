// Candidate for the dedicated WebGL encounter, not applied to the released game.
const turnError=(goal,current)=>Math.atan2(Math.sin(goal-current),Math.cos(goal-current));
export const newTopCamera=s=>({x:s.x,z:s.z,yaw:s.yaw});
export function stepTopCamera(c,s,dt){
 const t=Math.min(.10,Math.max(0,dt)),a=1-Math.exp(-t*6.8),r=1-Math.exp(-t*6.5);
 c.x+=(s.x-c.x)*a;c.z+=(s.z-c.z)*a;
 c.yaw+=turnError(s.yaw,c.yaw)*r;
 const fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw);
 return {eye:[c.x-4.4*fx,35,c.z-4.4*fz],target:[c.x+2.4*fx,.22,c.z+2.4*fz],up:[0,1,0],yaw:c.yaw,forward:[fx,fz]};
}
