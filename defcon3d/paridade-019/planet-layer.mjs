import {earthBackdropLayout} from './reform-fleet-art.mjs';
import {moonOrbit,drawMoon} from './earth.mjs';
const finite=x=>Number.isFinite(x)?x:0;
function shift(value,factor,cap){return -cap*Math.tanh(finite(value)*factor/cap);}
// Farthest foreground layer: slower than the nearby rock planes (0.085–0.36).
export function orbitalBackdrop(w,h,camera,time,{reduced=false,menu=false}={}){
 const base=earthBackdropLayout(w,h),t=reduced?0:Math.max(0,finite(time));
 const x=base.x+(menu||reduced?0:shift(camera?.x,.015,Math.max(9,w*.045)));
 const y=base.y+(menu||reduced?0:shift(camera?.y,.011,Math.max(6,h*.037)));
 const orbit=moonOrbit(t+6.4,base.r);
 const sat={x:x+orbit.x,y:y+orbit.y,r:Math.max(3,base.r*(orbit.behind?.141:.153)),behind:orbit.behind};
 return {earth:{x,y,r:base.r},moon:sat,time:t};
}
const tileCache=new WeakMap();
export function paintCompanion(c,moon,phase,make){
 if(moon.behind!==(phase==='back'))return;
 let tile=tileCache.get(c.canvas);
 if(!tile){tile=make(48,48);if(tile){const x=tile.getContext('2d');if(x){drawMoon(x,24,24,20);tileCache.set(c.canvas,tile);}else tile=null;}}
 c.save();c.globalAlpha*=moon.behind?.78:.92;
 if(tile){const span=moon.r*48/20;c.drawImage(tile,moon.x-span/2,moon.y-span/2,span,span);}
 else drawMoon(c,moon.x,moon.y,moon.r);
 c.restore();
}

