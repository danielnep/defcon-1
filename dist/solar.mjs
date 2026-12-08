const TAU=2*Math.PI;
// Orbital periods (Earth days) and eccentricities from the NASA Planetary Fact Sheet.
// The on-screen system compresses both space and time for the flight mode.
export const ORBITS = Object.freeze({
 'Mercúrio':[88,.206], 'Vênus':[224.7,.007], Terra:[365.2,.017], Marte:[687,.094],
 'Júpiter':[4331,.049], Saturno:[10747,.052], Urano:[30589,.047], Netuno:[59800,.010],
});
export function orbitalPosition(name,seconds){
 const [period,e]=ORBITS[name]||ORBITS.Terra;
 const mean=((seconds*5/period)*TAU)%TAU;
 let angle=mean;
 for(let i=0;i<5;i++)angle-=(angle-e*Math.sin(angle)-mean)/(1-e*Math.cos(angle));
 return {x:Math.cos(angle)-e,y:Math.sqrt(1-e*e)*Math.sin(angle)};
}
const saturnPebbles=Array.from({length:240},(_,i)=>{
 const z=((Math.imul(i+1,15485863)^(Math.imul(i+9,32452843)))>>>0)/4294967296;
 return {angle:((i*.61803398875+z*.013)%1)*TAU,distance:1.22+(i%4)*.155+z*.09,size:.42+z*1.25,light:i%3};
});
function ringPebbles(c,x,y,r,front){
 const tilt=-.30,cs=Math.cos(tilt),sn=Math.sin(tilt);
 for(const p of saturnPebbles){
  if((Math.sin(p.angle)>=0)!==front)continue;
  const xx=Math.cos(p.angle)*r*p.distance,yy=Math.sin(p.angle)*r*p.distance*.24;
  c.fillStyle=['#ead6b7c9','#bea8889c','#826f588f'][p.light];
  c.fillRect(x+xx*cs-yy*sn,y+xx*sn+yy*cs,p.size,p.size*.65);
 }
}

export const DESTINATIONS=Object.freeze([
 {name:'Marte',distance:1550,angle:-Math.PI/2,body:'#c5684b',shade:'#461e25',light:'#ef9d74',scale:.84},
 {name:'Júpiter',distance:1900,angle:-.60,body:'#b8927c',shade:'#453038',light:'#dfbd95',bands:true,scale:1.22},
 {name:'Saturno',distance:2150,angle:.20,body:'#b19670',shade:'#41333c',light:'#e5c894',bands:true,rings:true,scale:1.04},
 {name:'Urano',distance:2450,angle:1.04,body:'#76aeb7',shade:'#1d465f',light:'#b0e2dc',scale:.96},
 {name:'Netuno',distance:2550,angle:1.87,body:'#4e78ba',shade:'#202d62',light:'#87b0ed',bands:true,scale:.92},
 {name:'Mercúrio',distance:1660,angle:2.65,body:'#8c8481',shade:'#302931',light:'#c1b6a0',scale:.60},
 {name:'Vênus',distance:1780,angle:-2.77,body:'#bf9e70',shade:'#524038',light:'#efd49d',scale:.79},
]);
export const PLANET_PARALLAX=.018;
export function planetScreenPosition(camera,w,h,menu,planet,orbit,r){
 const ax=planet?Math.cos(planet.angle)*planet.distance:0,ay=planet?Math.sin(planet.angle)*planet.distance:0;
 return {x:w*(menu?.70:.72)-(camera.x-ax)*PLANET_PARALLAX+orbit.x*r*.32,
         y:h*(menu?.20:.29)-(camera.y-ay)*PLANET_PARALLAX+orbit.y*r*.10};
}
export function surveySky(x,y){
 const result=[];
 for(const site of surveySites){
  const gap=Math.hypot(x-site.x,y-site.y),earth=!site.planet,outer=earth?1150:800;
  if(gap>=outer)continue;
  result.push({x:site.x,y:site.y,planet:site.planet,earth,gap,
   opacity:Math.min(1,(outer-gap)/(earth?430:490))});
 }
 return result;
}
export function projectSurveyPlanet(camera,w,h,anchor){
 const projection=Math.min(.27,w/2050,h/2200);
 return {x:w*.72+(anchor.x-camera.x)*projection,y:h*.29+(anchor.y-camera.y)*projection};
}
export function solarBackdrop(x,y){
 const nearest=surveySky(x,y).reduce((best,p)=>!best||p.gap<best.gap?p:best,null);
 if(!nearest)return null;
 return nearest.earth?{earth:true,opacity:nearest.opacity}:{planet:nearest.planet,opacity:nearest.opacity};
}
export function drawSideSun(c,w,h){
 // An offscreen reflection, baked into the background. No luminous disc or wash.
 c.save();c.translate(-w*.09,h*.41);
 for(const [angle,span,tint,fold] of [[-.34,.53,'#be94d7',.88],[-.19,.60,'#7da1e0',1],[.02,.49,'#ddae8c',.68]]){
  const reach=w*span,rise=Math.min(h*.17,w*.13)*fold;
  c.save();c.rotate(angle);
  const veil=c.createLinearGradient(0,0,reach,0);
  veil.addColorStop(0,tint+'03');veil.addColorStop(.27,tint+'1b');
  veil.addColorStop(.57,tint+'0c');veil.addColorStop(1,tint+'00');
  c.fillStyle=veil;c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(reach*.23,-rise*.44,reach*.63,-rise*.93,reach,-rise);
  c.bezierCurveTo(reach*.61,-rise*.63,reach*.33,rise*.14,0,0);
  c.closePath();c.fill();c.restore();
 }
 c.restore();
}
export function drawDistantPlanet(c,planet,x,y,r,time){
 r*=planet.scale;c.save();
 if(planet.rings)ringPebbles(c,x,y,r,false);
 c.beginPath();c.arc(x,y,r,0,TAU);c.clip();
 const g=c.createRadialGradient(x-r*.38,y-r*.26,0,x,y,r*1.12);
 g.addColorStop(0,planet.light);g.addColorStop(.56,planet.body);g.addColorStop(1,planet.shade);
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
 // Distinct surface landmarks stay clipped to the disc, even in the 2D fallback.
 if(planet.name==='Marte'){
  c.fillStyle='#67382f';c.beginPath();c.moveTo(x-r*.68,y-r*.21);
  c.bezierCurveTo(x-r*.27,y-r*.30,x-r*.16,y+r*.04,x+r*.24,y-r*.03);
  c.lineTo(x+r*.55,y+r*.10);c.quadraticCurveTo(x,y+r*.16,x-r*.68,y-r*.21);c.fill();
  c.fillStyle='#e5c6aa';c.beginPath();c.ellipse(x-r*.14,y-r*.96,r*.43,r*.12,-.10,0,TAU);c.fill();
 }
 if(planet.name==='Mercúrio'){
  for(const [dx,dy,scale] of [[-.34,-.24,.15],[.16,.08,.21],[-.25,.46,.09],[.48,-.42,.11]]){
   c.beginPath();c.arc(x+dx*r,y+dy*r,r*scale,0,TAU);c.fillStyle='#4f474b8c';c.fill();
   c.beginPath();c.arc(x+dx*r,y+dy*r,r*scale,.25,2.85);c.strokeStyle='#d0beb0aa';c.lineWidth=Math.max(.6,r*.018);c.stroke();
  }
 }
 if(planet.bands){
  for(let i=0;i<8;i++){const yy=y-r+i*r*.25;c.fillStyle=i%2?planet.shade+'4a':planet.light+'38';c.beginPath();c.moveTo(x-r,yy);c.quadraticCurveTo(x,y+r*.25*(i/8)+yy-y+Math.sin(time*.45+i)*r*.06,x+r,yy-r*.09);c.lineTo(x+r,yy+r*.14);c.quadraticCurveTo(x,yy+r*.22,x-r,yy+r*.10);c.closePath();c.fill();}
 }
 if(planet.name==='Júpiter'){
  c.beginPath();c.ellipse(x+r*.30,y+r*.27,r*.22,r*.08,-.12,0,TAU);c.fillStyle='#a05743';c.fill();
  c.beginPath();c.ellipse(x+r*.30,y+r*.27,r*.12,r*.038,-.12,0,TAU);c.fillStyle='#d9976e';c.fill();
 }
 // Fine terrain/band texture follows the rotating sphere; light comes from the upper left.
 let seed=planet.name.split('').reduce((a,b)=>Math.imul(a^b.charCodeAt(0),16777619),2166136261)>>>0;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<240;i++){
  const phi=(rand()-.5)*Math.PI,theta=rand()*TAU+time*.018;
  const z=Math.cos(phi)*Math.cos(theta);if(z<=0)continue;
  const u=Math.cos(phi)*Math.sin(theta),v=Math.sin(phi),rr=r*(.008+rand()*.024);
  c.globalAlpha=.11*z; c.fillStyle=i%3?planet.light:planet.shade;
  c.beginPath();c.ellipse(x+u*r,y+v*r,rr*Math.max(.2,z)*(planet.bands?3:1),rr,0,0,TAU);c.fill();
 }
 c.globalAlpha=1;
 const terminator=c.createLinearGradient(x-r*.75,y-r*.6,x+r*.9,y+r*.8);
 terminator.addColorStop(0,'#ffffff0c');terminator.addColorStop(.48,'#05081500');terminator.addColorStop(1,'#02030bcc');
 c.fillStyle=terminator;c.fillRect(x-r,y-r,2*r,2*r);
 c.restore();
 if(planet.name!=='Mercúrio'){c.save();c.strokeStyle=planet.light+'70';c.lineWidth=Math.max(.65,r*.018);c.beginPath();c.arc(x,y,r*1.013,Math.PI*.78,Math.PI*1.75);c.stroke();c.restore();}
 if(planet.rings)ringPebbles(c,x,y,r,true);
}

const surveySites = [{name:'Terra',distance:0,angle:0}, ...DESTINATIONS].map(site => ({
 name:site.name, planet:site.name==='Terra'?null:site, x:Math.cos(site.angle)*site.distance, y:Math.sin(site.angle)*site.distance
}));
export const surveyNames = surveySites.map(site => site.name);
export function surveyRoute(x,y,found){
 const sky=solarBackdrop(x,y);
 const sighting=sky && sky.opacity>=0.75 ? (sky.earth?'Terra':sky.planet.name) : null;
 let next=null, remaining=Infinity;
 for(const site of surveySites){
  if(found.has(site.name)||site.name===sighting)continue;
  const dx=site.x-x,dy=site.y-y,range=Math.hypot(dx,dy);
  if(range>=remaining)continue;
  remaining=range;
  const arrows=['→','↘','↓','↙','←','↖','↑','↗'];
  next={name:site.name,arrow:arrows[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8]};
 }
 return {sighting,next};
}
