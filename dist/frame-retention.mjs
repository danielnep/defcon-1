// Retain a painted paused scene, not a snapshot of simulation state.
// Menu, flight and destruction sequences keep their original animation cadence.
export class FrameRetention{
 constructor(){this.reset();}
 reset(){this.last=null;}
 shouldDraw(game,renderer,dirty=false){
  if(game?.state!=='paused'){this.reset();return true;}
  const key=[game,game.time,game.orbitPinned,renderer.w,renderer.h,renderer.dpr,renderer.visual,renderer.effects,renderer.earthAtlas,renderer.skyBackend,renderer.presentationRevision];
  const previous=this.last;
  this.last=key;
  return dirty||!previous||key.some((value,i)=>value!==previous[i]);
 }
 // Capture backend changes during drawing, e.g. switching from WebGL to Canvas.
 painted(game,renderer){
  if(game?.state==='paused')this.last=[game,game.time,game.orbitPinned,renderer.w,renderer.h,renderer.dpr,renderer.visual,renderer.effects,renderer.earthAtlas,renderer.skyBackend,renderer.presentationRevision];
 }
}
