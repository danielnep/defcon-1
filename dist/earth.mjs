// A small, stylized equirectangular map drawn in code. No external asset or network fetch.
const COASTS=[
 [[-169,67],[-151,71],[-131,57],[-124,48],[-118,32],[-105,24],[-97,18],[-84,9],[-79,10],[-81,17],[-89,20],[-96,26],[-93,30],[-80,26],[-76,34],[-69,46],[-55,52],[-61,59],[-76,69],[-102,73],[-125,72],[-157,67]],
 [[-80,11],[-68,11],[-58,6],[-48,-1],[-35,-7],[-41,-22],[-50,-28],[-58,-40],[-69,-55],[-74,-49],[-74,-35],[-70,-20],[-81,-7]],
 [[-74,77],[-61,83],[-24,82],[-16,72],[-39,60],[-50,62],[-57,70]],
 [[-10,43],[-10,55],[4,58],[16,72],[39,71],[62,76],[87,75],[104,79],[141,72],[174,65],[160,58],[139,52],[128,41],[125,33],[108,21],[104,10],[109,1],[100,5],[94,18],[83,23],[78,8],[69,21],[59,26],[49,30],[43,12],[37,20],[32,30],[24,35],[13,42],[5,43],[-4,37]],
 [[-17,15],[-13,29],[1,36],[17,36],[28,32],[35,30],[47,12],[51,10],[42,1],[39,-13],[34,-25],[24,-35],[16,-32],[11,-18],[6,-8],[-5,4],[-13,6]],
 [[113,-22],[122,-17],[135,-13],[142,-11],[153,-29],[151,-37],[141,-40],[127,-33],[115,-35]],
 [[96,4],[105,1],[117,-1],[120,-6],[110,-8],[102,-5]], [[130,35],[140,46],[146,40],[139,33]],
 [[47,-13],[50,-16],[47,-26],[44,-25]], [[166,-34],[175,-39],[173,-47],[165,-45]]
];
export function earthTexture(make){
 const texture=make(720,360);if(!texture)return null;
 const c=texture.getContext('2d'),w=720,h=360;
 const ocean=c.createLinearGradient(0,0,0,h);
 ocean.addColorStop(0,'#36738e');ocean.addColorStop(.25,'#184573');ocean.addColorStop(.62,'#0e3c66');ocean.addColorStop(1,'#286a85');
 c.fillStyle=ocean;c.fillRect(0,0,w,h);
 const xy=([lon,lat])=>[(lon+180)*2,(90-lat)*2];
 const land=c.createLinearGradient(0,0,0,h);
 land.addColorStop(0,'#a3bbad');land.addColorStop(.26,'#5c8972');land.addColorStop(.42,'#a69b73');land.addColorStop(.55,'#527f69');land.addColorStop(1,'#8da79f');
 c.fillStyle=land;c.strokeStyle='#173c48';c.lineWidth=1.3;
 for(const coast of COASTS){c.beginPath();coast.map(xy).forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.stroke();}
 c.fillStyle='#c1d8df';c.fillRect(0,330,w,30);c.fillStyle='#a9ceda92';c.fillRect(0,0,w,14);
 c.strokeStyle='#e8f5ff25';c.lineWidth=3;
 for(let i=0;i<16;i++){const x=(i*137)%720,y=28+(i*47)%278;c.beginPath();c.moveTo(x-38,y+6);c.quadraticCurveTo(x+6,y-14,x+60,y+4);c.stroke();}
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
 rim.addColorStop(0,'#79bfff00');rim.addColorStop(.48,'#6bc6ff58');rim.addColorStop(1,'#68bcff00');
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
 night.addColorStop(0,'#020819a8');night.addColorStop(.52,'#06102823');night.addColorStop(1,'#02051195');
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
function drawMoon(c,x,y,r){
 const glow=c.createRadialGradient(x-r*.25,y-r*.3,0,x,y,r*1.1);
 glow.addColorStop(0,'#dbe1e8');glow.addColorStop(.63,'#848d9e');glow.addColorStop(1,'#303847');
 c.fillStyle=glow;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 c.fillStyle='#4b546781';
 for(const [cx,cy,size] of [[-.26,-.19,.17],[.31,-.35,.12],[.24,.29,.20],[-.39,.27,.10]]){
  c.beginPath();c.arc(x+cx*r,y+cy*r,r*size,0,Math.PI*2);c.fill();
 }
}
export function drawEarthAndMoon(c,texture,x,y,r,t,disc=null,atlas=null){
 const moon=moonOrbit(t,r);
 const drawOrbitingMoon=()=>drawMoon(c,x+moon.x,y+moon.y,Math.max(2,r*.15));
 if(moon.behind)drawOrbitingMoon();
 const total=r*176/72;
 if(atlas){
  const {tile}=EARTH_ATLAS,{column,row}=earthFrame(t);
  c.drawImage(atlas,column*tile,row*tile,tile,tile,x-total*.5,y-total*.5,total,total);
 }else if(disc)c.drawImage(disc,x-total*.5,y-total*.5,total,total);
 else drawEarth(c,texture,x,y,r,t);
 if(!moon.behind)drawOrbitingMoon();
}
