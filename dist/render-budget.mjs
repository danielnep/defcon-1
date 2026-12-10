// Adaptive raster resolution only. Never change effect population, intensity or simulation.
export function pixelRatio(w,h,device=1,quality=1){
 const cap=Math.max(1,Math.min(2,Math.max(1,device),Math.sqrt(2400000/Math.max(1,w*h))));
 // Never magnify a sub-CSS-resolution playfield. Reduce supersampling only.
 return Math.max(1,cap*quality);
}
export class RenderBudget{
 constructor(){this.quality=1;this.reset();}
 reset(){this.frames=0;this.sum=0;this.slow=0;this.fast=0;}
 observe(ms){
  if(!Number.isFinite(ms)||ms<=0)return false;
  // Cap the contribution to the average, not the occurrence of a stall.
  // A single long scheduling interruption cannot alone lower quality.
  // Repeated long stalls must count instead of resetting the measurement window.
  this.frames++;this.sum+=Math.min(ms,250);if(ms>30)this.slow++;
  if(this.frames<90)return false;
  const avg=this.sum/this.frames,slow=this.slow;this.frames=0;this.sum=0;this.slow=0;
  const old=this.quality;
  if(avg>24||slow>=6){this.quality=Math.max(.65,Math.round((this.quality-.12)*100)/100);this.fast=0;}
  else if(avg<18&&slow<=1){if(++this.fast>=4){this.quality=Math.min(1,Math.round((this.quality+.10)*100)/100);this.fast=0;}}
  else this.fast=0;
  return old!==this.quality;
 }
}
