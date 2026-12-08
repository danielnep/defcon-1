// Low-poly volumes in the game's 2D renderer. Only capital ships use this mesh.
const rect=(x,y,w,h,bevel=0)=>[[x+bevel,y],[x+w-bevel,y],[x+w,y+bevel],[x+w,y+h-bevel],[x+w-bevel,y+h],[x+bevel,y+h],[x,y+h-bevel],[x,y+bevel]];
const box=(x,y,w,h,z,l,id,b=0)=>({poly:rect(x,y,w,h,b),z,l,id});
const hull=(poly,z,l,id)=>({poly,z,l,id});
// Mirrored armor keeps a consistent winding for side-face culling.
function flank(points, side, bottom, top, material) {
 const outline = points.map(([x,y]) => [x, side*y]);
 return hull(side < 0 ? outline.reverse() : outline, bottom, top, material);
}

function earthFlightDeck(side) {
 const plate = (points, bottom, top, material) => flank(points, side, bottom, top, material);
 return [
  plate([[-86,23],[85,23],[90,38],[57,58],[-59,63],[-86,48]],10,33,'armor'),
  plate([[-71,33],[68,30],[77,38],[46,48],[-55,55],[-71,47]],33,42,'white'),
  plate([[-51,39],[31,35],[22,41],[-51,46]],42,43,'blue'),
  plate([[-78,48],[-49,55],[-55,69],[-82,63]],12,27,'blue'),
  plate([[49,10],[84,10],[84,25],[47,25]],17,19,'bay'),
  plate([[55,12],[82,12],[82,14],[55,14]],19,20,'glow'),
  ...[-34,-12,10].map(x => plate([[x,22],[x+6,22],[x+9,30],[x+2,30]],22,31,'blue'))
 ];
}
export const cargoShape = [
 box(-85,-39,168,78,2,18,'keel',16),
 box(-55,-23,135,46,18,19,'bay',3),
 ...earthFlightDeck(-1), ...earthFlightDeck(1),
 box(-77,-22,38,44,18,43,'blue',6),
 box(-71,-16,25,32,43,55,'white',5),
 box(-63,-13,14,26,55,57,'bridge',4),
 ...[-25,-3,19,41].map(x => box(x,-1,9,2,19,20,'glow'))
];

function hiveCarapace(side, wing, tip) {
 const plate = (points, bottom, top, material) => flank(points, side, bottom, top, material);
 return [
  plate([[-87,34],[-39,22],[tip,17],[tip-17,36],[14,wing-9],[-53,wing],[-77,61]],12,37,'armor'),
  plate([[-83,43],[-40,31],[12,38],[-14,wing-12],[-53,wing-4]],37,48,'ridge'),
  plate([[0,41],[tip-7,21],[tip-20,35],[-12,wing-12]],37,42,'ridge'),
  plate([[-36,28],[27,14],[56,17],[22,28],[-22,37]],37,38,'bay'),
  plate([[-29,31],[14,21],[9,24],[-28,34]],38,39,'glow'),
  ...[-60,-45,-30].map(x => plate([[x,48],[x+5,46],[x+11,57],[x+7,60]],48,49,'keel'))
 ];
}
const hostileShape = kind => {
 const wing=kind==='manta'?79:kind==='forja'?61:72;
 const tip=kind==='manta'?66:kind==='forja'?82:90;
 return [
  hull([[-89,-34],[-43,-48],[30,-40],[71,-12],[71,12],[30,40],[-43,48],[-89,34]],2,22,'keel'),
  ...hiveCarapace(-1,wing,tip), ...hiveCarapace(1,wing,tip),
  hull([[-66,0],[-37,-19],[7,-14],[42,0],[7,14],[-37,19]],22,44,'ridge'),
  hull([[-41,0],[-21,-9],[3,-6],[20,0],[3,6],[-21,9]],44,53,'bridge'),
  hull([[-29,0],[-15,-3],[8,0],[-15,3]],53,54,'glow')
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
