import test from 'node:test';
import assert from 'node:assert/strict';
import {RockFragments} from '../dist/rock-fragments.mjs';
const event={type:'rock:break',rockId:'field:0:1',x:100,y:200,r:30,nx:1,ny:0};
test('rock break emits eight short-lived fragments exactly once, with no smoke',()=>{
 const f=new RockFragments();assert.equal(f.accept({...event,type:'rock:impact'}),false);
 assert.equal(f.accept(event),true);assert.equal(f.accept(event),false);
 assert.equal(f.items.length,8);assert.ok(f.items.every(p=>p.kind==='debris'&&p.life<.5));
 const before=f.items[0].x;f.step(.1);assert.ok(f.items[0].x>before);f.step(.5);assert.equal(f.items.length,0);assert.equal(f.accept(event),false);
 f.reset();assert.equal(f.accept(event),true);
});
test('many breaks have a bounded presentation budget',()=>{
 const f=new RockFragments();for(let i=0;i<100;i++)f.accept({...event,rockId:String(i)});
 assert.equal(f.items.length,64);
});
