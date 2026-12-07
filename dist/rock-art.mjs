export const ROCK_FAMILIES=Object.freeze([
 {name:'Bloco facetado',shape:[[10,47],[19,26],[40,13],[70,19],[86,32],[90,61],[73,81],[46,88],[24,74],[12,62]],colors:['#7b8794','#414956','#1b202c'],mark:'crater'},
 {name:'Rocha dupla',shape:[[9,43],[16,27],[32,18],[48,24],[57,35],[68,30],[84,35],[93,51],[86,68],[71,81],[55,74],[44,67],[32,78],[17,67]],colors:['#9c8275','#534343','#251f29'],mark:'seam'},
 {name:'Lasca comprida',shape:[[5,63],[17,47],[31,40],[46,29],[81,16],[94,22],[86,38],[68,49],[60,67],[35,79],[17,82]],colors:['#688391','#354a57','#18252f'],mark:'vein'},
]);
const randomFor=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function path(c,points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
export function drawScenicRock(make,index){
 const tile=make(256,256);if(!tile)return null;
 const c=tile.getContext('2d'),kind=ROCK_FAMILIES[index%ROCK_FAMILIES.length],rng=randomFor(3017+index*43);
 c.scale(2.56,2.56);
 const rotation=(rng()-.5)*.58,cos=Math.cos(rotation),sin=Math.sin(rotation);
 const outline=kind.shape.map(([x,y])=>{x+=(rng()-.5)*6-50;y+=(rng()-.5)*7-50;return [50+x*cos-y*sin,50+x*sin+y*cos]});
 c.save();path(c,outline);c.clip();
 const g=c.createLinearGradient(16,20,83,86);
 g.addColorStop(0,kind.colors[0]);g.addColorStop(.43,kind.colors[1]);g.addColorStop(1,kind.colors[2]);
 c.fillStyle=g;c.fillRect(0,0,100,100);
 // Facets recover the original broken-stone silhouettes; texture is baked once.
 const hubs=[[37,38],[62,43],[49,67]], planes=['#cdd5e325','#10152846','#6983a727','#00061126'];
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length],h=hubs[(i+index)%hubs.length];
  path(c,[a,b,h]);c.fillStyle=planes[(i+index)%planes.length];c.fill();
 }
 for(let i=0;i<22;i++){
  const x=18+rng()*64,y=19+rng()*63,d=2+rng()*10;
  c.beginPath();c.moveTo(x,y);c.lineTo(x+d*.59,y-d*.33);c.lineTo(x+d,y-d*.19);
  c.lineWidth=.32+rng()*.4;c.strokeStyle=i%3===0?'#c6cad43c':'#12152154';c.stroke();
 }
 for(let i=0;i<160;i++){
  const x=rng()*100,y=rng()*100,r=1+rng()*8;
  const light=i%3===0;
  const spot=c.createRadialGradient(x,y,0,x,y,r);
  spot.addColorStop(0,light?'#c6c9d32c':'#05091246');spot.addColorStop(1,'#00000000');
  c.fillStyle=spot;c.fillRect(x-r,y-r,r*2,r*2);
 }
 for(let i=0;i<(kind.mark==='crater'?6:3);i++){
  const x=19+rng()*63,y=22+rng()*53,r=2+rng()*(i===0?11:4);
  const crater=c.createRadialGradient(x-r*.2,y-r*.24,r*.1,x,y,r);
  crater.addColorStop(0,'#090c18a0');crater.addColorStop(.58,'#11131e80');crater.addColorStop(.82,'#aab3bc4a');crater.addColorStop(1,'#10142100');
  c.fillStyle=crater;c.beginPath();c.ellipse(x,y,r,r*.77,-.35,0,Math.PI*2);c.fill();
 }
 if(kind.mark!=='crater'){
  c.beginPath();c.moveTo(23,65);c.lineTo(40,53);c.lineTo(51,59);c.lineTo(68,42);c.lineTo(79,38);
  c.strokeStyle=kind.mark==='seam'?'#130f1880':'#acbfca45';c.lineWidth=.7;c.stroke();
 }
 const shade=c.createLinearGradient(12,16,88,91);
 shade.addColorStop(0,'#e3e6f128');shade.addColorStop(.4,'#11121c00');shade.addColorStop(1,'#03050cbd');
 c.fillStyle=shade;c.fillRect(0,0,100,100);
 c.restore();path(c,outline);c.strokeStyle=kind.colors[0]+'80';c.lineWidth=.45;c.stroke();
 return tile;
}
