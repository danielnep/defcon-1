import * as T from 'three';
function tiles(){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
 x.fillStyle='#243848';x.fillRect(0,0,256,256);
 for(let y=0;y<2;y++)for(let i=0;i<2;i++){
  const left=i*128,top=y*128;x.fillStyle='#101f2c';x.fillRect(left,top,128,128);
  const g=x.createLinearGradient(left,top,left+128,top+128);
  g.addColorStop(0,'#43596b');g.addColorStop(.64,'#2d4051');g.addColorStop(1,'#263849');
  x.fillStyle=g;x.fillRect(left+2,top+2,124,124);
  for(const j of [8,118])for(const k of [8,118]){
   x.fillStyle='#172735';x.fillRect(left+j,top+k,3,3);x.fillStyle='#536d7e';x.fillRect(left+j+1,top+k+1,1,1);
  }
  for(let j=17;j<112;j+=15){x.fillStyle='#26384755';x.fillRect(left+11,top+j,104,1);}
 }
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(7,7);t.colorSpace=T.SRGBColorSpace;return t;
}
export function stageHangar(scene){
 const g=new T.Group(),floorMat=new T.MeshStandardMaterial({map:tiles(),metalness:.30,roughness:.78,color:0x718a9f});
 const floor=new T.Mesh(new T.PlaneGeometry(38,38),floorMat);floor.rotation.x=-Math.PI/2;floor.position.y=-.93;g.add(floor);
 const rim=new T.MeshBasicMaterial({color:0x4b9da5,transparent:true,opacity:.54});
 for(const z of [-8,-7.7,7.7,8]){
  const line=new T.Mesh(new T.BoxGeometry(19,.022,.036),rim);line.position.set(0,-.905,z);g.add(line);
 }
 const at=[-13,-10,-7,7,10,13];
 for(const x of at){
  const tube=new T.Mesh(new T.BoxGeometry(.08,.021,1.11),rim);tube.position.set(x,-.902,-11);g.add(tube);
 }
 scene.add(g);return g;
}
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);
 return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;
}
export function nebulaTexture(){
 const c=document.createElement('canvas');c.width=480;c.height=270;
 const x=c.getContext('2d'),im=x.createImageData(c.width,c.height);
 for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){
   const u=i/c.width,v=j/c.height,n=noise(u*5,v*4)*.61+noise(u*12+4,v*11)*.26+noise(u*29+6,v*22+2)*.13;
   const band=Math.exp(-(((v-.41-.28*(u-.5))/.36)**2));
   const b=Math.max(0,n-.17)*band, k=4*(j*c.width+i);
   im.data[k]=5+b*(23+(1-u)*21);im.data[k+1]=12+b*(38+u*11);im.data[k+2]=25+b*(51+u*20);im.data[k+3]=255;
 }
 x.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
