// A small, stylized equirectangular map drawn in code. No external asset or network fetch.
// Recognizable silhouettes, not a photographic map. Thin coast details would
// flicker at gameplay scale and compete with the ship on the violet sky.
const COASTS=[
 [[-169,67],[-145,72],[-122,54],[-123,42],[-110,25],[-95,19],[-83,9],[-78,17],[-91,29],[-81,30],[-64,49],[-57,57],[-76,69],[-105,73],[-142,71]],
 [[-79,10],[-67,12],[-52,5],[-35,-7],[-46,-23],[-60,-35],[-68,-54],[-76,-34],[-73,-16]],
 [[-74,77],[-48,84],[-21,80],[-22,68],[-43,62],[-55,69]],
 [[-10,43],[-9,57],[15,70],[42,72],[77,76],[111,72],[153,67],[174,62],[144,48],[130,27],[114,10],[103,6],[78,20],[64,23],[50,30],[40,43],[23,41],[11,45]],
 [[-17,14],[-15,30],[5,37],[28,32],[44,13],[51,11],[36,-14],[19,-34],[12,-28],[10,-10],[-6,3]],
 [[112,-23],[124,-16],[140,-15],[151,-29],[143,-38],[124,-34]],
 [[-180,-82],[-180,-69],[-120,-65],[-60,-71],[0,-66],[60,-70],[120,-67],[180,-69],[180,-83]]
];
export function earthTexture(make){
 const texture=make(720,360);if(!texture)return null;
 const c=texture.getContext('2d'),w=720,h=360;
 const ocean=c.createLinearGradient(0,0,0,h);
 ocean.addColorStop(0,'#42627f');ocean.addColorStop(.50,'#244769');ocean.addColorStop(1,'#294b6a');
 c.fillStyle=ocean;c.fillRect(0,0,w,h);
 const land=c.createLinearGradient(0,0,0,h);
 land.addColorStop(0,'#82999d');land.addColorStop(.48,'#688b87');land.addColorStop(1,'#789092');
 c.fillStyle=land;
 const xy=([lon,lat])=>[(lon+180)*2,(90-lat)*2];
 for(const coast of COASTS){
  const pts=coast.map(xy);
  c.beginPath();
  const start=pts[pts.length-1],first=pts[0];
  c.moveTo((start[0]+first[0])/2,(start[1]+first[1])/2);
  for(const [i,a] of pts.entries()){
   const b=pts[(i+1)%pts.length];
   c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);
  }
  c.closePath();c.fill();
 }
 return texture;
}
export const EARTH_ATLAS=Object.freeze({cols:12,rows:15,tile:176,pixelsPerSecond:3.8});
export function earthFrame(t){
 const {cols,rows,pixelsPerSecond}=EARTH_ATLAS,n=cols*rows;
 const i=((Math.round(t*pixelsPerSecond*n/720)%n)+n)%n;
 return {column:i%cols,row:Math.floor(i/cols)};
}
export function drawEarth(c,texture,x,y,r,t){
 if(!texture||r<12)return;
 c.save();
 const rim=c.createRadialGradient(x,y,r*.86,x,y,r*1.14);
 rim.addColorStop(0,'#79bfff00');rim.addColorStop(.48,'#8fbbea2b');rim.addColorStop(1,'#68bcff00');
 c.fillStyle=rim;c.beginPath();c.arc(x,y,r*1.14,0,Math.PI*2);c.fill();
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
 const left=x-r,top=y-r,spin=t*EARTH_ATLAS.pixelsPerSecond-60,step=1;
 c.fillStyle='#235074';c.fillRect(left,top,2*r,2*r);
 // Rotate the geographic poles, not the Sun's direction or the disc boundary.
 c.save();c.translate(x,y);c.rotate(-23.4*Math.PI/180);c.translate(-x,-y);
 for(let i=0;i<2*r;i+=step){
  const phase=Math.asin(Math.max(-1,Math.min(1,(i+step*.5-r)/r)))*360/Math.PI;
  const sx=((360+spin+phase)%720+720)%720;
  c.drawImage(texture,Math.min(718,Math.round(sx)),0,1,texture.height,left+i,top,step,2*r);
 }
 c.restore();
 const night=c.createLinearGradient(x-r,y+r*.5,x+r,y-r*.5);
 night.addColorStop(0,'#05081899');night.addColorStop(.48,'#11153222');night.addColorStop(1,'#090a1f76');
 c.fillStyle=night;c.fillRect(left,top,2*r,2*r);
 c.restore();
}

export function moonOrbit(t,r){
 const angle=t*.075+1.05, tilt=-.48;
 const a=(Math.cos(angle)-.055)*r*1.92,b=Math.sin(angle)*r*.53;
 return {x:a*Math.cos(tilt)-b*Math.sin(tilt),y:a*Math.sin(tilt)+b*Math.cos(tilt),behind:Math.sin(angle)<0};
}
export function earthDisc(make,texture,t,buffer){
 const surface=buffer||make(176,176);if(!surface)return null;
 const ctx=surface.getContext('2d');
 ctx.clearRect(0,0,176,176);
 drawEarth(ctx,texture,88,88,72,t);
 ctx.save();ctx.globalCompositeOperation='source-atop';ctx.fillStyle='#00000054';ctx.fillRect(0,0,176,176);ctx.restore();
 return surface;
}
export function drawMoon(c,x,y,r){
 const glow=c.createRadialGradient(x-r*.25,y-r*.3,0,x,y,r*1.1);
 glow.addColorStop(0,'#dbe1e8');glow.addColorStop(.63,'#848d9e');glow.addColorStop(1,'#303847');
 c.fillStyle=glow;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 c.fillStyle='#4b546781';
 for(const [cx,cy,size] of [[-.26,-.19,.17],[.31,-.35,.12],[.24,.29,.20],[-.39,.27,.10]]){
  c.beginPath();c.arc(x+cx*r,y+cy*r,r*size,0,Math.PI*2);c.fill();
 }
}
export function drawEarthAndMoon(c,texture,x,y,r,t,disc=null,atlas=null,legacyCompanion=true){
 const moon=legacyCompanion?moonOrbit(t,r):null;
 const drawOrbitingMoon=()=>drawMoon(c,x+moon.x,y+moon.y,Math.max(2,r*.15));
 if(moon?.behind)drawOrbitingMoon();
 const total=r*176/72;
 if(atlas){
  const {tile}=EARTH_ATLAS,{column,row}=earthFrame(t);
  c.drawImage(atlas,column*tile,row*tile,tile,tile,x-total*.5,y-total*.5,total,total);
 }else if(disc)c.drawImage(disc,x-total*.5,y-total*.5,total,total);
 else drawEarth(c,texture,x,y,r,t);
 if(moon&&!moon.behind)drawOrbitingMoon();
}
