import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const {corridorArms,ruptureFault}=await import(pathToFileURL(resolve(process.env.DEFCON_RUNTIME,'orbital-signals.mjs')));
test('corredor tem braços persistentes; ruptura abre e fecha por uma fenda descontínua',()=>{
 const a=corridorArms(23,1.2),k=ruptureFault(40,.5,1.2);
 assert.equal(a.length,4);assert(a.every(p=>p.length===49));
 assert.equal(k.points.length,8);assert(k.alpha>.95);
 assert.equal(ruptureFault(40,0,0).alpha,0);assert(ruptureFault(40,1,0).alpha<1e-8);
 const ys=k.points.map(p=>p[1]);assert(ys.some((x,i)=>i>0&&x>ys[i-1])&&ys.some((x,i)=>i>0&&x<ys[i-1]));
});
test('movimento reduzido preserva os dois sinais e elimina variação contínua',()=>{
 assert.deepEqual(corridorArms(23,0,true),corridorArms(23,9,true));
 assert.notDeepEqual(corridorArms(23,0,false),corridorArms(23,9,false));
 assert.deepEqual(ruptureFault(42,.55,3,true),ruptureFault(42,.55,8,true));
});
