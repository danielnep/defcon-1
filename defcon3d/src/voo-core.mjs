const bound=(v,min,max)=>Math.max(min,Math.min(max,v));
export function flightState(){return {x:0,z:-5.5,vx:0,vz:0,yaw:0,roll:0,bankRate:0,age:0};}
export function stepFlight(s,controls={},dt=1/60,{reduced=false,idleThrottle=.28}={}){
 dt=bound(dt,0,.045);
 const stick=bound(Number(controls.turn)||0,-1,1), throttle=bound(Number(controls.throttle)||0,0,1);
 const rate=-stick*1.75;
 s.yaw+=rate*dt;
 const bankTarget=reduced?0:stick*.23;
 s.roll+=(bankTarget-s.roll)*(1-Math.exp(-(stick?8:10)*dt));
 s.bankRate=rate; s.age+=dt;
 const thrust=14*(throttle||idleThrottle);
 if(controls.brake){const damping=Math.exp(-5.5*dt);s.vx*=damping;s.vz*=damping;}
 else{ const f=Math.exp(-.30*dt);s.vx=(s.vx-Math.sin(s.yaw)*thrust*dt)*f;s.vz=(s.vz-Math.cos(s.yaw)*thrust*dt)*f; }
 const speed=Math.hypot(s.vx,s.vz), top=18;if(speed>top){s.vx*=top/speed;s.vz*=top/speed;}
 s.x+=s.vx*dt;s.z+=s.vz*dt;return s;
}
export function cameraLens(aspect){
 const base=42, rad=Math.PI/180;
 const horizontal=51*rad;
 const need=2*Math.atan(Math.tan(horizontal/2)/Math.max(.55,aspect))/rad;
 return bound(Math.max(base,need),base,62);
}
export const cameraState=(s)=>({x:s.x,z:s.z});
export function followCamera(c,s,dt){
 const alpha=1-Math.exp(-Math.max(0,dt)*6.8);
 c.x+=(s.x-c.x)*alpha; c.z+=(s.z-c.z)*alpha;
 // Olhar quase vertical; o avanço do alvo preserva o corredor à frente.
 return {eye:[c.x,35,c.z+4.4],target:[c.x,.22,c.z-2.4],up:[0,1,0]};
}
