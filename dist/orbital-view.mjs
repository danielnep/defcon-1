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
