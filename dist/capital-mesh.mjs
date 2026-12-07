// Low-poly volumes in the game's 2D renderer. Only capital ships use this mesh.
const rect=(x,y,w,h,bevel=0)=>[[x+bevel,y],[x+w-bevel,y],[x+w,y+bevel],[x+w,y+h-bevel],[x+w-bevel,y+h],[x+bevel,y+h],[x,y+h-bevel],[x,y+bevel]];
const box=(x,y,w,h,z,l,id,b=0)=>({poly:rect(x,y,w,h,b),z,l,id});
const hull=(poly,z,l,id)=>({poly,z,l,id});
export const cargoShape=[
 box(-82,-39,156,78,2,22,'keel',19),
 box(-82,-61,153,38,17,34,'armor',12),box(-82,23,153,38,17,34,'armor',12),
 box(-65,-55,111,24,32,44,'white',7),box(-65,31,111,24,32,44,'white',7),
 box(-54,-20,122,40,18,19,'bay',3),
 box(-75,-20,35,40,19,48,'blue',4),box(-71,-13,26,26,48,60,'bridge',3),
 box(-29,-18,59,4,19,21,'white'),box(-29,14,59,4,19,21,'white'),
 box(-22,-2,18,4,19,21,'glow'),box(3,-2,15,4,19,21,'glow'),box(28,-2,12,4,19,21,'glow'),
 ...[-1,1].flatMap(s=>[...[-39,-21,-3,15].map(x=>box(x,s<0?-48:37,4,10,44,45,'blue')),box(-60,s<0?-71:62,40,9,15,29,'blue',3),box(-71,s<0?-62:41,14,21,29,39,'glow',2),box(37,s<0?-48:34,18,14,36,48,'bridge',3)])
];
const hostileShape=kind=>{
 const wing=kind==='manta'?79:kind==='forja'?61:72,tip=kind==='manta'?66:kind==='forja'?82:90;
 return [
  hull([[-89,-36],[-49,-52],[37,-45],[tip,-14],[tip,14],[37,45],[-49,52],[-89,36]],2,23,'keel'),
  ...[-1,1].flatMap(side=>[
   hull([[-84,side*56],[-49,side*wing],[kind==='manta'?-12:19,side*(wing-9)],[tip-12,side*21],[35,side*16],[-49,side*28]],18,42,'armor'),
   hull([[-76,side*53],[-48,side*(wing-10)],[22,side*(wing-20)],[tip-24,side*23],[-25,side*32]],42,47,'ridge'),
   box(-68,side<0?-65:49,27,16,22,34,'glow',4),
   box(21,side<0?-34:16,31,18,24,30,'bay',5),
   ...[-42,-27,-12].map((x,i)=>box(x,side<0?-wing+15+i*2:wing-25-i*2,4,10,47,48,'keel'))
  ]),
  box(-45,-24,90,48,20,38,'blue',12),box(-28,-18,66,36,38,52,'ridge',10),
  box(-10,-9,37,18,52,62,'bridge',5),box(68,-7,17,14,23,29,'glow',3)
 ];
};
const shape={cargo:cargoShape,vespa:hostileShape('vespa'),manta:hostileShape('manta'),forja:hostileShape('forja')};
const cache=new Map();
export function capitalPose(yaw,bearing,time,reduced=false){
 if(reduced)return {angle:yaw,tilt:.64};
 const relation=Math.sin(bearing-yaw);
 return {angle:yaw+.24*relation+.08*Math.sin(time*.8),tilt:.64+Math.sin(bearing-yaw+.7)*.115};
}
export function capitalFaces(key,angle,tilt){
 const turn=Math.round(angle*40/Math.PI),incline=Math.round(tilt*24);
 const cacheKey=key+':'+((turn%80+80)%80)+':'+incline;
 const prev=cache.get(cacheKey);if(prev)return prev;
 const a=turn*Math.PI/40,t=incline/24,cos=Math.cos(a),sin=Math.sin(a),sinT=Math.sin(t),cosT=Math.cos(t);
 // [screen x, screen y, painter depth]
 const project=(x,y,z)=>{const u=x*cos-y*sin,v=x*sin+y*cos;return [u,v*cosT-z*sinT,-v*sinT-z*cosT];};
 const faces=[];
 for(const piece of shape[key]??shape.vespa){
  const lo=piece.poly.map(([x,y])=>project(x,y,piece.z)),hi=piece.poly.map(([x,y])=>project(x,y,piece.l));
  const depth=ps=>ps.reduce((s,p)=>s+p[2],0)/ps.length;
  for(let i=0;i<lo.length;i++){
   const j=(i+1)%lo.length,points=[lo[i],lo[j],hi[j],hi[i]];
   const cross=(points[1][0]-points[0][0])*(points[2][1]-points[0][1])-(points[1][1]-points[0][1])*(points[2][0]-points[0][0]);
   if(cross>1)faces.push({points,depth:depth(points),material:piece.id,face:'side',shade:(i%3)*.09+.39});
  }
  faces.push({points:hi,depth:depth(hi),material:piece.id,face:'top',shade:0});
 }
 faces.sort((a,b)=>b.depth-a.depth);
 if(cache.size>=72)cache.delete(cache.keys().next().value);
 cache.set(cacheKey,faces);return faces;
}
export function drawCapital(ctx,key,scale,pose,colors){
 for(const face of capitalFaces(key,pose.angle,pose.tilt)){
  ctx.beginPath();face.points.forEach(([x,y],i)=>i?ctx.lineTo(x*scale,y*scale+25*scale):ctx.moveTo(x*scale,y*scale+25*scale));ctx.closePath();
  ctx.fillStyle=colors[face.material]||colors.armor;ctx.fill();
  if(face.shade){ctx.fillStyle='rgba(4,12,25,'+face.shade+')';ctx.fill();}
  if(face.face==='top'&&['armor','white','ridge','bridge','bay'].includes(face.material)){ctx.strokeStyle=colors.edge;ctx.lineWidth=.7;ctx.stroke();}
 }
}
