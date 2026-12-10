export const orbitalEye={x:25,y:-1000,id:'earth',label:'TERRA',color:'#82bdff'};
export const clamp01=t=>Math.max(0,Math.min(1,t));
export function launchRoute(from,to,curve=16){
 return {x0:from.x,y0:from.y,x1:to.x,y1:to.y,curve};
}
export function routePoint(r,progress){
 const t=clamp01(progress),s=t*t*(3-2*t);
 const dx=r.x1-r.x0,dy=r.y1-r.y0,d=Math.hypot(dx,dy)||1,arc=Math.sin(t*Math.PI)*r.curve;
 return {x:r.x0+dx*s-dy/d*arc,y:r.y0+dy*s+dx/d*arc,scale:.31+.69*s};
}
export function orbitalProjection(points,width,height){
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const scale=Math.min((width-38)/Math.max(1030,x1-x0),(height-24)/Math.max(930,y1-y0));
 return p=>({x:width*.5+(p.x-(x0+x1)*.5)*scale,y:height*.5+(p.y-(y0+y1)*.5)*scale});
}

export const RADAR_RANGE=1500;
export function projectRadarContact(point,pilot,w,h){
 const dx=point.x-pilot.x,dy=point.y-pilot.y,d=Math.hypot(dx,dy);
 const radius=Math.max(0,Math.min(w,h)*.5-17),near=450;
 const out=d>RADAR_RANGE,clamped=Math.min(d,RADAR_RANGE);
 const fraction=clamped<=near?.45*(clamped/near):.45+.55*(clamped-near)/(RADAR_RANGE-near);
 const scale=d?radius*fraction/d:0;
 return {x:w*.5+dx*scale,y:h*.5+dy*scale,angle:d?Math.atan2(dy,dx):0,out};
}

export function fleetCameraTarget(pilot,carrier,w,h,enabled=true){
 if(!enabled||!carrier||carrier.dead||w<200||h<220)return {x:pilot.x,y:pilot.y,zoom:1};
 const dx=carrier.x-pilot.x,dy=carrier.y-pilot.y,r=Math.min(154,carrier.r??112);
 const distance=Math.hypot(dx,dy),reach=Math.max(800,Math.min(1250,Math.max(w,h)*1.19));
 const weight=1-clamp01((distance-reach*.81)/(reach*.19));
 if(!weight)return {x:pilot.x,y:pilot.y,zoom:1};
 const zoomFloor=.55;
 const ideal=Math.min(1,(w*.5-24)/(Math.abs(dx)+r+12),(h*.5-24)/(Math.abs(dy)+r+12));
 const zoom=1-(1-Math.max(zoomFloor,ideal))*weight;
 return {x:pilot.x,y:pilot.y,zoom,framing:'capital'};
}
// After the first courier entrance, keep following its actual world position
// while it is interceptable. A remote target stays on the radar: never collapse
// to an unreadable ultra-wide camera just to include it.
export function activeObjectiveCourier(mission){
 const courier=mission?.courier;
 return !mission?.result&&courier&&!courier.dead&&courier.hp>0?courier:null;
}
export function pursuitCameraTarget(pilot,mission,stageTime,w,h,enabled=true){
 const courier=mission?.courier;
 if(!enabled||!courier||courier.dead||courier.hp<=0||mission.result||w<225||h<255)return null;
 if(!Number.isFinite(mission.sentAt)||stageTime-mission.sentAt<=4.2)return null;
 const dx=courier.x-pilot.x,dy=courier.y-pilot.y,d=Math.hypot(dx,dy);
 if(d>1120)return null;
 const safeW=w*.5-28,safeH=h*.5-28;
 const zoom=Math.max(.55,Math.min(.98,safeW/(Math.abs(dx)+35),safeH/(Math.abs(dy)+40)));
 return {x:pilot.x,y:pilot.y,zoom,framing:'courier'};
}
export function contextualFlightCamera(pilot,base,threats,blast,w,h,enabled=true){
 if(!enabled)return base;
 const combat=combatCameraTarget(pilot,base,threats,blast,w,h,enabled);
 const pilotFrame=adaptivePilotCamera(pilot,combat,threats,w,h,enabled);
 let active=0;
 for(const e of threats||[]){
  if(!e||e.dead||e.hp<=0||e.warning>.7)continue;
  const dx=e.x-pilot.x,dy=e.y-pilot.y;
  if(dx*dx+dy*dy<550*550){active++;}
 }
 if(active<2)return pilotFrame;
 // A dense pack widens even when bounding-box framing alone would stay at 1.0.
 const combatZoom=Math.max(.68,active>=5?.74:active>=3?.83:.91);
 const zoom=Math.min(pilotFrame.zoom,combatZoom);
 return {x:pilot.x,y:pilot.y,zoom,framing:base.framing||'combat'};
}
// Nearby combat can widen the frame without chasing remote targets or losing the pilot.
export function combatCameraTarget(pilot,base,threats,blast,w,h,enabled=true){
 if(!enabled||w<225||h<255)return base;
 const nearby=[];
 for(const e of threats||[]){
  if(!e||e.dead||e.hp<=0||e.warning>.7)continue;
  const d=Math.hypot(e.x-pilot.x,e.y-pilot.y);if(d<590)nearby.push({e,d});
 }
 nearby.sort((a,b)=>a.d-b.d);
 let loX=pilot.x-28,hiX=pilot.x+28,loY=pilot.y-28,hiY=pilot.y+28;
 let used=0;
 function add(e,pad){
  loX=Math.min(loX,e.x-pad);hiX=Math.max(hiX,e.x+pad);
  loY=Math.min(loY,e.y-pad);hiY=Math.max(hiY,e.y+pad);used++;
 }
 if(nearby.length>=2)for(const {e} of nearby.slice(0,3))add(e,Math.max(17,(e.r||12)+13));
 if(blast&&Math.hypot(blast.x-pilot.x,blast.y-pilot.y)<650)add(blast,Math.min(122,blast.radius*.94));
 if(!used)return base;
 const portrait=w<560&&h>w;
 const availableW=w*(portrait?.77:.78),availableH=h*(portrait?.50:.73);
 const wanted=Math.min(1,availableW/(2*Math.max(pilot.x-loX,hiX-pilot.x)),availableH/(2*Math.max(pilot.y-loY,hiY-pilot.y)));
 // Keep the current target if no extra widening is justified.
 const zoom=Math.min(base.zoom,Math.max(.59,wanted));if(zoom>=base.zoom-.035)return base;
 return {x:pilot.x,y:pilot.y,zoom};
}
// Quiet flight gets a modest close-up; high speed opens the frame.
 // A capital, courier or explosion framing request takes priority over this layer.
export function adaptivePilotCamera(pilot,framed,threats,w,h,enabled=true){
 if(!enabled||w<225||h<255)return framed;
 if(framed.framing==='capital'||framed.zoom<.965||Math.hypot(framed.x-pilot.x,framed.y-pilot.y)>25)return framed;
 const speed=Math.hypot(pilot.vx||0,pilot.vy||0),boost=pilot.dashTime>0||speed>360;
 let near=0;
 for(const e of threats||[])if(e&&!e.dead&&e.hp>0&&e.warning<=.7&&Math.hypot(e.x-pilot.x,e.y-pilot.y)<430)near++;
 // A quiet close-up must be visibly distinct from the neutral combat frame.
 // Existing exponential smoothing handles transitions; no world coordinates are changed.
 const quiet=w<560&&h>w?1.22:1.24;
 const zoom=boost?.86:near===0?quiet:near===1?1.10:1;
 return {x:pilot.x,y:pilot.y,zoom};
}
export function easeFleetCamera(current,target,dt){
 const position=1-Math.exp(-Math.max(0,dt)*8),zoom=1-Math.exp(-Math.max(0,dt)*3.5),previous=Number.isFinite(current.zoom)?current.zoom:1;
 return {x:current.x+(target.x-current.x)*position,y:current.y+(target.y-current.y)*position,
  zoom:previous+(target.zoom-previous)*zoom};
}
export function fleetScreenPoint(x,y,w,h,zoom=1){const a=w*.5,b=h*.5;return {x:a+(x-a)*zoom,y:b+(y-b)*zoom};}
export function fleetUnprojectPoint(x,y,w,h,zoom=1){const a=w*.5,b=h*.5;return {x:a+(x-a)/zoom,y:b+(y-b)/zoom};}

// Independent of the renderer's contextual zoom target: project world objectives
// from the actual pilot onto a screen-space safe perimeter.
export function projectObjectiveEdge(target,pilot,w,h,zoom=1){
 const dx=target.x-pilot.x,dy=target.y-pilot.y,distance=Math.hypot(dx,dy);
 const cx=w*.5,cy=h*.5,sx=dx*zoom,sy=dy*zoom;
 const rx=Math.max(1,cx-62),ry=Math.max(1,cy-44);
 const on=Math.abs(sx)<=rx&&Math.abs(sy)<=ry;
 const factor=on?1:Math.min(rx/(Math.abs(sx)||1e-9),ry/(Math.abs(sy)||1e-9));
 return {x:Math.max(cx-rx,Math.min(cx+rx,cx+sx*factor)),y:Math.max(cy-ry,Math.min(cy+ry,cy+sy*factor)),angle:Math.atan2(dy,dx),distance,on};
}

// Screen-space objective label and arrow share one bounded reservation.
export function placeObjectiveMarker(m,textWidth,w,h,blocked=[]){
 const half=Math.min((w-8)*.5,Math.max(12,textWidth*.5+5));
 const minX=half+4,maxX=w-half-4,minY=33,maxY=h-14;
 if(minX>maxX||minY>maxY)return null;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const x0=clamp(m.x,minX,maxX),y0=clamp(m.y,minY,maxY);
 const center={left:w*.5-32,right:w*.5+32,top:h*.5-32,bottom:h*.5+32};
 const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
 const candidate=(x,y)=>{
  if(x<minX||x>maxX||y<minY||y>maxY)return null;
  const box={left:x-half,right:x+half,top:y-29,bottom:y+10};
  return overlaps(box,center)||blocked.some(b=>overlaps(box,b))?null:{x,y,box};
 };
 let best=candidate(x0,y0);if(best)return best;
 // Search around the actual bearing first, then the remaining visible field.
 // Bounded work; no layout reads in the renderer.
 for(let d=40;d<=Math.max(w,h);d+=40){
  for(const [dx,dy] of [[0,-d],[0,d],[-d,0],[d,0],[-d,-d],[d,-d],[-d,d],[d,d]]){
   best=candidate(clamp(x0+dx,minX,maxX),clamp(y0+dy,minY,maxY));if(best)return best;
  }
 }
 let score=Infinity;
 for(let y=minY;y<=maxY;y+=20)for(let x=minX;x<=maxX;x+=20){
  const pos=candidate(x,y);if(!pos)continue;
  const d=(x-x0)**2+(y-y0)**2;if(d<score){score=d;best=pos;}
 }
 return best;
}

export const EARTH_CHANNEL_SPAN=.94;
export function earthChannelArrival(game){
 const dock=game.orbitalDock;
 if(game.mode!=='campaign'||!(dock?.hp>0))return null;
 for(let i=dock.wings.length-1;i>=0;i--){
  const wing=dock.wings[i],age=game.time-wing.launchAt;if(wing.dead)continue;
  if(age>=0&&age<EARTH_CHANNEL_SPAN)return {age,slot:wing.slot};
 }
 return game.stage===0&&game.playerLaunch&&game.time>=0&&game.time<.74?{age:game.time,slot:null}:null;
}
export function earthChannelPoint(from,to,t,phase,filament,width=17){
 const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy);
 if(d<1e-8)return {x:from.x,y:from.y};
 const theta=t*Math.PI*5-phase*8+filament*Math.PI*2/3;
 const taper=Math.sin(Math.PI*t),depth=Math.sin(theta);
 const wing=Math.cos(theta)*width*taper*(.77+.23*depth);
 const along=depth*width*taper*.21,bend=Math.min(30,d*.095)*taper;
 return {x:from.x+dx*t+(dx*along-dy*(wing+bend))/d,y:from.y+dy*t+(dy*along+dx*(wing+bend))/d};
}

// Brief opening shot, then control returns to the standard pilot camera.
export function courierCameraTarget(pilot,mission,stageTime,w,h,enabled=true){
 const courier=mission?.courier;
 if(!enabled||!courier||courier.dead||courier.hp<=0||mission.result||stageTime-mission.sentAt>4.2||w<230||h<285)return null;
 const dx=courier.x-pilot.x,dy=courier.y-pilot.y;
 const zoom=Math.max(.55,Math.min(1,(w*.5-28)/(Math.abs(dx)+35),(h*.5-28)/(Math.abs(dy)+40)));
 return {x:pilot.x,y:pilot.y,zoom,framing:'courier'};
}
