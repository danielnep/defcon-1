// One physical mesh and an orbiting camera. Game collision remains on the flight plane.
const oct=(w,h,b)=>[[-w+b,-h],[w-b,-h],[w,-h+b],[w,h-b],[w-b,h],[-w+b,h],[-w,h-b],[-w,-h+b]];
const block=(id,cx,cy,w,h,b,z0,z1)=>({id,z0,z1,poly:oct(w,h,b).map(([x,y])=>[x+cx,y+cy])});
// Long central freight spine, twin forward hangars, wide cargo shoulders, and a recessed stern.
const CARGO_HULL=[
 [-25,-99],[25,-99],[45,-79],[52,-56],[80,-32],[87,-20],[87,27],[73,46],
 [60,71],[38,94],[25,94],[25,84],[-25,84],[-25,94],[-38,94],
 [-60,71],[-73,46],[-87,27],[-87,-20],[-80,-32],[-52,-56],[-45,-79]
];
const spine=(id,sx,sy,z0,z1)=>({id,z0,z1,poly:CARGO_HULL.map(([x,y])=>[x*sx,y*sy])});
const PARTS=[
 spine('keel',.60,.92,-24,-11),spine('underside',.87,.97,-11,0),spine('armor',1,1,0,19),
 spine('shoulder',.93,.96,19,22),block('runway',0,-29,24,62,10,22,23),
 block('rail',0,-32,6,53,3,23,24),block('bridge',0,30,23,28,8,22,42),block('glass',0,41,13,14,5,42,47),
 ...[-1,1].flatMap(k=>[
  block('ferro',k*50,7,23,28,9,22,25),block('cargo',k*57,13,15,18,5,25,30),
  block('bay',k*28,-63,17,21,5,20,29),block('door',k*28,-83,13,4,2,14,25),
  block('cyan',k*28,-62,3,13,2,29,30),
  block('motor',k*35,66,12,19,4,5,26),block('radiator',k*36,88,8,5,1,10,20)
 ])
];
const paint={
 keel:['#253748','#141f2d','#4d6779'],underside:['#304459','#1d303f','#637f93'],
 armor:['#98b0be','#546d80','#d9edf5'],shoulder:['#b3c8d1','#597487','#dcebf1'],
 runway:['#3c5669','#253949','#809cab'],rail:['#9abed1','#577a8e','#9bdacc'],
 ferro:['#617b8e','#32495a','#acc4d0'],cargo:['#7894a6','#324a5e','#aec6d0'],
 motor:['#69889c','#23384d','#92afc2'],radiator:['#62b8d6','#3d7598','#afe6f3'],bridge:['#6689a3','#2a4660','#b3d0dc'],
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
 const face=(part,name,pts,light=1)=>{
  const points=pts.map(p=>projectStationPoint(p,view));
  const details=(name!=='top'&&part==='armor')?stationWallDetails(pts,name).map(d=>({...d,points:d.points.map(p=>projectStationPoint(p,view))})):[];
  out.push({part,name,points,light,details,depth:points.reduce((s,p)=>s+p[2],0)/points.length});
 };
 for(const {id,poly,z0,z1} of PARTS){
  face(id,'top',poly.map(([x,y])=>[x,y,z1]));
  for(let i=0;i<poly.length;i++){
   const [x,y]=poly[i],[nx,ny]=poly[(i+1)%poly.length];
   const dx=nx-x,dy=ny-y;
   if(dy*vx-dx*vy<=.01)continue;
   const straight=Math.abs(dx)<.01||Math.abs(dy)<.01;
   const label=straight?(Math.abs(dx)>Math.abs(dy)?(dx>0?'front':'rear'):(dy>0?'right':'left')):'chamfer';
   const norm=Math.hypot(dx,dy)||1, light=.77+.22*Math.max(0,(dy*.56+dx*.82)/norm);
   face(id,label,[[x,y,z0],[nx,ny,z0],[nx,ny,z1],[x,y,z1]],light);
  }
 }
 out.sort((a,b)=>b.depth-a.depth);
 if(cache.size>=96)cache.delete(cache.keys().next().value);
 cache.set(key,out);return out;
}
// Wall markings live on the mesh plane so they rotate, foreshorten and disappear with their own wall.
export function stationWallDetails([a,b,d,e],name){
 const len=Math.hypot(a[0]-b[0],a[1]-b[1]);if(len<45||name==='chamfer')return [];
 const point=(u,v)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(e[2]-a[2])*v];
 const rect=(kind,x0,x1,y0,y1)=>({kind,points:[point(x0,y0),point(x1,y0),point(x1,y1),point(x0,y1)]});
 const out=[rect('joint',.035,.965,.77,.83)];
 if(name==='front'){
   for(const x of [.23,.63]){
    out.push(rect('bay',x,x+.14,.12,.75),rect('lamp',x+.017,x+.122,.65,.72));
   }
 }else if(name==='rear'){
   for(const x of [.17,.38,.59,.80])out.push(rect('bay',x,x+.085,.16,.61),rect('cool',x+.017,x+.070,.30,.53));
 }else{
   for(const x of [.17,.29,.41,.53,.65,.77])out.push(rect('rail',x,x+.024,.07,.59));
   out.push(rect('cool',.36,.64,.60,.68));
 }
 return out;
}
const surfaces={joint:'#1b3142',bay:'#121e2b',lamp:'#ade4df',cool:'#78b6d4',rail:'#273e50'};
export function drawOrbitalStation(c,view,active=true,hit=false){
 c.save();c.lineJoin='round';
 for(const f of stationFaces(view)){
  const [top,wall,lit]=paint[f.part];
  const path=ps=>{c.beginPath();ps.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();};
  path(f.points);
  c.globalAlpha=1;c.fillStyle=hit&&f.part==='armor'?'#c5e4ee':f.name==='top'?top:f.name==='front'&&f.part==='cyan'?lit:wall;
  c.fill();
  if(f.name!=='top'&&f.light<.97){c.globalAlpha=1-f.light;c.fillStyle='#081322';c.fill();c.globalAlpha=1;}
  for(const d of f.details){path(d.points);c.fillStyle=surfaces[d.kind];c.fill();}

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
 const radius=(d.r||96)*1.34;
 // Room above the sculpted bridge and below the keel, plus the HUD safe band.
 const topSpace=h*.5-Math.min(33,h*.09);
 const fit=Math.min((w*.5-12)/(dx+radius),topSpace/(dy+radius));
 const weight=distance<330?1:Math.max(0,(410-distance)/80);
 return current+(Math.min(current,Math.max(.37,fit))-current)*weight;
}
