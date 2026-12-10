import test from 'node:test';
import assert from 'node:assert/strict';
import {PropulsionFX} from '../dist/propulsion-fx.mjs';
import {ContactBursts} from '../dist/impact-visual.mjs';
import {ShipDestruction} from '../dist/player-implosion.mjs';
import {Renderer} from '../dist/render.mjs';
const trace=()=>{const calls=[];const c=new Proxy({}, {get(t,k){return (...a)=>calls.push([k,...a]);},set(t,k,v){calls.push([k,v]);return true;}});return {calls,c};};
test('F02: exhaust emission and lifetime are invariant under adaptive raster quality',()=>{
 const g=()=>({time:0,state:'playing',player:{x:0,y:0,vx:200,vy:0,angle:0,dashTime:0},enemies:[],escorts:[]});
 const a=g(),b=g(),high=new PropulsionFX(),low=new PropulsionFX();
 for(let i=0;i<120;i++){a.time=b.time=i/60;high.step(a,1);low.step(b,.65);assert.deepEqual(low.particles,high.particles);assert.equal(low.serial,high.serial);}
 assert.ok(high.serial>20);
});
test('F02: impacts and destruction retain all geometry and brightness at reduced raster quality',()=>{
 for(const reduced of [false,true]){
  const draw=quality=>{
   const {calls,c}=trace(),g={time:1,state:'playing'},fx=new ContactBursts(),death=new ShipDestruction();
   const r={c,visible:()=>true,pos:(x,y)=>({x,y}),budget:{quality},glow:(...a)=>calls.push(['glow',...a])};
   for(const material of ['stone','mineral','shatter','metal','shield','hull'])fx.accept(g,{x:0,y:0,nx:1,ny:0,material});
   g.time+=.1;fx.draw(r,g,reduced);
   death.accept({type:'hiveDown',x:0,y:0,blast:{r:100}});
   death.draw(r,g,1/60,reduced);death.items[0].age=.5;death.draw(r,g,1/60,reduced);
   return calls;
  };
  const high=draw(1);assert.ok(high.length>100);assert.deepEqual(draw(.65),high);
 }
});
test('F02: portal layers are controlled by the explicit effects setting, not frame-time adaptation',()=>{
 const draw=(quality,effects)=>{const {calls,c}=trace();const r=Object.assign(Object.create(Renderer.prototype),{c,effects,budget:{quality},portalTexture:{}});r.portal({x:0,y:0},20,.5,1);return calls;};
 assert.equal(draw(1,true).filter(a=>a[0]==='drawImage').length,3);
 assert.deepEqual(draw(.65,true),draw(1,true));assert.deepEqual(draw(.65,false),draw(1,false));
});
