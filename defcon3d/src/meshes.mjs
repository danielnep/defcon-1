import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {liveries} from './insignias.mjs';
import {variants,template} from './jatinho-perfil.mjs';
import {attacks} from '../arte/ameaças-layout.mjs';
export const units=Object.freeze({VANGUARDA:1,BASE:3.2,SONDA:.89});
const material=(name,color,metalness=.47,roughness=.44,emissive=0,intensity=0)=>
 new T.MeshStandardMaterial({name,color,metalness,roughness,emissive,emissiveIntensity:intensity});
export const palette={
 pearl:material('Aço frio acetinado',0xb7cad9,.27,.40), alloy:material('Liga azul escovada',0x426486,.36,.39),
 trim:material('Painel mineral escovado',0x4e6779,.51,.48),
 dark:material('Quilha de grafite',0x193247,.41,.54), glass:material('Vidro azul da cabine',0x3b98bb,.27,.17,0x0d3045,.23),
 guide:material('Guias turquesa',0x75e3e7,.15,.24,0x5df7ec,1.55),
 ruby:material('Blindagem de vinho grafite',0x854b61,.42,.49), rust:material('Liga escura da Sonda',0x342634,.3,.52),
 coral:material('Lente coral',0xffaf8f,.24,.28,0xff6752,1.24)
};
function shape(points){
 const s=new T.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();return s;
}
function plate(group,name,outline,depth,mat,{y=0,bevel=.045}={}){
 const geom=new T.ExtrudeGeometry(shape(outline),{depth,steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:1});
 geom.rotateX(-Math.PI/2);const m=new T.Mesh(geom,palette[mat]);m.name=name;m.position.y=y;group.add(m);return m;
}
function box(group,name,[x,y,z],[w,h,d],mat){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),palette[mat]);m.name=name;m.position.set(x,y,z);group.add(m);return m;
}
const mirror=(side,points)=>points.map(([x,z])=>[x*side,z]);
export function jatinho(v=variants[0]){
 const g=new T.Group(),t=template(v);g.name=v.nome+' / folha 002';g.userData={sheet:'002',nose:[0,0,-1],modelScale:units.VANGUARDA,collisionRadius:1.24,envergadura:v.span,comprimento:v.length,perfil:v.perfil};
 plate(g,'Quilha compacta',t.body,.16,'dark',{y:-.055,bevel:.027});
 plate(g,'Fuselagem de jatinho',t.body,.23,v.tone,{y:.06,bevel:.054});
 plate(g,'Lombada de blindagem',t.body.map(([x,z])=>[x*.69,z*.77-.07]),.105,v.tone,{y:.276,bevel:.045});
 plate(g,'Capô de navegação',[[0,-.84],[.105,-.57],[.08,-.36],[-.08,-.36],[-.105,-.57]],.034,'trim',{y:.365,bevel:.022});
 for(const [k,wing] of [[-1,t.wingL],[1,t.wingR]]){
  plate(g,k<0?'Asa esquerda':'Asa direita',wing,.095,'alloy',{y:.04,bevel:.032});
  const tip=k*(t.w-.105),z=-.15+v.sweep+v.tip*.55;
  box(g,'Faixa de navegação',[tip,.164,z],[.045,.029,.18],v.accent);
  plate(g,'Nervura de asa',mirror(k,[[.27,-.15],[.41,-.13],[t.w*.71,.15+v.sweep*.3],[t.w*.68,.25+v.sweep*.3],[.29,.075]]),.033,'trim',{y:.13,bevel:.012});
  const end=t.tail-.10;
  box(g,'Motor de manobra',[k*.19,.09,end],[.123,.145,.234],'dark');
  box(g,'Emissor orbital',[k*.19,.105,t.tail+.031],[.080,.067,.030],v.accent);
 }
 plate(g,'Rebaixo da cabine',t.glass.map(([x,z])=>[x*1.075,z*1.055]),.041,'dark',{y:.365,bevel:.018});
 plate(g,'Cabine de ônibus espacial',t.glass,.137,'glass',{y:.399,bevel:.063});
 for(const k of [-1,1]){
  const lining=box(g,'Linha externa da empenagem',[k*(v.span*.30),.147,.37+v.sweep*.23],[.32,.015,.027],'trim');lining.rotation.y=k*.11;
  for(let i=0;i<3;i++)box(g,'Borda ventilada',[k*.24,.300,.54+i*.092],[.072,.014,.039],'trim');
 }
 const band=box(g,'Divisor da cabine',[0,.590,.049],[.29,.009,.022],'dark');band.rotation.y=Math.PI*.02;
 // Short shuttle fin at the rear, extruded sideways; a recognizable profile, not a thick cube.
 const fin=new T.Shape();[[-.86,.11],[-.32,.15],[-.55,.48],[-.74,.51]].forEach(([x,y],i)=>i?fin.lineTo(x,y):fin.moveTo(x,y));fin.closePath();
 const fg=new T.ExtrudeGeometry(fin,{depth:.07,bevelEnabled:true,bevelSize:.019,bevelThickness:.024,bevelSegments:2});
 fg.rotateY(Math.PI/2);const fm=new T.Mesh(fg,palette[v.tone]);fm.name='Estabilizador de cauda';fm.position.x=-.024;g.add(fm);
 return g;
}
export const vanguarda=()=>jatinho(variants[0]);
const paintedMaterials=new Map();
export function paintFighter(g,id){
 const design=Object.hasOwn(liveries,id)?liveries[id]:null;
 if(!design?.armor||g.userData.sheet!=='002')return g;
 if(!paintedMaterials.has(id)) paintedMaterials.set(id,{
  armor:material('Pintura '+design.label,design.armor,.35,.50),
  wing:material('Asas '+design.label,design.wing,.43,.51),
  stripe:material('Balizas '+design.label,design.stripe,.21,.35,design.stripe,.48)
 });
 const next=paintedMaterials.get(id);
 for(const mesh of g.children){
  if(/^(Fuselagem|Estabilizador)/.test(mesh.name))mesh.material=next.armor;
  else if(mesh.name.startsWith('Asa '))mesh.material=next.wing;
  else if(/^(Faixa de navegação|Emissor orbital)/.test(mesh.name))mesh.material=next.stripe;
 }
 return g;
}
export function cargueiro(){
 const g=new T.Group();g.name='Cargueiro Orbital / folha B';g.userData={sheet:'B',nose:[0,0,-1],modelScale:units.BASE,collisionRadius:3.8};
 const outline=[[-1.02,-3.54],[1.02,-3.54],[1.87,-2.31],[3.01,-.96],[3.20,.75],[2.42,2.65],[1.35,3.22],[.82,2.95],[-.82,2.95],[-1.35,3.22],[-2.42,2.65],[-3.20,.75],[-3.01,-.96],[-1.87,-2.31]];
 const inner=outline.map(([x,z])=>[x*.79,z*.90]);
 plate(g,'Quilha de carga',inner,.72,'dark',{y:-.73,bevel:.13});
 plate(g,'Blindagem longitudinal',outline,.55,'pearl',{y:-.16,bevel:.13});
 plate(g,'Pista da proa',[[-.48,-2.94],[.48,-2.94],[.55,-.84],[-.55,-.84]],.085,'dark',{y:.54,bevel:.03});
 plate(g,'Espinha de transferência',[[-.51,-.78],[.51,-.78],[.64,1.9],[-.64,1.9]],.085,'alloy',{y:.54,bevel:.03});
 for(const sign of [-1,1]){
  box(g,'Trilho embutido longitudinal',[sign*.74,.527,.28],[.113,.028,3.86],'dark');
  box(g,'Longarina estrutural de convés',[sign*1.08,.540,.08],[.36,.12,4.19],'trim');
  for(let i=0;i<3;i++){
   box(g,'Painel de inspeção no convés',[sign*(2.56-(i===2?.38:0)),.517,-.34+i*.91],[.29,.033,.43],'trim');
   box(g,'Circuito de força no convés',[sign*(2.40-(i===2?.38:0)),.541,-.36+i*.91],[.044,.023,.26],'guide');
  }
  for(let i=0;i<3;i++)box(g,'Luz de serviço de convés',[sign*.74,.555,-.48+i*.63],[.047,.022,.12],'guide');
  for(let i=0;i<3;i++)box(g,'Volumetria lateral da quilha',[sign*(2.94-(i===2?.31:0)),-.34,-.80+i*.96],[.18,.24,.55],'alloy');
 }
 for(let i=0;i<8;i++)box(g,'Marca da pista',[0,.644,-2.75+i*.225],[.014,.014,.107],i%3?'trim':'guide');
 for(const k of [-1,1]){
  for(let i=0;i<2;i++){
   const zz=-.52+i*1.12;
   const pack=plate(g,'Módulo de carga '+(k<0?'E':'D')+(i+1),mirror(k,[[1.33,zz-.43],[2.47,zz-.39],[2.65,zz+.17],[2.43,zz+.44],[1.32,zz+.43]]),.48,'alloy',{y:.56,bevel:.11});
   for(let j=0;j<3;j++)box(g,'Nervura do módulo',[k*(1.55+j*.30),.70+pack.geometry.parameters.options.depth,zz],[.064,.035,.64],j%2?'pearl':'dark');
   const vent=box(g,'Grade de ventilação',[k*2.59,.735,zz],[.08,.12,.54],'dark');vent.rotation.y=k*.13;
   for(let j=0;j<3;j++)box(g,'Aleta lateral',[k*2.505,.73+j*.050,zz],[.17,.012,.40],'trim');
  }
  for(const sign of [-1,1])box(g,'Batente da baia',[k*.66+sign*.29,.62,-2.88],[.14,.29,.89],'alloy');
  box(g,'Teto da baia',[k*.66,.80,-2.88],[.72,.16,.98],'pearl');
  box(g,'Interior da baia',[k*.66,.525,-3.42],[.47,.22,.42],'dark');
  box(g,'Travessa superior da abertura',[k*.66,.723,-3.59],[.59,.074,.095],'alloy');
  box(g,'Rampa de lançamento',[k*.66,.459,-3.555],[.46,.029,.35],'trim');
  for(const side of [-1,1])box(g,'Baliza da boca da baia',[k*.66+side*.256,.70,-3.63],[.027,.13,.039],'guide');
  box(g,'Guia da baia',[k*.66,.54,-3.47],[.32,.039,.04],'guide');
  box(g,'Anel do motor superior',[k*1.19,.515,2.71],[.79,.24,.69],'dark');
  for(let j=0;j<3;j++)box(g,'Aleta de escape superior',[k*1.19-.20+j*.20,.662,2.70],[.064,.06,.46],j===1?'guide':'alloy');
  const motor=box(g,'Motor de popa',[k*1.19,-.13,2.96],[.56,.45,1.07],'alloy');
  box(g,'Bocal de popa',[k*1.19,-.13,motor.position.z+.545],[.37,.17,.09],'guide');
 }
 plate(g,'Ponte de comando',[[-.63,1.16],[.63,1.16],[.73,2.05],[.50,2.39],[-.50,2.39],[-.73,2.05]],.49,'alloy',{y:.53,bevel:.08});
 plate(g,'Segundo nível da ponte',[[-.42,1.22],[.42,1.22],[.55,1.74],[.35,2.04],[-.35,2.04],[-.55,1.74]],.26,'dark',{y:.98,bevel:.06});
 box(g,'Vidraça da ponte',[0,1.227,1.22],[.86,.12,.15],'glass');
 for(const s of [-1,1])box(g,'Janela de navegação lateral',[s*.485,1.13,1.676],[.05,.10,.35],'glass');
 for(const k of [-1,1]){
  box(g,'Antena curta',[k*.36,1.28,1.95],[.038,.38,.047],'trim');
  box(g,'Luz de navegação',[k*.36,1.48,1.95],[.039,.039,.047],'guide');
  for(let i=0;i<4;i++)box(g,'Dissipador traseiro',[k*(.88+i*.135),.24,2.93],[.038,.14,.48],'trim');
 }
 return g;
}
export function sonda(){
 const g=new T.Group();g.name='Sonda Hostil / folha C';g.userData={sheet:'C',nose:[0,0,-1],modelScale:units.SONDA,collisionRadius:.81};
 plate(g,'Quilha da Sonda',[[-.28,-.61],[.28,-.61],[.43,.25],[.24,.72],[-.24,.72],[-.43,.25]],.14,'rust',{y:-.07});
 plate(g,'Armadura da Sonda',[[0,-.89],[.26,-.59],[.49,-.10],[.41,.55],[.20,.68],[-.20,.68],[-.41,.55],[-.49,-.10],[-.26,-.59]],.23,'ruby',{y:.06,bevel:.05});
 for(const k of [-1,1])plate(g,'Aleta de sensor',mirror(k,[[.30,-.27],[.81,-.10],[.72,.43],[.36,.55]]),.095,'rust',{y:.08});
 plate(g,'Lente de varredura',[[0,-.56],[.135,-.33],[.10,-.10],[-.10,-.10],[-.135,-.33]],.07,'coral',{y:.32,bevel:.04});
 return g;
}
export function enemyCraft(id){
 if(id==='sonda')return sonda();
 const def=attacks.find(x=>x.id===id)??attacks[0],g=new T.Group();
 g.name=def.label;g.userData={sheet:'003',nose:[0,0,-1],threat:def.id};
 const bulky=def.layers>=4?1.35:1;
 plate(g,'Quilha da '+def.label,def.body.map(([x,z])=>[x*.84,z*.92]),.17*bulky,'rust',{y:-.115,bevel:.039});
 plate(g,'Carenagem da '+def.label,def.body,.20*bulky,def.bodyTone,{y:.039,bevel:.045});
 for(const k of [-1,1]){
  plate(g,'Asa da '+def.label,mirror(k,def.wing),.105+(def.layers-2)*.045,'rust',{y:.06,bevel:.034});
  const x=Math.abs(def.wing[2][0])*.77;
  box(g,'Canal de propulsão',[k*x,.168,.155],[.07,.025,.32],def.eye);
 }
 for(let n=2;n<def.layers;n++){
   const f=1-(n-1)*.22;
   plate(g,'Convés elevado '+n,def.body.map(([x,z])=>[x*f,z*f]),.121,def.bodyTone,{y:.22+(n-2)*.135,bevel:.052});
 }
 for(const k of [-1,1])plate(g,'Aresta elevada '+def.label,mirror(k,[[.24,-.33],[.33,-.28],[.5,.18],[.41,.28],[.32,.08]]),.035,def.bodyTone,{y:.195+(def.layers-2)*.045,bevel:.013});
 plate(g,'Sensor da '+def.label,[[0,-.72],[.14,-.32],[.09,-.045],[-.09,-.045],[-.14,-.32]],.045,def.eye,{y:.27+(def.layers-2)*.12,bevel:.018});
 return g;
}
export const catalog=Object.freeze({...Object.fromEntries(variants.map(v=>[v.id,()=>jatinho(v)])),cargueiro,sonda});

// Runtime batching only. Source models retain named parts in the workshop/test contract.
export function bakeVessel(source){
 source.updateWorldMatrix(true,true);
 const out=new T.Group(),buckets=new Map();
 out.name=source.name;out.userData={...source.userData};
 source.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
  geo.clearGroups();geo.applyMatrix4(mesh.matrixWorld);
  const list=buckets.get(mesh.material)||[];
  list.push(geo);buckets.set(mesh.material,list);
  mesh.geometry.dispose();
 });
 for(const [mat,list] of buckets){
  const union=mergeGeometries(list,false);
  if(!union){for(const g of list)out.add(new T.Mesh(g,mat));continue;}
  for(const g of list)g.dispose();
  const row=new T.Mesh(union,mat);row.name=mat.name;out.add(row);
 }
 return out;
}
