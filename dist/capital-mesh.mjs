import {drawOrbitalStation,projectStationPoint} from './orbital-station-3d.mjs';
// Low-poly volumes in the game's 2D renderer. Only capital ships use this mesh.
const rect=(x,y,w,h,bevel=0)=>[[x+bevel,y],[x+w-bevel,y],[x+w,y+bevel],[x+w,y+h-bevel],[x+w-bevel,y+h],[x+bevel,y+h],[x,y+h-bevel],[x,y+bevel]];
const box=(x,y,w,h,z,l,id,b=0)=>({poly:rect(x,y,w,h,b),z,l,id});
const hull=(poly,z,l,id)=>({poly,z,l,id});
// Mirrored armor keeps a consistent winding for side-face culling.
function flank(points, side, bottom, top, material) {
 const outline = points.map(([x,y]) => [x, side*y]);
 return hull(side < 0 ? outline.reverse() : outline, bottom, top, material);
}

// Long flight platform, asymmetric observation island and recessed doors.
// The naval reference is the visual organization of the deck, not a real hull.
export const cargoShape = [
 hull([[-96,-50],[-66,-65],[50,-59],[94,-30],[103,-9],[96,30],[58,53],[-77,56],[-96,41]],2,18,'keel'),
 hull([[-87,-46],[-63,-60],[49,-55],[95,-29],[100,-6],[91,29],[51,51],[-71,51],[-87,36]],17,30,'armor'),
 hull([[-87,-39],[-66,-55],[46,-50],[86,-25],[95,-5],[86,24],[48,42],[-68,46],[-87,33]],30,33,'deck'),
 hull([[-82,-34],[-61,-50],[45,-45],[83,-22],[88,-12],[77,-10],[41,-35],[-63,-39],[-80,-28]],33,34,'white'),
 hull([[-83,28],[-68,40],[46,37],[78,24],[83,18],[72,17],[43,28],[-64,33],[-82,23]],33,34,'white'),
 hull([[-86,-21],[56,-18],[83,-10],[88,0],[81,8],[54,10],[-86,14]],33,34,'blue'),
 box(-83,-16,33,27,34,36,'bay',3),
 box(-80,-14,6,23,36,37,'glow',0),
 ...[-43,-26,-9,8,25,42,59].map(x=>box(x,-3,9,2,34,35,'lane',0)),
 box(-36,-11,105,1.4,34,35,'lane'),box(-39,5,111,1.4,34,35,'lane'),
 ...[-65,-42,-19,6,29,53].flatMap(x=>[box(x,-35,3,1.6,34,35,'glow'),box(x,26,3,1.6,34,35,'glow')]),
 box(-38,21,47,21,33,50,'island',5),
 box(-30,24,29,15,50,61,'white',4),
 box(-24,26,17,11,61,64,'bridge',3),
 box(-6,27,3,3,57,66,'blue',0),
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
  if(face.face==='top'&&['armor','white','ridge','bridge','bay','deck','island'].includes(face.material)){ctx.strokeStyle=colors.edge;ctx.lineWidth=.7;ctx.stroke();}
 }
}

export const earthDispenserOutline=[[-34,-82],[34,-82],[82,-34],[82,34],[34,82],[-34,82],[-82,34],[-82,-34]];
export const earthDispenserExits=[[-31,-79],[31,-79]];
export const hostileCapitalPose=angle=>({angle,tilt:0});

function plate2d(c,points,fill,edge){
 c.beginPath();
 for(const [i,p] of points.entries()) i?c.lineTo(...p):c.moveTo(...p);
 c.closePath();c.fillStyle=fill;c.fill();
 if(edge){c.strokeStyle=edge;c.stroke();}
}

// Geometry in hull-local coordinates. Vertical offset represents height above the keel.
export const capitalDockScale=d=>(d?.r||96)/96;
export function dockLaunchPoint(d,slot=null){
 const scale=capitalDockScale(d);
 return {x:d.x+(slot===null?0:earthDispenserExits[slot]?.[0]||0)*scale,y:d.y-107*scale};
}
export const damageSites=Object.freeze([
 {x:-57,y:23,threshold:.96,angle:0},
 {x:57,y:-22,threshold:.88,angle:1},
 {x:30,y:53,threshold:.81,angle:2},
 {x:-34,y:-43,threshold:.63,angle:3},
 {x:8,y:21,threshold:.48,angle:4}
]);
export const capitalDamageSites=integrity=>damageSites.filter(s=>integrity<s.threshold);
function raisedPlate(c,outline,offset,top,side,edge){
 const wallEdge='#40516b';
 const bottom=outline.map(([x,y])=>[x,y+offset]);
 plate2d(c,bottom,side,wallEdge);
 for(let i=0;i<outline.length;i++){
  const j=(i+1)%outline.length;
  if(outline[j][0]<outline[i][0])plate2d(c,[outline[i],outline[j],bottom[j],bottom[i]],side,wallEdge);
 }
 plate2d(c,outline,top,edge);
}
function hullWindow(c,x,y,w,h,color){
 c.fillStyle='#0a1425';c.fillRect(x-1,y-1,w+2,h+2);
 c.fillStyle=color;c.fillRect(x,y,w,h);
}
function scar(c,s,time,reduced){
 const {x,y,angle}=s;
 c.save();c.translate(x,y);c.rotate(angle*.68);
 plate2d(c,[[-16,-6],[-9,-11],[-3,-8],[5,-9],[14,-4],[11,1],[15,7],[3,9],[-5,6],[-13,9],[-16,2]],'#10121c','#716073');
 plate2d(c,[[-8,-4],[-3,-8],[2,-1],[8,-3],[5,5],[-4,6]],'#32242f');
 c.strokeStyle='#080e19';c.lineWidth=1.5;c.beginPath();c.moveTo(-14,-4);c.lineTo(-20,-9);c.lineTo(-21,-14);c.moveTo(11,6);c.lineTo(18,10);c.lineTo(22,8);c.stroke();
 c.strokeStyle='#e3a777';c.lineWidth=.85;c.beginPath();c.moveTo(-8,-4);c.lineTo(-2,0);c.lineTo(-4,5);c.lineTo(4,2);c.stroke();
 if(!reduced){for(let j=0;j<4;j++){const t=(time*(.8+j*.12)+angle*.2+j*.23)%1;c.globalAlpha=(1-t)*.8;c.fillStyle=j%2?'#ffe8bd':'#ffa67e';c.fillRect(2+t*(8+j*2),-2-t*(8+j*4),1.6,1.3);}c.globalAlpha=1;}
 c.restore();
}
function drawEarthHull(c,{active,hit}){
 c.save();c.lineWidth=1.2;
 const armor=c.createLinearGradient(-65,-75,76,72);
 armor.addColorStop(0,'#fcfdff');armor.addColorStop(.47,hit?'#becff7':'#e5ecfa');armor.addColorStop(1,'#8299c7');
 // Lower engineering deck and upper flight deck are separated by a visible armored wall.
 const lower=earthDispenserOutline.map(([x,y])=>[x*.98,y*.98+8]);
 raisedPlate(c,lower,18,'#223a5a','#101d35','#45658f');
 for(let i=-3;i<=3;i++){hullWindow(c,i*12-3,87,6,3,active?'#74a6db':'#805363');}
 raisedPlate(c,earthDispenserOutline,10,'#172d53','#253a5c','#6187cd');
 plate2d(c,earthDispenserOutline.map(([x,y])=>[x*.94,y*.94]),armor,'#e0e8ff');
 plate2d(c,[[-35,-73],[35,-73],[51,-39],[51,49],[28,68],[-28,68],[-51,49],[-51,-39]],'#192745','#7594d1');
 for(const side of [-1,1]){
  const p=ps=>ps.map(([x,y])=>[x*side,y]);
  plate2d(c,p([[53,-44],[67,-32],[67,30],[56,45],[53,39],[53,-38]]),'#2872b4','#75c8ff');
  plate2d(c,p([[53,-42],[73,-25],[73,-11],[69,-11],[69,-24],[52,-39]]),'#a389ed');
 }
 for(const [x] of earthDispenserExits){
  plate2d(c,[[x-19,-77],[x+19,-77],[x+17,-40],[x+11,-29],[x-11,-29],[x-17,-40]],'#10172c','#a6bbee');
  const g=c.createLinearGradient(x,-78,x,-31);
  g.addColorStop(0,active?'#9271ea':'#453455');g.addColorStop(.65,'#25375b');g.addColorStop(1,'#17243d');
  c.fillStyle=g;c.fillRect(x-12,-74,24,36);
  for(const side of [-1,1]){
   c.fillStyle=active?'#b5e4ff':'#713957';c.fillRect(x+side*11-1,-75,2,27);
   c.fillStyle='#b39eff';c.fillRect(x+side*11-1,-44,2,5);
  }
 }
 // Conversion to orbital command: two named launch bays, solar wings and highlighted station spine.
 c.save();
 for(const side of [-1,1]){
  const x=side*72;
  c.fillStyle='#1f3549';c.fillRect(x-9,-18,18,51);
  const solar=c.createLinearGradient(x-9,-18,x+9,30);
  solar.addColorStop(0,'#a3d9ec');solar.addColorStop(.30,'#41689a');solar.addColorStop(1,'#24345b');
  c.fillStyle=solar;c.fillRect(x-7,-16,14,46);
  c.strokeStyle='#83adca';c.lineWidth=.7;c.strokeRect(x-7,-16,14,46);
  for(let row=0;row<5;row++){c.fillStyle='#091c31';c.fillRect(x-7,-9+row*8,14,1);}
  c.textAlign='center';c.font='bold 8px monospace';c.fillStyle='#cfeeff';c.fillText(side<0?'DEF':'ATQ',side*31,-48);
 }
 c.fillStyle='#9bceda';c.fillRect(-2,-76,4,22);
 c.restore();
 // Raised second-floor bridge: a separate volume, with side windows and a shadowed corridor.
 raisedPlate(c,[[-29,-1],[29,-1],[39,11],[39,40],[25,55],[-25,55],[-39,40],[-39,11]],12,'#354f7e','#172b4b','#b7caff');
 for(const side of [-1,1]){
  const sx=side*43;
  for(let j=0;j<3;j++){
   plate2d(c,[[sx-6,-23+j*14],[sx+6,-23+j*14],[sx+6,-12+j*14],[sx-6,-12+j*14]],'#304d72','#668db9');
   hullWindow(c,sx-3,-20+j*14,6,2,active?'#a2d4ff':'#936277');
  }
 }
 for(let j=0;j<5;j++)hullWindow(c,-21+j*9,56,5,3,active?'#a2d4ff':'#936277');
 raisedPlate(c,[[-22,2],[22,2],[33,15],[33,41],[22,54],[-22,54],[-33,41],[-33,15]],5,'#5978a7','#253a60','#b7caff');
 plate2d(c,[[-12,15],[12,15],[20,22],[20,34],[12,42],[-12,42],[-20,34],[-20,22]],'#151b34','#aa8dea');
 c.fillStyle=active?'#a6c8ff':'#78536c';c.fillRect(-10,26,20,3);
 c.restore();
}
const capitalArtCache=new Map();
const TILE=256,HALF=TILE/2,RESOLUTION=2;
function cachedHull(key,paint){
 if(typeof OffscreenCanvas!=='function')return null;
 if(capitalArtCache.has(key))return capitalArtCache.get(key);
 const tile=new OffscreenCanvas(TILE*RESOLUTION,TILE*RESOLUTION),ctx=tile.getContext('2d');
 if(!ctx)return null;
 ctx.scale(RESOLUTION,RESOLUTION);ctx.translate(HALF,HALF);paint(ctx);
 if(capitalArtCache.size>=24)capitalArtCache.delete(capitalArtCache.keys().next().value);
 capitalArtCache.set(key,tile);return tile;
}
export function drawEarthDispenser(c,options){
 const {active,hit,integrity,time,reduced}=options;
 const view=options.stationView;
 if(view)drawOrbitalStation(c,view,active,hit);
 else {
  const tile=cachedHull('earth:'+Boolean(active)+':'+Boolean(hit),ctx=>drawEarthHull(ctx,options));
  if(tile&&typeof c.drawImage==='function')c.drawImage(tile,-HALF,-HALF,TILE,TILE);
  else drawEarthHull(c,options);
 }
 const deck=(o)=>{if(!view)return o;const [x,y]=projectStationPoint([o.x,o.y,22],view);return {...o,x,y};};
 // Damage is driven by physical hull integrity; mission transitions cannot erase it.
 const repair=options.repair;
 const sites=repair?repair.regions.filter(r=>r.remaining>1e-5):capitalDamageSites(integrity);
 for(const site of sites){
  c.save();
  if(repair)c.globalAlpha=.35+.65*Math.min(1,site.remaining/Math.max(.01,site.initial));
  scar(c,deck(site),time,reduced);c.restore();
 }
 if(active&&repair)for(const b of repair.robots)drawRepairBot(c,deck(b),time,reduced);
}

// Articulated crawler legs and a welding arm; no permanent glow or defensive weapon.
function drawRepairBot(c,b,time,reduced){
 c.save();c.translate(b.x,b.y);c.rotate(b.angle);c.lineCap='round';
 const phase=reduced?0:b.phase;
 for(const side of [-1,1])for(let j=0;j<4;j++){
  const x=-5+j*3.3,step=b.working?0:Math.sin(phase+j*1.6+side*Math.PI)*2.1;
  c.strokeStyle='#0a1425';c.lineWidth=2.5;c.beginPath();c.moveTo(x,side*2);c.lineTo(x-1+step,side*5.5);c.lineTo(x-2+step,side*8.2);c.stroke();
  c.strokeStyle='#9eb5ce';c.lineWidth=.8;c.stroke();
 }
 plate2d(c,[[-6,-3],[-3,-5],[4,-4],[6,-1],[5,4],[-4,4]],'#192d42','#d3e2ee');
 c.fillStyle='#c4eaff';c.fillRect(-3,-1.5,4,2.5);
 if(b.working){
  c.strokeStyle='#b8d2eb';c.lineWidth=1.1;c.beginPath();c.moveTo(4,0);c.lineTo(8,-1);c.lineTo(10,1);c.stroke();
  c.fillStyle='#d9f9ff';c.fillRect(9,0,2,2);
  if(!reduced)for(let j=0;j<3;j++){const t=(time*3+j*.34)%1;c.globalAlpha=1-t;c.fillStyle=j===0?'#ffffff':'#a0dcff';c.fillRect(10+t*(5+j),1+Math.sin(j*2+time)*t*5,1.2,1.2);}
 }
 c.restore();
}
export function drawDockField(c,d){
 if(!(d.fieldHit>0))return;
 c.save();const strength=Math.min(1,d.fieldHit/.32),a=d.fieldAngle;
 c.strokeStyle='#a9e8ff';c.lineWidth=2;c.globalAlpha=strength*.7;
 c.beginPath();c.arc(0,0,d.r*1.02,a-.38,a+.38);c.stroke();
 c.lineWidth=6;c.globalAlpha=strength*.12;c.stroke();c.restore();
}

// The alien matrix is an asymmetric open crescent, not a copy of Earth's dispenser.
export const hostilePlanform=kind=>kind==='manta'
 ? [[-85,-39],[-54,-69],[-1,-81],[65,-73],[105,-44],[44,-41],[8,-25],[-6,-2],[12,13],[55,15],[91,6],[63,48],[21,69],[-31,60],[-69,44],[-84,16]]
 : kind==='forja'
 ? [[-89,-46],[-48,-72],[20,-64],[51,-88],[108,-51],[60,-29],[25,-32],[-5,-15],[-2,6],[29,29],[69,22],[79,53],[27,69],[-35,63],[-74,36],[-84,16]]
 : [[-84,-45],[-40,-72],[29,-75],[88,-48],[104,-16],[63,-35],[35,-29],[7,-9],[12,10],[47,23],[83,14],[74,52],[31,75],[-35,60],[-72,31],[-86,3]];
function drawHostileHull(c,kind,scale,angle,colors){
 c.save();c.rotate(angle);c.scale(scale,scale);c.lineWidth=.78;c.lineJoin='round';
 const edge='#586079',seam='#333f55';
 const shell=c.createLinearGradient(-70,-56,53,57);
 shell.addColorStop(0,colors.ridge);shell.addColorStop(.38,colors.armor);shell.addColorStop(1,colors.keel);
 const outline=hostilePlanform(kind);
 const lower=outline.map(([x,y])=>[x*.99,y*.99+6]);
 raisedPlate(c,lower,15,colors.keel,'#0c1423',edge);
 raisedPlate(c,outline,9,shell,colors.keel,edge);
 raisedPlate(c,[[-75,-24],[-48,-51],[-13,-51],[15,-43],[-13,-28],[-28,-4],[-49,8],[-70,0]],11,colors.bridge,colors.keel,edge);
 raisedPlate(c,[[-58,-25],[-43,-42],[-19,-42],[-9,-37],[-30,-22],[-41,-10],[-57,-12]],7,colors.ridge,colors.keel,edge);
 for(let i=0;i<4;i++)hullWindow(c,-58+i*9,-11+i*2,5,2,colors.glow);
 const armorStrips=[[[18,-63],[42,-64],[59,-57],[36,-48],[13,-48]],[[36,46],[54,36],[71,34],[62,48],[40,57]],[[-65,26],[-51,20],[-33,28],[-24,44],[-47,39]]];
 for(const strip of armorStrips)raisedPlate(c,strip,6,colors.ridge,colors.keel,seam);
 plate2d(c,[[-62,19],[-45,11],[-26,-7],[-14,-9],[-12,17],[30,41],[50,40],[31,54],[-28,45]],colors.bay,edge);
 c.strokeStyle=colors.glow;c.lineWidth=2;c.beginPath();c.moveTo(-51,20);c.lineTo(-25,15);c.lineTo(-13,25);c.lineTo(29,46);c.stroke();
 for(let i=0;i<3;i++){c.fillStyle=colors.glow;c.fillRect(-54+i*7,-28-i*4,2.8,6);}
 // Recessed launch cavities and short illuminated seams, never decorative outer rings.
 for(let i=0;i<3;i++){const x=-36+i*13,y=24+i*7;hullWindow(c,x,y,8,3,colors.glow);}
 c.strokeStyle=seam;c.lineWidth=.8;c.beginPath();c.moveTo(32,-59);c.lineTo(51,-55);c.moveTo(45,49);c.lineTo(61,39);c.stroke();
 // Segmented armor on the crescent's closed spine; subtle dark seams rather than neon outlines.
 for(let j=0;j<4;j++){
  const x=-80+j*3,y=-9+j*10;
  plate2d(c,[[x,y],[x+9,y-3],[x+12,y+5],[x+2,y+8]],colors.armor,seam);
  hullWindow(c,x+3,y,3,1.5,colors.glow);
 }
 c.strokeStyle=colors.ridge;c.lineWidth=.7;c.beginPath();c.moveTo(-25,-59);c.lineTo(-10,-56);c.lineTo(8,-48);c.moveTo(4,56);c.lineTo(18,58);c.lineTo(28,54);c.stroke();
 c.restore();
}

// Cache bounded static hull variants; hit/bay lighting selects a cached material state.
export function drawHostilePlanform(c,kind,scale,angle,colors){
 const key='hostile:'+kind+':'+JSON.stringify(colors);
 const tile=cachedHull(key,ctx=>drawHostileHull(ctx,kind,1,0,colors));
 if(!tile||typeof c.drawImage!=='function')return drawHostileHull(c,kind,scale,angle,colors);
 c.save();c.rotate(angle);c.scale(scale,scale);c.drawImage(tile,-HALF,-HALF,TILE,TILE);c.restore();
}
