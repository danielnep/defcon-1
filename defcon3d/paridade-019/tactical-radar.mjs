const tiles=new WeakMap();
export const navHeading=a=>String(((Math.round((Number.isFinite(a)?a:0)*180/Math.PI+90)%360)+360)%360).padStart(3,'0');
export function paintRadarGrid(c,w,h){
 let item=tiles.get(c.canvas);
 if(!item||item.width!==w||item.height!==h){
  item=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h});
  const x=item.getContext('2d');
  const fill=x.createLinearGradient(0,0,w,h);
  fill.addColorStop(0,'#0c2a36');fill.addColorStop(.60,'#071920');fill.addColorStop(1,'#141832');
  x.fillStyle=fill;x.fillRect(0,0,w,h);
  x.lineWidth=1;x.strokeStyle='#8cddee2c';x.beginPath();
  for(let a=16;a<w-10;a+=27){x.moveTo(a,12);x.lineTo(a,h-12);}
  for(let b=14;b<h-10;b+=23){x.moveTo(12,b);x.lineTo(w-12,b);}
  x.stroke();
  x.lineWidth=1.4;x.strokeStyle='#9bddf348';x.setLineDash([4,7]);
  x.beginPath();x.moveTo(w/2,11);x.lineTo(w/2,h-10);x.moveTo(10,h/2);x.lineTo(w-10,h/2);x.stroke();x.setLineDash([]);
  x.lineWidth=2.6;x.strokeStyle='#8de3efd5';x.beginPath();
  for(const k of [-1,1])for(const j of [-1,1]){
   const a=w/2+k*(w/2-8),b=h/2+j*(h/2-8);x.moveTo(a-k*17,b);x.lineTo(a,b);x.lineTo(a,b-j*12);
  }x.stroke();
  tiles.set(c.canvas,item);
 }
 c.clearRect(0,0,w,h);c.drawImage(item,0,0);
}

