// Predict intercept in the projectile's inertial reference frame.
// This does not modify the projectile, target, or pilot heading.
export function interceptVector(pilot,target,speed,inherit=0){
 const x=target.x-pilot.x,y=target.y-pilot.y;
 const vx=(target.vx||0)-(pilot.vx||0)*inherit,vy=(target.vy||0)-(pilot.vy||0)*inherit;
 const a=vx*vx+vy*vy-speed*speed,b=2*(x*vx+y*vy),c=x*x+y*y;
 let t=Infinity;
 if(Math.abs(a)<1e-6){if(b<0)t=-c/b;}
 else{const d=b*b-4*a*c;if(d>=0){const s=Math.sqrt(d);for(const root of [(-b-s)/(2*a),(-b+s)/(2*a)])if(root>=0&&root<t)t=root;}}
 if(!Number.isFinite(t)||t>1.1)return null;
 return {x:x+vx*t,y:y+vy*t,t};
}
