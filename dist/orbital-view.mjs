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
