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
export function hullMesh(rank){
 const outline=ART[rank]??ART[0],height=.18+rank*.018;
 return {outline,brow:[.26,-.06,height*1.6],spine:[-.43,.06,height]};
}
export function drawReformHull(c,size,rank=0,{ally=false,pilot=false,kind='player',roll=0,hit=0}={}){
 if(ally||pilot)rank=family[kind]??0;
 const {outline,brow,spine}=hullMesh(rank),[shadow,rim,light]=ally?['#27354f','#617da5','#9ac2e0']:pilot?['#233458','#99a7ea','#b3dfff']:palettes[rank]??palettes[0];
 const map=([x,y,z=0])=>[x*size,(y-z*.64+z*Math.max(-.4,Math.min(.4,roll)))*size];
 const poly=(pts,fill,stroke)=>{c.beginPath();pts.forEach((v,i)=>{const [x,y]=map(v);i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke();}};
 c.save();c.lineWidth=Math.max(.65,size*.04);c.lineJoin='round';
 poly(outline.map(([x,y])=>[x*.97,y*.94,-.12]),'#141926',null);
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length],ridge=(a[0]+b[0])*.5>-.05?brow:spine;
  poly([a,b,ridge],hit>0?'#f0eaff':i%3===0?rim:shadow,rim);
 }
 poly([[.30,-.13,.10],[.53,0,.19],[.30,.13,.1],[-.13,0,.17]],shadow,light);
 c.strokeStyle=light;c.lineWidth=Math.max(.7,size*.055);c.beginPath();
 for(const side of [-1,1]){c.moveTo(-size*.72,side*size*.23);c.lineTo(-size*.52,side*size*.24);if(ally){c.moveTo(-size*.24,side*size*.30);c.lineTo(-size*.04,side*size*.29);}}
 c.stroke();c.restore();
}
