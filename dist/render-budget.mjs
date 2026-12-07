// Rendering quality only. Simulation timestep and game rules never change.
export function pixelRatio(w,h,device=1,quality=1){
 const cap=Math.min(1.5,Math.max(.75,device),Math.sqrt(1200000/Math.max(1,w*h)));
 return Math.max(.5,cap*quality);
}
export class RenderBudget{
 constructor(){this.quality=1;this.reset();}
 reset(){this.frames=0;this.sum=0;this.fast=0;}
 observe(ms){
  if(!Number.isFinite(ms)||ms<=0||ms>250){this.reset();return false;}
  this.frames++;this.sum+=ms;
  if(this.frames<90)return false;
  const avg=this.sum/this.frames;this.frames=0;this.sum=0;
  const old=this.quality;
  if(avg>24){this.quality=Math.max(.65,Math.round((this.quality-.12)*100)/100);this.fast=0;}
  else if(avg<18){if(++this.fast>=4){this.quality=Math.min(1,Math.round((this.quality+.10)*100)/100);this.fast=0;}}
  else this.fast=0;
  return old!==this.quality;
 }
}
