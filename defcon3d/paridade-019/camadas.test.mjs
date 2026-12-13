import test from 'node:test';import assert from 'node:assert/strict';
const loc=process.env.QA_BUILD||'/tmp/defcon3d-019-runtime';
const {orbitalBackdrop}=await import(loc+'/planet-layer.mjs');
test('Terra em 2D fica perto do centro, desloca menos que camada próxima e não aumenta escala',()=>{
 for(const [w,h] of [[800,360],[390,720],[568,320]]){
  const a=orbitalBackdrop(w,h,{x:0,y:0},5),b=orbitalBackdrop(w,h,{x:300,y:300},5);
  assert.equal(a.earth.r,b.earth.r);assert(a.earth.x>b.earth.x&&a.earth.y>b.earth.y);
  assert(a.earth.x-b.earth.x<300*.085);
  const c=orbitalBackdrop(w,h,{x:1e8,y:1e8},5);
  assert(c.earth.x-c.earth.r>0&&c.earth.y-c.earth.r>0);
 }
});
test('Lua muda de posição, troca camada de oclusão e reduz movimento quando solicitado',()=>{
 const c={x:300,y:80},a=orbitalBackdrop(800,360,c,1),b=orbitalBackdrop(800,360,c,46);
 assert.notDeepEqual(a.moon,b.moon);assert.notEqual(a.moon.behind,b.moon.behind);
 const m=orbitalBackdrop(390,720,c,1,{reduced:true}),n=orbitalBackdrop(390,720,{x:333,y:-999},50,{reduced:true});
 assert.deepEqual(m,n);
});

