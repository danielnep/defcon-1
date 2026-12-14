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
const family={player:0,lancer:1,cyclone:2,bastion:5,premium:3};
const capitalOutline=[[1.34,.04],[.93,.31],[.58,.57],[-.13,.57],[-.30,.92],[-1.10,.79],[-1.25,.36],[-.93,0],[-1.25,-.36],[-1.10,-.79],[-.30,-.92],[-.13,-.57],[.58,-.57],[.93,-.31],[1.34,-.04]];
const colors={ally:['#27354f','#617da5','#9ac2e0'],pilot:['#1d3951','#a9c8dc','#f1fbff'],capital:['#241a35','#cb6e99','#ffd6aa']};
const build=(outline,height)=>({
 outline,
 deck:outline.map(([x,y])=>[x,y,.025]),
 base:outline.map(([x,y])=>[x*.91,y*.89,-height*.51]),
 brow:[.26,-.06,height*1.58],spine:[-.43,.06,height]
});
const hulls=[...ART.map((x,i)=>build(x,.18+i*.018)),build(capitalOutline,.33)];
const pilotArcs={
 // V9 p.2/p.4: uma proa central, asas chanfradas e dois bocais na popa.
 v9:build([[1.3,0],[1.14,.11],[.38,.20],[-.03,.66],[-.39,.75],[-.98,.71],[-1.13,.54],[-1.13,.26],[-.91,.22],[-.91,-.22],[-1.13,-.26],[-1.13,-.54],[-.98,-.71],[-.39,-.75],[-.03,-.66],[.38,-.20],[1.14,-.11]],.29),
 arco:build([[.29,0],[.82,.16],[1.04,.44],[.68,.67],[.05,.71],[-.55,.54],[-.86,.30],[-.91,.14],[-.91,-.14],[-.86,-.30],[-.55,-.54],[.05,-.71],[.68,-.67],[1.04,-.44],[.82,-.16]],.26),
 delta:build([[.93,.15],[.66,.33],[.25,.59],[-.32,.66],[-.87,.48],[-.98,.22],[-.90,0],[-.98,-.22],[-.87,-.48],[-.32,-.66],[.25,-.59],[.66,-.33],[.93,-.15]],.255)
};
export const pilotHullMesh=(shape='arco')=>shape==='v9'?pilotArcs.v9:shape==='delta'?pilotArcs.delta:pilotArcs.arco;
// V9 p.2 e p.4: a proa, as asas, os naceles e as cores seguem o casco do Hangar.
const v9HullSpecs=Object.freeze({
 player:{mesh:pilotArcs.v9,finish:['#223b55','#7fadc4','#b8e6ff','#64ebf7'],motor:.40},
 lancer:{mesh:build([[1.52,0],[1.29,.08],[.40,.18],[-.18,.48],[-.83,.90],[-1.05,.86],[-.81,.47],[-.91,.33],[-1.04,.22],[-.78,0],[-1.04,-.22],[-.91,-.33],[-.81,-.47],[-1.05,-.86],[-.83,-.90],[-.18,-.48],[.40,-.18],[1.29,-.08]],.24),finish:['#263a53','#798fa2','#c4dce6','#ed9285'],motor:.27},
 cyclone:{mesh:build([[1.36,0],[1.17,.12],[.30,.21],[.12,.55],[-.72,.96],[-.98,.83],[-.74,.55],[-1.13,.49],[-1.13,.24],[-.90,.18],[-.90,-.18],[-1.13,-.24],[-1.13,-.49],[-.74,-.55],[-.98,-.83],[-.72,-.96],[.12,-.55],[.30,-.21],[1.17,-.12]],.27),finish:['#263d56','#9bb4c9','#d7ebf2','#e5b36b'],motor:.40},
 bastion:{mesh:build([[1.30,0],[1.10,.20],[.26,.29],[.04,.54],[-.56,.94],[-.98,.95],[-1.08,.72],[-.88,.53],[-1.22,.46],[-1.22,.23],[-1.07,.14],[-1.07,-.14],[-1.22,-.23],[-1.22,-.46],[-.88,-.53],[-1.08,-.72],[-.98,-.95],[-.56,-.94],[.04,-.54],[.26,-.29],[1.10,-.20]],.37),finish:['#2b425d','#819bb6','#c5e3f9','#e1b47f'],motor:.37},
 premium:{mesh:build([[1.66,0],[1.45,.08],[.32,.17],[-.12,.39],[-.92,.92],[-1.19,.82],[-.76,.52],[-.65,.31],[-1.28,.17],[-1.41,.08],[-1.11,0],[-1.41,-.08],[-1.28,-.17],[-.65,-.31],[-.76,-.52],[-1.19,-.82],[-.92,-.92],[-.12,-.39],[.32,-.17],[1.45,-.08]],.21),finish:['#1f374f','#5e9ab5','#bbebf9','#56d8ed'],motor:.13},
});
export const v9PilotHull=kind=>v9HullSpecs[kind]??v9HullSpecs.player;
export function hullMesh(rank){return hulls[rank]??hulls[0];}
export function projectHullPoint([x,y,z=0],tilt,bank){
 const cb=Math.cos(bank),sb=Math.sin(bank),ct=Math.cos(tilt),st=Math.sin(tilt);
 const lateral=y*cb-z*sb,rise=y*sb+z*cb;
 const depth=lateral*st+rise*ct,scale=4.4/(4.4-depth);
 return [x*scale,(lateral*ct-rise*st)*scale,depth];
}
export function earthBackdropLayout(w,h){return {x:w*.5,y:h*.5,r:Math.min(66,Math.max(27,Math.min(w,h)*.105))};}
export function drawReformHull(c,size,rank=0,{ally=false,pilot=false,kind='player',shape='arco',roll=0,hit=0,tilt=.48,effects=false}={}){
 if(ally||pilot)rank=family[kind]??0;
 const v9=pilot&&shape==='v9'?v9PilotHull(kind):null;
 const mesh=v9?.mesh??((pilot||ally)&&kind==='player'?pilotHullMesh(shape):hullMesh(rank)),{deck,base}=mesh;
 const [shadow,rim,light,accent]=v9?.finish??(ally?colors.ally:pilot?(kind==='premium'?['#423347','#bf9b73','#fff5ca']:colors.pilot):rank===6?colors.capital:palettes[rank]??palettes[0]);
 const map=v=>{const [x,y,z]=projectHullPoint(v,tilt,Math.max(-.8,Math.min(.8,roll)));return [x*size,y*size,z];};
 const d=deck.map(map),b=base.map(map);
 const hullPath=pts=>{
  const mid=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
  if(v9){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(const q of pts.slice(1))c.lineTo(q[0],q[1]);c.closePath();return;}
  c.beginPath();c.moveTo(...mid(pts.at(-1),pts[0]));
  for(let j=0;j<pts.length;j++){const v=pts[j],n=pts[(j+1)%pts.length];c.quadraticCurveTo(v[0],v[1],...mid(v,n));}
  c.closePath();
 };
 const panel=(from,to,entries)=>{const grad=c.createLinearGradient(...from,...to);for(const [at,col] of entries)grad.addColorStop(at,col);return grad;};
 c.save();c.lineJoin='round';c.lineWidth=Math.max(.65,size*.022);
 hullPath(b);
 // Join base and deck rims with side walls in a single canvas fill; no triangle seams.
 for(let i=0;i<d.length;i++){
   const j=(i+1)%d.length, face=[d[i],d[j],b[j],b[i]];
   const area=face.reduce((sum,v,k)=>{const n=face[(k+1)%4];return sum+v[0]*n[1]-v[1]*n[0];},0);
   if(area<0)continue;
   c.moveTo(face[0][0],face[0][1]);for(let k=1;k<4;k++)c.lineTo(face[k][0],face[k][1]);c.closePath();
 }
 c.fillStyle=panel([0,-size*.53],[0,size*.57],[[0,rim],[.52,shadow],[1,'#090e19']]);c.fill();
 hullPath(d);c.fillStyle=panel([-size*.17,-size*.71],[size*.21,size*.63],v9?[[0,rim],[.23,rim],[.52,shadow],[.83,rim],[1,'#15283d']]:[[0,light],[.23,rim],[.49,shadow],[.66,rim],[.86,shadow],[1,'#151c2b']]);c.fill();c.strokeStyle=rim;c.stroke();
 if(v9){
  for(const sign of [-1,1]){
   const m=v9.motor;
   // Dimensional deck plates and visible twin thrusters, not a second drawn silhouette.
   hullPath([[.18,sign*.18,.075],[-.35,sign*.46,.07],[-.83,sign*.60,.052],[-.62,sign*.27,.078]].map(map));
   c.fillStyle=panel([-size*.88,0],[size*.19,0],[[0,'#172a40'],[.5,rim],[1,shadow]]);c.fill();
   if(kind==='lancer'||kind==='cyclone'||kind==='bastion'||kind==='premium'){
    const inset=kind==='premium'?.51:.65;
    const [w,q]=[[-.54,inset*sign,.058],[-.83,(inset+.10)*sign,.04]].map(map);
    c.beginPath();c.moveTo(w[0],w[1]);c.lineTo(q[0],q[1]);c.strokeStyle=accent;c.lineWidth=Math.max(.72,size*.048);c.stroke();
   }
   hullPath([[-1.04,sign*(m-.081),.055],[-1.04,sign*(m+.075),.055],[-.60,sign*(m+.074),.10],[-.56,sign*(m-.072),.10]].map(map));
   c.fillStyle='#13293a';c.fill();
   const [a,b]=[[-1.06,sign*(m-.065),.062],[-1.06,sign*(m+.065),.062]].map(map);
   c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.strokeStyle='#84f0ff';c.lineWidth=Math.max(.80,size*.058);c.stroke();
  }
 }
 const canopy=(v9?[[-.49,0,.16],[-.26,-.18,.21],[.52,-.13,.25],[.89,0,.31],[.52,.13,.25],[-.26,.18,.21]]:[[-.32,0,.15],[-.10,-.17,.18],[.39,-.13,.18],[.58,0,.22],[.39,.13,.18],[-.10,.17,.18]]).map(map);
 hullPath(canopy);c.fillStyle=panel([-size*.25,-size*.15],[size*.34,size*.17],[[0,'#3a5d73'],[.44,'#101e2a'],[.68,'#2f5368'],[1,'#111825']]);c.fill();
 c.strokeStyle=hit>0?'#f4f2ff':(v9?'#6e9cbb':light+'a6');c.stroke();
 if(rank===6){hullPath([[-.22,-.25,.24],[.14,-.23,.25],[.29,0,.27],[.14,.23,.25],[-.22,.25,.24],[-.44,0,.31]].map(map));c.fillStyle='#823251';c.fill();c.strokeStyle=light;c.stroke();}
 if(effects&&!ally&&size>=30){c.shadowBlur=Math.min(13,size*.15);c.shadowColor=light;}
 c.strokeStyle=light;c.lineWidth=Math.max(.75,size*.044);c.beginPath();
 for(const side of [-1,1]){
  const [a,b]=[[-.74,.23*side,.052],[-.56,.24*side,.065]].map(map);c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);
  if(ally){const [u,v]=[[-.31,.28*side,.09],[-.17,.27*side,.09]].map(map);c.moveTo(u[0],u[1]);c.lineTo(v[0],v[1]);}
 }
 c.stroke();c.restore();
}

// Local presentation only: signed, already-smoothed steering; no camera, physics or input changes.
export function v9PlayerBank(turnRate) {
 if(!Number.isFinite(turnRate)||Math.abs(turnRate)<=.12)return 0;
 const magnitude=Math.min(.55,(Math.abs(turnRate)-.12)*.17);
 return turnRate<0?-magnitude:magnitude;
}
