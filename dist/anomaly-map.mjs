import {Gravity} from './gravity-player.mjs';
import {hash,seeded} from './agents/shared/index.mjs';
export const ANOMALY_CELL=3000;
const fieldKinds=['distortion','vortex','lens'];
export class AnomalyMap{
 constructor(seed='orbital'){
  this.seed=seed;this.discovered=new Set();this.sector=null;this.fields=[];this.pool=new Map();
 }
 get(x,y){
  const key=x+':'+y;
  if(this.pool.has(key))return this.pool.get(key);
  const rnd=seeded(hash(this.seed+':'+key));
  const kind=fieldKinds[Math.min(2,Math.floor(rnd()*3))];
  const x0=x*ANOMALY_CELL+1300+rnd()*400,y0=y*ANOMALY_CELL+1300+rnd()*400;
  let options={x:x0,y:y0,radius:kind==='vortex'?263+rnd()*66:kind==='distortion'?286+rnd()*54:246+rnd()*75,core:kind==='vortex'?26+rnd()*10:0};
  // Keep launch space clear. The first two findings stay well off a straight opening course.
  if(x===0&&y===0){this.pool.set(key,null);return null;}
  if(x===-1&&y===-1)options={...options,x:-1950-rnd()*70,radius:306,core:0,kind:'lens'};
  if(x===0&&y===-1)options={x:520+rnd()*120,y:-1610-rnd()*170,radius:343,core:0,kind:'distortion'};
  if(x===-1&&y===-2)options={x:-1050-rnd()*260,y:-4610-rnd()*220,radius:300,core:30,kind:'vortex'};
  const field=new Gravity(options.kind??kind,{...options,id:key});
  this.pool.set(key,field);return field;
 }
 discover(px,py){
  let nearest=null,distance=900;
  for(const field of this.fields){
   if(this.discovered.has(field.kind))continue;
   const d=Math.hypot(px-field.x,py-field.y);if(d<distance){nearest=field;distance=d;}
  }
  if(nearest)this.discovered.add(nearest.kind);
  return nearest;
 }
 near(px,py){
  const cx=Math.floor(px/ANOMALY_CELL),cy=Math.floor(py/ANOMALY_CELL),key=cx+':'+cy;
  if(this.sector===key)return this.fields;
  this.sector=key;
  const old=this.fields,active=[],keys=new Set();
  for(let x=cx-1;x<=cx+1;x++)for(let y=cy-1;y<=cy+1;y++){
   const f=this.get(x,y);keys.add(x+':'+y);if(f)active.push(f);
  }
  for(const f of old)if(!keys.has(f.id)){f.warned=false;f.inside=false;f.control=1;f.fatal=false;f.neutralized=false;}
  for(const id of this.pool.keys()){if(this.pool.size<=32)break;if(!keys.has(id))this.pool.delete(id);}
  this.fields=active;return active;
 }
}
export const ANOMALY_SIGNAL=Object.freeze({
 distortion:{name:'Distorção',color:'#cfb0ff'}, lens:{name:'Lente',color:'#8feaff'}, vortex:{name:'Buraco negro',color:'#ffbeab'}
});
export function trackAnomaly(fields,pilot,reach=1480){
 let best=null,margin=Infinity;
 for(const field of fields||[]){
  const distance=Math.hypot(pilot.x-field.x,pilot.y-field.y),gap=distance-field.radius;
  if(distance>reach||gap>=margin)continue;
  margin=gap;best={field,distance,inside:gap<0};
 }
 return best;
}
export function mapBendShot(shot,fields,dt){
 for(const f of fields){
  if(f.kind!=='lens')continue;
  const dx=f.x-shot.x,dy=f.y-shot.y,r=f.radius,d2=dx*dx+dy*dy;
  if(d2>=r*r||d2<1)continue;
  const d=Math.sqrt(d2),force=730*(1-d/r)*dt/d;
  shot.vx+=dx*force;shot.vy+=dy*force;
  return;
 }
}
