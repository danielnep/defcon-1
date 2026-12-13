// One physical mesh and an orbiting camera. Game collision remains on the flight plane.
const oct=(w,h,b)=>[[-w+b,-h],[w-b,-h],[w,-h+b],[w,h-b],[w-b,h],[-w+b,h],[-w,h-b],[-w,-h+b]];
const block=(id,cx,cy,w,h,b,z0,z1)=>({id,z0,z1,poly:oct(w,h,b).map(([x,y])=>[x+cx,y+cy])});
const PARTS=[
 block('underside',0,4,78,82,21,-16,0),block('armor',0,0,83,81,23,0,19),
 block('runway',0,-12,49,64,13,19,22),block('bridge',0,31,27,25,9,21,42),
 block('glass',0,31,17,15,5,42,47),
 ...[-1,1].flatMap(k=>[
  block('solar',k*75,17,15,32,4,5,11),block('bay',k*31,-63,18,20,6,18,28),
  block('door',k*31,-81,13,3,2,18,23),block('cyan',k*31,-58,4,12,2,28,29)
 ])
];
const paint={
 underside:['#263858','#131b2f','#495e79'],armor:['#a6becb','#45586e','#d1e6ef'],
 runway:['#305371','#153148','#809cab'],bridge:['#6689a3','#2a4660','#b3d0dc'],
 glass:['#75b9ce','#22465e','#c4f3ff'],solar:['#3e6f96','#283b5f','#93c6e4'],
 bay:['#344c66','#14253c','#a9c6e0'],door:['#101e2e','#081322','#4d7790'],
 cyan:['#b5f8f6','#438995','#e0ffff']
};
export const stationPose=(player,dock)=>{
 const x=player.x-dock.x,y=player.y-dock.y,n=Math.hypot(x,y);
 return {yaw:Math.atan2(x,-y),elevation:.68-Math.min(.20,n/3400)};
};
export function projectStationPoint([x,y,z],{yaw,elevation}){
 const sn=Math.sin(yaw),cs=Math.cos(yaw),se=Math.sin(elevation),ce=Math.cos(elevation);
 const u=x*cs+y*sn,v=-x*sn+y*cs;
 const depth=v*ce-z*se,scale=340/Math.max(140,340+depth);
 return [u*scale,(v*se-z*ce)*scale,depth];
}
const cache=new Map();
export function stationFaces(pose){
 const yaw=Math.round(pose.yaw*24)/24,elevation=Math.round(pose.elevation*32)/32,key=yaw+':'+elevation;
 if(cache.has(key))return cache.get(key);
 const out=[],view={yaw,elevation},vx=Math.sin(yaw),vy=-Math.cos(yaw);
 const face=(part,name,pts)=>{const points=pts.map(p=>projectStationPoint(p,view));out.push({part,name,points,depth:points.reduce((s,p)=>s+p[2],0)/points.length});};
 for(const {id,poly,z0,z1} of PARTS){
  face(id,'top',poly.map(([x,y])=>[x,y,z1]));
  for(let i=0;i<poly.length;i++){
   const [x,y]=poly[i],[nx,ny]=poly[(i+1)%poly.length];
   const dx=nx-x,dy=ny-y;
   if(dy*vx-dx*vy<=.01)continue;
   const label=Math.abs(dx)>Math.abs(dy)?(dx>0?'front':'rear'):(dy>0?'right':'left');
   face(id,label,[[x,y,z0],[nx,ny,z0],[nx,ny,z1],[x,y,z1]]);
  }
 }
 out.sort((a,b)=>b.depth-a.depth);
 if(cache.size>=96)cache.delete(cache.keys().next().value);
 cache.set(key,out);return out;
}
export function drawOrbitalStation(c,view,active=true,hit=false){
 c.save();c.lineJoin='round';
 for(const f of stationFaces(view)){
  const [top,wall,lit]=paint[f.part];
  c.beginPath();f.points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  c.fillStyle=hit&&f.part==='armor'?'#c5e4ee':f.name==='top'?top:f.name==='front'&&f.part==='cyan'?lit:wall;
  c.fill();
 }
 if(active){
  c.fillStyle='#d9fbfe';c.font='bold 8px monospace';c.textAlign='center';
  for(const [x,name] of [[-31,'DEF'],[31,'ATQ']]){const p=projectStationPoint([x,-61,28],view);c.fillText(name,p[0],p[1]);}
 }
 c.restore();
}
export function stationCameraZoom(p,d,w,h,current){
 if(!d||d.hp<=0)return current;
 const dx=Math.abs(d.x-p.x),dy=Math.abs(d.y-p.y),distance=Math.hypot(dx,dy);
 if(distance>410)return current;
 const radius=(d.r||96)*1.28;
 const fit=Math.min((w*.5-12)/(dx+radius),(h*.5-15)/(dy+radius));
 const weight=distance<330?1:Math.max(0,(410-distance)/80);
 return current+(Math.min(current,Math.max(.43,fit))-current)*weight;
}
