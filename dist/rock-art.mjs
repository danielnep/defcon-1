export const ROCK_FAMILIES=Object.freeze([
 {name:'Bloco facetado',shape:[[10,47],[19,26],[40,13],[70,19],[86,32],[90,61],[73,81],[46,88],[24,74],[12,62]],colors:['#7b8794','#414956','#1b202c'],mark:'crater'},
 {name:'Rocha dupla',shape:[[9,43],[16,27],[32,18],[48,24],[57,35],[68,30],[84,35],[93,51],[86,68],[71,81],[55,74],[44,67],[32,78],[17,67]],colors:['#9c8275','#534343','#251f29'],mark:'seam'},
 {name:'Lasca comprida',shape:[[5,63],[17,47],[31,40],[46,29],[81,16],[94,22],[86,38],[68,49],[60,67],[35,79],[17,82]],colors:['#688391','#354a57','#18252f'],mark:'vein'},
]);
const randomFor=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function path(c,points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
export function drawScenicRock(make,index){
 const tile=make(100,100);if(!tile)return null;
 const c=tile.getContext('2d'),kind=ROCK_FAMILIES[index%ROCK_FAMILIES.length],rng=randomFor(3017+index*43);
 const rotation=(rng()-.5)*.58,cos=Math.cos(rotation),sin=Math.sin(rotation);
 const outline=kind.shape.map(([x,y])=>{x+= (rng()-.5)*6-50;y+=(rng()-.5)*7-50;return [50+x*cos-y*sin,50+x*sin+y*cos]});
 c.save();path(c,outline);c.clip();
 const g=c.createLinearGradient(16,23,81,76);g.addColorStop(0,kind.colors[0]);g.addColorStop(.46,kind.colors[1]);g.addColorStop(1,kind.colors[2]);
 c.fillStyle=g;c.fillRect(0,0,100,100);
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length],hub=[39+rng()*21,40+rng()*17];
  path(c,[a,b,hub]);c.fillStyle=i%3===0?'#c8c3c516':i%3===1?'#03081435':'#42607719';c.fill();
 }
 if(kind.mark==='crater'){
  const x=34+rng()*21,y=35+rng()*17;c.beginPath();c.ellipse(x,y,11,7,-.37,0,Math.PI*2);c.fillStyle='#11142162';c.fill();
  c.beginPath();c.ellipse(x,y,11,7,-.37,.5,3.72);c.strokeStyle='#c9d0e05d';c.lineWidth=.9;c.stroke();
 }else{
  c.beginPath();const bias=(rng()-.5)*10;
  c.moveTo(23,64+bias);c.lineTo(41,55+bias);c.lineTo(47,60+bias);c.lineTo(68,42+bias);c.lineTo(79,38+bias);
  c.strokeStyle=kind.mark==='seam'?'#2c1e23a0':'#9cb8c66b';c.lineWidth=1.3;c.stroke();
 }
 c.restore();path(c,outline);c.strokeStyle=kind.colors[0]+'80';c.lineWidth=.85;c.stroke();
 return tile;
}
