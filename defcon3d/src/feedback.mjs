import * as T from 'three';
const materials={rupture:0xcf9efa,corridor:0x71e9e9,impact:0xf9dfb2,intercept:0x9bdcff,impactEarth:0xf59883,playerHit:0xefa87c};
const origin=(g,e,p)=>e==='impactEarth'?[4.6,.25,-4.5]:e==='rupture'?[0,.25,-20]:e==='corridor'?[1.5,.25,-10.5]:e==='playerHit'?[p.x,.4,p.z]:e==='intercept'?last(g,p):[g.enemy?.x??p.x,.35,g.enemy?.z??p.z];
const last=(g,p)=>[g.actionSpot?.x??p.x,.34,g.actionSpot?.z??p.z];
export function makeCombatFeedback(scene){
 const group=new T.Group();scene.add(group);
 const geom=new T.SphereGeometry(.04,5,4),glow=new T.TorusGeometry(.5,.013,7,36);
 const sparks=[],rings=[];let serial=0;
 for(let i=0;i<34;i++){
  const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false});
  const part=new T.Mesh(geom,mat);part.visible=false;group.add(part);sparks.push({part,t:0,len:1,x:0,y:0,z:0});
 }
 for(let i=0;i<6;i++){
  const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false});
  const part=new T.Mesh(glow,mat);part.rotation.x=-Math.PI/2;part.visible=false;group.add(part);rings.push({part,t:0,len:1});
 }
 function emit(g,p,list,reduced){
  for(const e of list){
   if(!Object.hasOwn(materials,e))continue;
   const col=materials[e],pos=origin(g,e,p),rank=e==='intercept'||e==='impactEarth'?2:e==='rupture'||e==='corridor'?1:0;
   if(rank){
    const o=rings.find(o=>o.t<=0);if(o){
     o.t=o.len=rank===2?.70:.56;o.part.position.set(...pos);o.part.scale.setScalar(.5);o.part.material.color.setHex(col);o.part.material.opacity=reduced?.29:.65;o.part.visible=true;
    }
   }
   if(reduced)continue;
   for(let i=0;i<(rank===2?13:rank===1?7:3);i++){
    const o=sparks.find(o=>o.t<=0);if(!o)break;
    const a=serial++*2.39996,vel=1.4+(i%7)*.35;
    o.x=Math.cos(a)*vel;o.z=Math.sin(a)*vel;o.y=.24+(i%4)*.33;
    o.t=o.len=.21+(i%4)*.067;o.part.position.set(...pos);o.part.material.color.setHex(col);o.part.material.opacity=.8;o.part.visible=true;
   }
  }
 }
 function advance(dt,reduced){
  for(const o of sparks)if(o.t>0){
   o.t-=dt;o.part.position.x+=o.x*dt;o.part.position.y+=o.y*dt;o.part.position.z+=o.z*dt;o.part.material.opacity=Math.max(0,o.t/o.len)*.8;o.part.visible=o.t>0;
  }
  for(const o of rings)if(o.t>0){
   o.t-=dt;
   o.part.scale.setScalar(reduced?1.2:Math.min(3.6,.50+3.1*(1-o.t/o.len)));
   o.part.material.opacity=Math.max(0,o.t/o.len)*(reduced?.29:.65);o.part.visible=o.t>0;
  }
 }
 return {emit,advance};
}
