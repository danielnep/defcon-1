// Screen-space background only. These layers never interact with game entities.
export const STAR_PLANES = Object.freeze([.004, .010, .024, .054, .115]);
export const ROCK_PLANES = Object.freeze([.085, .19, .36]);
export function starTrail(vx, vy, factor, enabled = true) {
  if (!enabled || !Number.isFinite(vx) || !Number.isFinite(vy)) return null;
  const speed = Math.hypot(vx, vy), drift = speed * factor;
  if (drift < 12 || speed > 1800) return null;
  // The sky moves opposite the camera: the faint wake is behind the bright point.
  const length = Math.min(15, drift * .19);
  return {x: vx / speed * length, y: vy / speed * length, opacity: Math.min(.55, drift / 140)};
}

export function repeatTile(c,tile,w,h,dx,dy){
 const x=((dx%w)+w)%w-w,y=((dy%h)+h)%h-h;
 if(tile.width>0&&tile.height>0){
  const xSplit=x+w,ySplit=y+h,scaleX=tile.width/w,scaleY=tile.height/h;
  // Each quadrant samples exactly its visible source pixels at the original scale.
  const xs=[[0,xSplit,-x*scaleX],[xSplit,w-xSplit,0]];
  const ys=[[0,ySplit,-y*scaleY],[ySplit,h-ySplit,0]];
  for(const [left,width,sx] of xs)for(const [top,height,sy] of ys){
   if(width>0&&height>0)c.drawImage(tile,sx,sy,width*scaleX,height*scaleY,left,top,width,height);
  }
  return;
 }
 c.drawImage(tile,x,y,w,h);c.drawImage(tile,x+w,y,w,h);
 c.drawImage(tile,x,y+h,w,h);c.drawImage(tile,x+w,y+h,w,h);
}
