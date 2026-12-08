const TAU=2*Math.PI;
// NASA NSSDCA Planetary Fact Sheet, metric table.
// Diameter (km), heliocentric semimajor distance (million km), inclination (degrees).
const OBSERVATIONS=Object.freeze({
 'Mercúrio':[4879,57.9,7], 'Vênus':[12104,108.2,3.4], Terra:[12756,149.6,0], Marte:[6792,228,1.8],
 'Júpiter':[142984,778.5,1.3], Saturno:[120536,1432,2.5], Urano:[51118,2867,.8], Netuno:[49528,4515,1.8],
});
export const SURVEY_UNITS_PER_AU=900;
export function planetRadiusRatio(name){return (OBSERVATIONS[name]?.[0]??12756)/12756;}

// Orbital periods (Earth days) and eccentricities from the NASA Planetary Fact Sheet.
// The on-screen system compresses both space and time for the flight mode.
export const ORBITS = Object.freeze({
 'Mercúrio':[88,.206], 'Vênus':[224.7,.007], Terra:[365.2,.017], Marte:[687,.094],
 'Júpiter':[4331,.049], Saturno:[10747,.052], Urano:[30589,.047], Netuno:[59800,.010],
});
// JPL Planetary Satellite Mean Elements; diameters from the NASA metric fact sheet.
// Distances are compressed separately from solar orbits so the Moon can be seen.
const moon=(name,diameterKm,aKm,e,period,inclination,phase,tilt)=>({name,diameterKm,aKm,e,period,inclination,phase,tilt});
const SATELLITES=Object.freeze({
 Terra:[moon('Lua',3475,384400,.0554,27.322,5.16,135.27,-.48)],
 Marte:[moon('Fobos',22.16,9375,.015,.3187,1.1,189.7,-.16),moon('Deimos',12.4,23457,0,1.2625,1.8,205,-.16)],
 'Júpiter':[moon('Io',3642.98,421800,.004,1.762732,0,330.9,.09),moon('Europa',3121.6,671100,.009,3.525463,.5,345.4,.09),moon('Ganímedes',5262.4,1070400,.001,7.155588,.2,324.8,.09),moon('Calisto',4820.6,1882700,.007,16.69044,.3,87.4,.09)],
 Saturno:[moon('Encélado',504.2,238400,.005,1.370218,0,57,-.3),moon('Titã',5149.52,1221900,.029,15.945448,.3,11.7,-.3)],
 Urano:[moon('Miranda',471.6,129846,.001,1.413479,4.4,73,1.25),moon('Titânia',1576.8,436298,.002,8.705869,.1,68.1,1.25),moon('Oberon',1522.8,583511,.002,13.463237,.1,143.6,1.25)],
 Netuno:[moon('Tritão',2705.2,354800,0,5.8792,157.3,63,-.36)],
});
export function surveyMoons(parentName,seconds,parentRadius){
 const entries=SATELLITES[parentName];
 if(!entries?.length||parentRadius<=0)return [];
 const parentDiameter=OBSERVATIONS[parentName][0];
 const outer=entries.reduce((max,m)=>Math.max(max,m.aKm*(1+m.e)),1);
 const kmToPixel=Math.min(parentRadius*2/parentDiameter,parentRadius*2.28/outer);
 return entries.map(m=>{
  const retrograde=m.inclination>90,inclination=retrograde?180-m.inclination:m.inclination;
  const mean=((seconds/m.period)*(retrograde?-1:1)*TAU+m.phase*Math.PI/180)%TAU;
  let anomaly=mean;
  for(let i=0;i<5;i++)anomaly-=(anomaly-m.e*Math.sin(anomaly)-mean)/(1-m.e*Math.cos(anomaly));
  const dx=m.aKm*kmToPixel*(Math.cos(anomaly)-m.e),depth=m.aKm*kmToPixel*Math.sqrt(1-m.e*m.e)*Math.sin(anomaly);
  const dy=depth*Math.cos((54+inclination)*Math.PI/180),sine=Math.sin(m.tilt),cosine=Math.cos(m.tilt);
  return {name:m.name,radius:parentRadius*m.diameterKm/parentDiameter,x:dx*cosine-dy*sine,y:dx*sine+dy*cosine,behind:depth<0};
 });
}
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
export function surveySky(x,y,seconds=0){
 const result=[];
 for(const site of surveyOrbitSites(seconds)){
  const gap=Math.hypot(x-site.x,y-site.y),earth=!site.planet;
  const outer=earth?1150:site.semiMajor<SURVEY_UNITS_PER_AU?650:site.semiMajor<2000?800:1200;
  if(gap>=outer)continue;
  result.push({...site,earth,gap,opacity:Math.min(1,(outer-gap)/(earth?430:outer-310))});
 }
 return result;
}
// One zoom factor preserves relative sizes for all bodies in the visible scene.
export function surveyEarthRadius(reference,objects){
 const ratio=objects.reduce((max,p)=>Math.max(max,planetRadiusRatio(p.name)*p.opacity),1);
 return reference*(1+.09*Math.min(9,ratio-1))/ratio;
}
export function projectSurveyPlanet(camera,w,h,anchor){
 const projection=Math.min(.27,w/2050,h/2200);
 return {x:w*.72+(anchor.x-camera.x)*projection,y:h*.29+(anchor.y-camera.y)*projection};
}
export function solarBackdrop(x,y,seconds=0){
 const nearest=surveySky(x,y,seconds).reduce((best,p)=>!best||p.gap<best.gap?p:best,null);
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

const surveyBodies=[{name:'Terra',angle:0,planet:null}, ...DESTINATIONS.map(planet=>({name:planet.name,angle:planet.angle,planet}))];
const focusX=-SURVEY_UNITS_PER_AU*(1-ORBITS.Terra[1]);
let lastSeconds=null,lastSites=null;
export const surveyNames=surveyBodies.map(site=>site.name);
export function surveyOrbitSites(seconds=0){
 const now=Number.isFinite(seconds)?seconds:0;
 if(now===lastSeconds)return lastSites;
 lastSeconds=now;
 lastSites=surveyBodies.map(site=>{
  const [,distance,inclination]=OBSERVATIONS[site.name];
  const semiMajor=distance/OBSERVATIONS.Terra[1]*SURVEY_UNITS_PER_AU;
  // The starting phases are arranged for exploration, not tied to an astronomical date.
  const {x,y}=orbitalPosition(site.name,now+site.angle/TAU*ORBITS[site.name][0]/5);
  return {...site,semiMajor,x:focusX+x*semiMajor,y:y*semiMajor*Math.cos(inclination*Math.PI/180)};
 });
 return lastSites;
}
export function surveyRoute(x,y,found,seconds=0){
 const sky=solarBackdrop(x,y,seconds);
 const sighting=sky && sky.opacity>=0.75 ? (sky.earth?'Terra':sky.planet.name) : null;
 const surveySites=surveyOrbitSites(seconds);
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
