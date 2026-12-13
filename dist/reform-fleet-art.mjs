// Six raised silhouettes. Each perimeter is joined to raised center vertices.
const ART=Object.freeze([
 [[1.22,0],[.12,.36],[-.68,.44],[-1,.13],[-1,-.13],[-.68,-.44],[.12,-.36]],
 [[1.45,0],[.02,.20],[-.54,.65],[-1.05,.27],[-.84,0],[-1.05,-.27],[-.54,-.65],[.02,-.20]],
 [[.91,0],[.27,.47],[.06,1.02],[-.63,.72],[-1.15,.23],[-1.15,-.23],[-.63,-.72],[.06,-1.02],[.27,-.47]],
 [[1.04,.22],[.50,.49],[.35,.74],[-.82,.69],[-1.12,.21],[-1.12,-.21],[-.82,-.69],[.35,-.74],[.50,-.49],[1.04,-.22]],
 [[1.24,0],[.65,.54],[-.03,.88],[-.66,.70],[-1.13,0],[-.66,-.70],[-.03,-.88],[.65,-.54]],
 [[.98,.29],[.72,.79],[-.74,.87],[-1.11,.57],[-1.11,-.57],[-.74,-.87],[.72,-.79],[.98,-.29]]
]);
const palettes=[['#3c3148','#8f7792','#ffb98f'],['#432849','#aa709f','#ed9eff'],['#2d3250','#727ca8','#ffd3a1'],['#384158','#919bc1','#f9ac79'],['#412957','#9d78c6','#e7b5ff'],['#3b2a53','#a885bf','#ffe398']];
const family={player:0,lancer:1,cyclone:2,bastion:5};
const capitalOutline=[[1.34,.04],[.93,.31],[.58,.57],[-.13,.57],[-.30,.92],[-1.10,.79],[-1.25,.36],[-.93,0],[-1.25,-.36],[-1.10,-.79],[-.30,-.92],[-.13,-.57],[.58,-.57],[.93,-.31],[1.34,-.04]];
const colors={ally:['#27354f','#617da5','#9ac2e0'],pilot:['#233458','#99a7ea','#b3dfff'],capital:['#241a35','#cb6e99','#ffd6aa']};
const build=(outline,height)=>({
 outline,
 deck:outline.map(([x,y])=>[x,y,.025]),
 base:outline.map(([x,y])=>[x*.91,y*.89,-height*.51]),
 brow:[.26,-.06,height*1.58],spine:[-.43,.06,height]
});
const hulls=[...ART.map((x,i)=>build(x,.18+i*.018)),build(capitalOutline,.33)];
const pilotArcs={
 arco:build([[.29,0],[.82,.16],[1.04,.44],[.68,.67],[.05,.71],[-.55,.54],[-.86,.30],[-.91,.14],[-.91,-.14],[-.86,-.30],[-.55,-.54],[.05,-.71],[.68,-.67],[1.04,-.44],[.82,-.16]],.26),
 delta:build([[.93,.15],[.66,.33],[.25,.59],[-.32,.66],[-.87,.48],[-.98,.22],[-.90,0],[-.98,-.22],[-.87,-.48],[-.32,-.66],[.25,-.59],[.66,-.33],[.93,-.15]],.255)
};
export const pilotHullMesh=(shape='arco')=>shape==='delta'?pilotArcs.delta:pilotArcs.arco;
export function hullMesh(rank){return hulls[rank]??hulls[0];}
export function projectHullPoint([x,y,z=0],tilt,bank){
 const cb=Math.cos(bank),sb=Math.sin(bank),ct=Math.cos(tilt),st=Math.sin(tilt);
 const lateral=y*cb-z*sb,rise=y*sb+z*cb;
 const depth=lateral*st+rise*ct,scale=4.4/(4.4-depth);
 return [x*scale,(lateral*ct-rise*st)*scale,depth];
}
const paint=(c,pts,fill,stroke)=>{
 c.beginPath();
 pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke();}
};
export function drawReformHull(c,size,rank=0,{ally=false,pilot=false,kind='player',shape='arco',roll=0,hit=0,tilt=.48,effects=false}={}){
 if(ally||pilot)rank=family[kind]??0;
 const mesh=(pilot||ally)&&kind==='player'?pilotHullMesh(shape):hullMesh(rank),{outline,deck,base,brow,spine}=mesh;
 const [shadow,rim,light]=ally?colors.ally:pilot?colors.pilot:rank===6?colors.capital:palettes[rank]??palettes[0];
 const map=v=>{const [x,y,z]=projectHullPoint(v,tilt,Math.max(-.8,Math.min(.8,roll)));return [x*size,y*size,z];};
 const d=deck.map(map),b=base.map(map),a=map(brow),z=map(spine);
 c.save();c.lineWidth=Math.max(.55,size*.025);c.lineJoin='round';
 paint(c,b,'#0b101c',rim+'5c');
 const order=outline.map((_,i)=>i).sort((i,j)=>b[i][2]-b[j][2]);
 for(const i of order){
  const j=(i+1)%outline.length;
  const sideShade=(depth)=>depth<0?'#151928':shadow;
  paint(c,[b[i],b[j],d[j],d[i]],sideShade(d[i][2]),rim+'76');
 }
 for(let i=0;i<outline.length;i++){
  const j=(i+1)%outline.length,ridge=(deck[i][0]+deck[j][0])*.5>-.05?a:z;
  const dx=d[j][0]-d[i][0],dy=d[j][1]-d[i][1],balance=(dx*.4-dy*.75)/(Math.hypot(dx,dy)||1);
  paint(c,[d[i],d[j],ridge],hit>0?'#f0eaff':balance>.18?rim:shadow,rim+'82');
 }
 paint(c,[[.30,-.125,.12],[.56,0,.22],[.30,.125,.12],[-.14,0,.19]].map(map),shadow,light);
 if(rank===6)paint(c,[[-.2,-.22,.23],[.18,0,.28],[-.2,.22,.23],[-.52,0,.31]].map(map),'#961f4f',light);
 if(effects&&!ally&&size>=30){c.shadowBlur=Math.min(14,size*.18);c.shadowColor=light;}
 c.strokeStyle=light;c.lineWidth=Math.max(.7,size*.048);c.beginPath();
 for(const side of [-1,1]){
   const points=[[-.77,.23*side,.045],[-.54,.24*side,.08]].map(map);
   c.moveTo(points[0][0],points[0][1]);c.lineTo(points[1][0],points[1][1]);
   if(ally||rank===6){const seam=[[-.33,.32*side,.09],[-.13,.30*side,.11]].map(map);c.moveTo(seam[0][0],seam[0][1]);c.lineTo(seam[1][0],seam[1][1]);}
 }
 c.stroke();c.restore();
}
