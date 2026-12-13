import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {catalog} from '../src/meshes.mjs';
function stats(factory){
 const g=factory(),size=new T.Box3().setFromObject(g).getSize(new T.Vector3());const names=[];let faces=0;
 g.traverse(o=>{if(!o.isMesh)return;names.push(o.name);const p=o.geometry.getAttribute('position');const n=o.geometry.getAttribute('normal');assert(p.count>=3);assert(n.count===p.count);assert(p.array.every(Number.isFinite));faces+=(o.geometry.index?.count??p.count)/3;});
 return {g,size,names,faces};
}
test('três modelos autorais têm geometria tridimensional e escala coerente com as folhas A–C',()=>{
 const a=stats(catalog.vanguarda),b=stats(catalog.cargueiro),c=stats(catalog.sonda);
 assert(a.size.x>1&&a.size.y>.35&&a.size.z>2);
 assert(b.size.z>a.size.z*2.5&&b.size.y>1.2);
 assert(c.size.x<a.size.x*1.4&&c.size.z<a.size.z);
 const axes=[a,b,c].map(v=>v.g.userData.nose.join());assert.deepEqual(axes,['0,0,-1','0,0,-1','0,0,-1']);
 assert.deepEqual([a.g.userData.sheet,b.g.userData.sheet,c.g.userData.sheet],['002','B','C']);
 for(const x of [a,b,c])assert(x.faces>100&&x.faces<9000);
});
test('o cargueiro tem portas escavadas em dois conjuntos, quatro módulos e dois motores na popa',()=>{
 const b=stats(catalog.cargueiro);
 const count=(q)=>b.names.filter(e=>e.startsWith(q)).length;
 assert.equal(count('Módulo de carga'),4);assert.equal(count('Teto da baia'),2);assert.equal(count('Interior da baia'),2);assert.equal(count('Motor de popa'),2);assert.equal(count('Baliza da boca da baia'),4);assert.equal(count('Segundo nível da ponte'),1);assert.equal(count('Volumetria lateral da quilha'),6);
 const bay=b.g.children.find(o=>o.name==='Interior da baia'),engine=b.g.children.find(o=>o.name==='Motor de popa');
 assert(bay.position.z<-3&&engine.position.z>2.5&&engine.position.z>bay.position.z);
});
import {variants,template} from '../src/jatinho-perfil.mjs';
test('prancha de dez jatinhos 1:1 vira dez malhas válidas, não dez nomes para a mesma forma',()=>{
 assert.equal(variants.length,10);assert.equal(new Set(variants.map(v=>v.id)).size,10);
 const poses=new Set();
 for(const v of variants){
  const t=template(v),base=stats(catalog[v.id]);
  assert(Math.abs(v.span/v.length-1)<.04);assert(Math.abs(base.size.x/base.size.z-1)<.10);
  assert(base.names.includes('Cabine de ônibus espacial'));assert(base.names.includes('Estabilizador de cauda'));
  poses.add(JSON.stringify(t.wingR));
 }
 assert(poses.size>=8);
});
import {bakeVessel} from '../src/meshes.mjs';
test('lote por material reduz chamadas sem alterar o tamanho das naves nem perder triângulos',()=>{
 const create=catalog.cargueiro,raw=create(),merged=bakeVessel(create());
 const size=m=>new T.Box3().setFromObject(m).getSize(new T.Vector3()).toArray();
 const count=m=>{let c=0;m.traverse(o=>{if(o.isMesh)c+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});return c;};
 assert(merged.children.length<=7);
 assert(count(raw)===count(merged));
 size(raw).forEach((v,i)=>assert(Math.abs(v-size(merged)[i])<.001));
});
import {paintFighter} from '../src/meshes.mjs';
test('pintura muda só material de caça, não o volume nem a Base',()=>{
 const ship=catalog.vanguarda(),bounds=new T.Box3().setFromObject(ship).getSize(new T.Vector3()).toArray();
 paintFighter(ship,'vigilia');
 assert(ship.children.some(x=>x.material.name==='Pintura Vigília'));
 assert.deepEqual(new T.Box3().setFromObject(ship).getSize(new T.Vector3()).toArray(),bounds);
 const base=catalog.cargueiro();paintFighter(base,'vigilia');assert(!base.children.some(x=>x.material.name==='Pintura Vigília'));
});
