import test from 'node:test';
import assert from 'node:assert/strict';
import {RockFragments,rockFragmentScale} from '../dist/rock-fragments.mjs';
const event={type:'rock:break',rockId:'field:0:1',x:100,y:200,r:30,nx:1,ny:0};
test('rock break emits short-lived angular fragments exactly once, with no smoke',()=>{
 const f=new RockFragments();assert.equal(f.accept({...event,type:'rock:impact'}),false);
 assert.equal(f.accept(event),true);assert.equal(f.accept(event),false);
 assert.equal(f.items.length,8);assert.ok(f.items.every(p=>p.kind==='asteroid-fragment'&&p.life<.5));
 const [,x,z,a]=[0,f.items[0].x,f.items[0].z,f.items[0].angle];f.step(.1);
 assert.notEqual(f.items[0].x,x);assert.notEqual(f.items[0].z,z);assert.notEqual(f.items[0].angle,a);
 f.step(.5);assert.equal(f.items.length,0);assert.equal(f.accept(event),false);
 f.reset();assert.equal(f.accept(event),true);
});
test('large rocks scatter large and small fragments around the full circle with two depth bands',()=>{
 const f=new RockFragments();f.accept({...event,r:40});assert.equal(f.items.length,12);
 assert.equal(new Set(f.items.map(item=>`${Math.sign(item.vx)}:${Math.sign(item.vy)}`)).size,4);
 assert.deepEqual([...new Set(f.items.map(item=>item.layer))],['near','far']);
 assert.ok(Math.max(...f.items.map(x=>x.r))>2*Math.min(...f.items.map(x=>x.r)));
 assert.ok(rockFragmentScale(-42)>1 && rockFragmentScale(65)<1);
 const other=new RockFragments();other.accept({...event,rockId:'other',r:40});
 assert.notEqual(f.items[0].angle,other.items[0].angle);
});
test('many breaks have a bounded presentation budget',()=>{
 const f=new RockFragments();for(let i=0;i<600;i++)f.accept({...event,rockId:String(i)});
 assert.equal(f.items.length,64);assert.ok(f.seen.size<=384);
});
