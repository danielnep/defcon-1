import * as T from 'three';
export const HULLS=Object.freeze({
 player:{armor:0xc1d5e3,wing:0x3d688e,trim:0x8fefff,outline:[[1.06,0],[.80,-.23],[.23,-.44],[-.02,-.90],[-.58,-.85],[-.51,-.27],[-.86,-.15],[-.86,.15],[-.51,.27],[-.58,.85],[-.02,.90],[.23,.44],[.80,.23]],pod:.36,keel:.29},
 lancer:{armor:0xd2c2f2,wing:0x4e4c94,trim:0xd5b3ff,outline:[[1.19,0],[.99,-.12],[.24,-.18],[-.52,-.61],[-.97,-.57],[-.58,-.22],[-.87,-.12],[-.87,.12],[-.58,.22],[-.97,.57],[-.52,.61],[.24,.18],[.99,.12]],pod:.22,keel:.20},
 cyclone:{armor:0xded1b6,wing:0x79563f,trim:0xffd18a,outline:[[.96,0],[.71,-.29],[.38,-.42],[.15,-.76],[-.42,-.98],[-.69,-.88],[-.79,-.51],[-.48,-.24],[-.87,-.11],[-.87,.11],[-.48,.24],[-.79,.51],[-.69,.88],[-.42,.98],[.15,.76],[.38,.42],[.71,.29]],pod:.52,keel:.24},
 bastion:{armor:0xb7d2cf,wing:0x375b61,trim:0x86ffcb,outline:[[.96,0],[.84,-.33],[.48,-.49],[.36,-.78],[-.49,-.91],[-.85,-.68],[-.91,-.28],[-.91,.28],[-.85,.68],[-.49,.91],[.36,.78],[.48,.49],[.84,.33]],pod:.60,keel:.38},
});
const slots=new Map(),baked=new Map();let stage;
function shell(out,depth,bevel){
 const p=new T.Shape();out.forEach(([x,z],i)=>i?p.lineTo(x,-z):p.moveTo(x,-z));p.closePath();
 const g=new T.ExtrudeGeometry(p,{depth,steps:1,bevelSize:bevel,bevelThickness:bevel,bevelEnabled:true,bevelSegments:2,curveSegments:2});g.rotateX(-Math.PI/2);return g;
}
function actor(kind,ally,shape){
 const spec=HULLS[kind],g=new T.Group();
 const mat=(color,metalness=.22,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const coat=mat(spec.armor), wing=mat(spec.wing), keel=mat(0x152730), steel=mat(0x82aaba,.40,.40), glass=mat(0x277598,.29,.21);
 if(ally){coat.color.multiplyScalar(.65);wing.color.multiplyScalar(.73);}
 const nav=new T.MeshBasicMaterial({color:ally?0x60adb3:spec.trim});
 const layers=(coords,ht,y,m,b=.03)=>{const x=new T.Mesh(shell(coords,ht,b),m);x.position.y=y;g.add(x);return x;};
 const box=(x,y,z,w,h,d,m)=>{const a=new T.Mesh(new T.BoxGeometry(w,h,d),m);a.position.set(x,y,z);g.add(a);return a;};
 const out=spec.outline.map(([x,z])=>[x,shape==='delta'?Math.sign(z)*Math.pow(Math.abs(z),.87)*.97:z]);
 layers(out.map(([x,z])=>[x*.93,z*.84]),.13,-.115,keel);
 layers(out,.11,0,wing,.055);
 const span=kind==='bastion'?.37:kind==='lancer'?.18:.24;
 layers([[.94,0],[.61,-span],[-.67,-span*1.04],[-.89,-span*.60],[-.89,span*.60],[-.67,span*1.04],[.61,span]],spec.keel*.72,.105,coat,.06);
 layers([[.49,0],[.21,-span*.70],[-.26,-span*.66],[-.35,0],[-.26,span*.66],[.21,span*.70]],.145,.125+spec.keel*.72,glass,.071);
 box(.14,.254+spec.keel*.72,0,.047,.021,span*1.20,steel);
 for(const sign of [-1,1]){
  const z=sign*spec.pod;
  box(-.53,.105,z,.37,.19,kind==='bastion'?.28:.145,keel);
  box(-.72,.11,z,.075,.087,kind==='bastion'?.17:.098,nav);
  const strip=box(-.19,.127,sign*(spec.pod+.11),kind==='lancer'?.43:.31,.03,.049,nav);strip.rotation.y=sign*.18;
  if(kind==='bastion'||kind==='cyclone')box(-.30,.167,sign*(spec.pod+.10),.46,.088,.112,steel);
 }
 if(kind==='lancer')box(.71,.22,0,.59,.096,.074,steel);
 return g;
}
function ready(){
 if(stage!==undefined)return stage;
 try{const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});r.setClearColor(0,0);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.14;r.setPixelRatio(1);
 const s=new T.Scene(),c=new T.OrthographicCamera(-1.4,1.4,1.4,-1.4,.1,35);
 c.position.set(.16,6.5,2.3);c.lookAt(0,.12,0);s.add(new T.HemisphereLight(0xc5dfff,0x23324b,1.22));
 for(const [pos,color,power] of [[[-2,5,-2],0xffffff,3.0],[[1,2,4],0x83aeff,1.21]]){const l=new T.DirectionalLight(color,power);l.position.set(...pos);s.add(l);}
 stage={r,s,c};
 }catch{stage=null;}
 return stage;
}
export function drawFighterVolume(ctx,size,kind,bank=0,{ally=false,hit=0,shape='arco',pitch=0}={}){
 if(!Object.hasOwn(HULLS,kind))return false;
 const q=ready();if(!q||q.r.getContext().isContextLost())return false;
 const bucket=(v,step,cap)=>Math.abs(v)<step*.5?0:Math.max(-cap,Math.min(cap,Math.round(v/step)));
 const bankSlot=bucket(bank,.087,4),pitchSlot=bucket(pitch,.09,2),dim=size>60?320:120,baseKey=[kind,ally?1:0,shape].join(':'),k=[baseKey,bankSlot,pitchSlot,dim].join(':');
 let tile=baked.get(k);
 if(!tile){
  try{if(q.r.domElement.width!==dim)q.r.setSize(dim,dim,false);
   let shape3=slots.get(baseKey);if(!shape3){shape3=actor(kind,ally,shape);slots.set(baseKey,shape3);}
   shape3.rotation.set(bankSlot*.087,0,pitchSlot*.09,'ZXY');q.s.add(shape3);q.r.render(q.s,q.c);q.s.remove(shape3);
   tile=document.createElement('canvas');tile.width=tile.height=dim;tile.getContext('2d').drawImage(q.r.domElement,0,0);
   if(baked.size>=56)baked.delete(baked.keys().next().value);baked.set(k,tile);
  }catch{return false;}
 }
 const w=size*2.77;ctx.save();ctx.drawImage(tile,-w/2,-w/2,w,w);
 if(hit>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(.23,hit*.38);ctx.drawImage(tile,-w/2,-w/2,w,w);}
 ctx.restore();return true;
}

