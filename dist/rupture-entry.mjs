export const RUPTURE_ALERT_GAP=5.5;
const TAU=Math.PI*2;
export function tunnelRings(progress,radius,phase,effects=true){
 const t=Math.max(0,Math.min(1,progress)),life=Math.sin(Math.PI*t),size=radius*(.38+.68*Math.sin(t*Math.PI*.72));
 const depths=effects?[54,27,0]:[0],count=effects?36:24;
 return depths.map((z,i)=>{
  const points=[];
  for(let k=0;k<=count;k++){
   const a=k*TAU/count,rx=Math.cos(a)*size,ry=Math.sin(a)*size;
   const tilt=.69,roll=Math.sin(phase*.9)*.17,depth=z+ry*Math.sin(tilt),s=120/(150+depth);
   points.push({x:(rx*Math.cos(roll)-ry*Math.cos(tilt)*Math.sin(roll))*s,y:(rx*Math.sin(roll)+ry*Math.cos(tilt)*Math.cos(roll)-z*.23)*s});
  }
  return {points,alpha:life*(effects?.43+i*.23:.95)};
 });
}
