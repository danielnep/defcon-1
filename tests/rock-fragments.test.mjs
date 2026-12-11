import test from 'node:test';
import assert from 'node:assert/strict';
import {RockFragments,rockFragmentScale} from '../dist/rock-fragments.mjs';
const event={type:'rock:break',rockId:'field:0:1',x:100,y:200,r:30,nx:1,ny:0};
test('rock break emits short-lived angular fragments exactly once, with no smoke',()=>{
 const f=new RockFragments();assert.equal(f.accept({...event,type:'rock:impact'}),false);
 assert.equal(f.accept(event),true);assert.equal(f.accept(event),false);
 assert.equal(f.items.length,8);assert.ok(f.items.every(p=>p.kind==='asteroid-fragment'&&p.life>=.64&&p.life<.90));
 const [,x,z,a]=[0,f.items[0].x,f.items[0].z,f.items[0].angle];f.step(.1);
 assert.notEqual(f.items[0].x,x);assert.notEqual(f.items[0].z,z);assert.notEqual(f.items[0].angle,a);
 f.step(.85);assert.equal(f.items.length,0);assert.equal(f.accept(event),false);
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
test('estilhaços saem sem sobrepor o casco e ricocheteiam em um encontro rápido',()=>{
 const cloud=new RockFragments(),ship={x:-15,y:0,vx:0,vy:0,r:12};
 cloud.accept({type:'rock:break',rockId:'slow',x:0,y:0,r:36,hullX:ship.x,hullY:ship.y,hullR:ship.r,hullVx:0,hullVy:0});
 const clear=f=>Math.hypot(f.x-ship.x,f.y-ship.y)>ship.r+f.r;
 assert.ok(cloud.items.every(clear));
 cloud.items=[{x:-40,y:0,vx:900,vy:47,r:3,life:.5,z:0,vz:0,angle:0,spin:0}];
 cloud.step(.055,[ship]);const f=cloud.items[0];
 assert.ok(f.vx<0&&f.vy>0&&clear(f));
});
test('casco em movimento transfere impulso para o estilhaço sem sobreposição',()=>{
 const cloud=new RockFragments(),moving={x:13,y:0,vx:600,vy:0,r:12};
 cloud.items=[{x:7,y:0,vx:0,vy:0,r:3,life:.5,z:0,vz:0,angle:0,spin:0}];
 cloud.step(.05,[moving]);const f=cloud.items[0];
 assert.ok(f.vx>600);
 assert.ok(f.x>moving.x+moving.r+f.r);
});
test('both depth bands preserve full adaptive effects and manual effects preference',async()=>{
 const {Renderer}=await import('../dist/render.mjs');
 const cloud=new RockFragments();cloud.accept({...event,r:40});const before=structuredClone(cloud.items),drawn=[];
 const r={rockFragments:cloud,effects:true,budget:{quality:.65},particle:f=>drawn.push(f)};
 Renderer.prototype.drawRockFragmentLayer.call(r,'far');assert.equal(drawn.length,6);assert.ok(drawn.every(f=>f.layer==='far'));
 Renderer.prototype.drawRockFragmentLayer.call(r,'near');assert.equal(drawn.length,12);assert.deepEqual(cloud.items,before);
 r.effects=false;drawn.length=0;
 for(const layer of ['far','near'])Renderer.prototype.drawRockFragmentLayer.call(r,layer);
 assert.equal(drawn.length,cloud.items.filter(f=>f.r>=2.5).length);
});
