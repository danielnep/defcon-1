// Screen-space placement only; target direction and pickup priority remain authoritative.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const OFFSETS=[0,-1,1,-2,2,-3,3];
export function placeRewardBeacons(items,w,h){
 const placed=[],used=[],top=Math.min(245,Math.max(32,h-95)),bottom=Math.max(top,h-95);
 for(const item of items){
  const half=Math.max(27,Math.ceil(item.label.length*2.65)+5),left=half+5,right=w-half-5;
  if(right<left)continue;
  let bestX=0,bestY=0,bestCost=Infinity;
  // Try the natural anchor first. Search nearby slots only when it conflicts.
  // At most three contacts; no per-candidate allocation or sorting in the frame loop.
  search:for(const dy of OFFSETS)for(const dx of OFFSETS){
   const x=clamp(item.x+dx*62,left,right),y=clamp(item.y+dy*62,top,bottom);
   const cost=(x-item.x)**2+(y-item.y)**2;
   if(cost>=bestCost)continue;
   let conflict=false;
   for(const r of used)if(x-half<r.right&&x+half>r.left&&y-25<r.bottom&&y+36>r.top){conflict=true;break;}
   if(conflict)continue;
   bestX=x;bestY=y;bestCost=cost;
   if(cost===0)break search;
  }
  if(!Number.isFinite(bestCost))continue;
  const rect={left:bestX-half,right:bestX+half,top:bestY-25,bottom:bestY+36};
  used.push(rect);placed.push({...item,x:bestX,y:bestY,rect});
 }
 return placed;
}
