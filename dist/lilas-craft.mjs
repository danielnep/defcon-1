// Candidate art: unified lilac family. North-authored paths, Canvas +X rotation.
export const LILAS_HULLS=Object.freeze({
  "player": [
    "M0 -1.18 L.22 -.48 .64 .18 .51 .76 .28 1.0 .18 .65 0 .48 -.18 .65 -.28 1.0 -.51 .76 -.64 .18 -.22 -.48Z",
    0.27,
    1
  ],
  "lancer": [
    "M0 -1.30 L.17 -.42 .29 -.12 .32 .82 .16 .98 0 .77 -.16 .98 -.32 .82 -.29 -.12 -.17 -.42Z",
    0.105,
    0.98
  ],
  "cyclone": [
    "M0 -1.05 L.24 -.39 .84 .17 .68 .70 .30 .90 0 .57 -.30 .90 -.68 .70 -.84 .17 -.24 -.39Z",
    0.27,
    0.9
  ],
  "bastion": [
    "M0 -1.03 L.39 -.68 .65 -.12 .64 .72 .35 .94 -.35 .94 -.64 .72 -.65 -.12 -.39 -.68Z",
    0.32,
    0.94
  ],
  "assault": [
    "M0 -1.12 L.20 -.45 .62 .10 .48 .73 .27 .94 0 .62 -.27 .94 -.48 .73 -.62 .10 -.20 -.45Z",
    0.27,
    0.94
  ],
  "interceptor": [
    "M0 -1.22 L.17 -.48 .57 .38 .32 .83 0 .56 -.32 .83 -.57 .38 -.17 -.48Z",
    0.27,
    0.83
  ],
  "guardian": [
    "M0 -.95 L.33 -.62 .66 -.19 .55 .66 .30 .92 0 .78 -.30 .92 -.55 .66 -.66 -.19 -.33 -.62Z",
    0.27,
    0.92
  ],
  "scout": [
    "M0 -1.12 L.34 -.30 .62 .18 .49 .75 .18 .49 0 .70 -.18 .49 -.49 .75 -.62 .18 -.34 -.30Z",
    0.26,
    0.72
  ],
  "hunter": [
    "M0 -.78 L.28 -.51 .82 -.90 .67 -.10 .50 .71 .20 .91 0 .70 -.20 .91 -.50 .71 -.67 -.10 -.82 -.90 -.28 -.51Z",
    0.3,
    0.86
  ],
  "gunner": [
    "M0 -.90 L.22 -.55 .55 -.76 .84 -.62 .75 .54 .47 .82 .20 .66 0 .91 -.20 .66 -.47 .82 -.75 .54 -.84 -.62 -.55 -.76 -.22 -.55Z",
    0.4,
    0.77
  ],
  "tank": [
    "M0 -.94 L.50 -.80 .79 -.31 .72 .59 .44 .91 -.44 .91 -.72 .59 -.79 -.31 -.50 -.80Z",
    0.4,
    0.88
  ],
  "abductor": [
    "M0 -.91 C.49 -.91 .79 -.59 .79 -.18 L.99 .22 .68 .60 .32 .40 0 .78 -.32 .40 -.68 .60 -.99 .22 -.79 -.18 C-.79 -.59 -.49 -.91 0 -.91Z",
    0.45,
    0.55
  ],
  "boss": [
    "M0 -1.04 L.24 -.66 .61 -.97 .90 -.71 .90 .62 .62 .90 .24 .66 0 .98 -.24 .66 -.62 .90 -.90 .62 -.90 -.71 -.61 -.97 -.24 -.66Z",
    0.68,
    0.91
  ],
  "vespeiro": [
    "M0 -1.15 L.30 -.93 .65 -.79 .83 -.43 .66 -.26 .92 .15 .79 .73 .43 .95 .24 .70 0 1.03 -.24 .70 -.43 .95 -.79 .73 -.92 .15 -.66 -.26 -.83 -.43 -.65 -.79 -.30 -.93Z",
    0.54,
    0.92
  ],
  "dock": [
    "M0 -1.14 L.36 -.96 .58 -.60 .74 -.48 .74 .76 .43 .99 -.43 .99 -.74 .76 -.74 -.48 -.58 -.60 -.36 -.96Z",
    0.5,
    0.98
  ],
  "courier": [
    "M0 -1.24 L.28 -.72 .45 -.14 .34 .89 .15 .99 0 .70 -.15 .99 -.34 .89 -.45 -.14 -.28 -.72Z",
    0.22,
    0.91
  ]
});
const hostile=new Set(['scout','hunter','gunner','tank','abductor','boss','vespeiro','courier']);
const capital=new Set(['boss','vespeiro','dock','courier']);
const cache=new Map();
function p(d){if(!cache.has(d))cache.set(d,new Path2D(d));return cache.get(d);}
export function lilasPorts(kind){
 const a=LILAS_HULLS[kind];return a?[[-a[2],-a[1]],[-a[2],a[1]]]:null;
}
export function drawLilasCraft(c,size,kind,hit=0){
 const a=LILAS_HULLS[kind];if(!a||typeof Path2D!=='function')return false;
 const foe=hostile.has(kind),accent=foe?'#d69bff':'#8cecff',light=foe?'#f0d7ff':'#e4fbff',top=foe?'#8070a3':'#e0e4f1',mid=foe?'#4b385f':'#97a6bd',bottom=foe?'#241b37':'#3a4b69';
 c.save();c.scale(size,size);c.rotate(Math.PI/2);c.lineJoin='round';
 const hull=p(a[0]),gradient=c.createLinearGradient(-.8,-.8,.8,.8);
 gradient.addColorStop(0,top);gradient.addColorStop(.54,mid);gradient.addColorStop(1,bottom);
 c.fillStyle=hit>0?'#f3fbff':gradient;c.fill(hull);c.strokeStyle=foe?'#b9a8d4':'#d9e5f2';c.lineWidth=.016;c.stroke(hull);
 const fill=(d,col)=>{c.fillStyle=col;c.fill(p(d));};
 c.save();c.clip(hull);
 fill('M0 -1.35 L.26 -.40 .24 .25 .18 .77 0 .58 -.18 .77 -.24 .25 -.26 -.40Z',mid);
 fill('M0 -1.35 L0 .61 -.19 .77 -.24 .25 -.26 -.40Z',top);
 if(capital.has(kind)){
  fill('M-.56 -.50 L-.28 -.63 -.25 .62 -.55 .72 -.67 .22Z',bottom);fill('M.56 -.50 L.28 -.63 .25 .62 .55 .72 .67 .22Z',bottom);
  fill('M-.52 -.39 L-.40 -.45 -.40 .34 -.52 .42Z',accent);fill('M.52 -.39 L.40 -.45 .40 .34 .52 .42Z',accent);
  for(const [r,col] of [[.27,bottom],[.19,accent],[.08,light]]){c.beginPath();c.arc(0,.02,r,0,Math.PI*2);c.fillStyle=col;c.fill();}
 }else{
  const glass=c.createLinearGradient(-.15,-.65,.15,.23);glass.addColorStop(0,accent);glass.addColorStop(.45,bottom);glass.addColorStop(1,'#101424');
  fill('M0 -.65 L.15 -.23 .11 .12 0 .23 -.11 .12 -.15 -.23Z',glass);fill('M0 -.58 L.045 -.25 0 -.18 -.045 -.25Z',light);
  if(foe)fill('M0 .26 L.10 .38 0 .49 -.10 .38Z',accent);
 }
 c.restore();
 for(const sign of [-1,1]){const x=sign*a[1],y=a[2];c.fillStyle=bottom;c.fillRect(x-.065,y-.09,.13,.095);c.fillStyle=accent;c.fillRect(x-.043,y-.035,.086,.035);}
 c.restore();return true;
}
