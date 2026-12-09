import test from 'node:test';
import assert from 'node:assert/strict';
import {pixelRatio,RenderBudget} from '../dist/render-budget.mjs';
test('pixel budget preserves at least CSS resolution and limits excess supersampling',()=>{
 assert.equal(pixelRatio(390,844,1),1);
 assert.ok(pixelRatio(1920,1080,2)**2*1920*1080<=2400000.001);
 assert.equal(pixelRatio(1920,1080,1,.65),1);
 assert.equal(pixelRatio(390,844,1,.65),1);
 assert.ok(pixelRatio(390,844,2,.65)<pixelRatio(390,844,2,1));
});
test('quality reduces under sustained load and recovers gradually, without simulation input',()=>{
 const b=new RenderBudget();
 for(let i=0;i<450;i++)b.observe(33);
 assert.equal(b.quality,.65);
 for(let i=0;i<359;i++)b.observe(16);
 assert.equal(b.quality,.65);
 b.observe(16);assert.equal(b.quality,.75);
 for(let i=0;i<90;i++)b.observe(500);
 assert.equal(b.quality,.65);
});
test('repeated frame spikes trigger adaptation even when the mean appears smooth',()=>{
 const b=new RenderBudget();
 for(let i=0;i<90;i++)b.observe(i%10===0?34:16);
 assert.equal(b.quality,.88);
 for(let i=0;i<90;i++)b.observe(i===0?34:16);
 assert.equal(b.quality,.88);
});

test('one isolated freeze does not degrade quality, recurring severe stalls do',()=>{
 const b=new RenderBudget();
 for(let i=0;i<90;i++)b.observe(i===30?600:16.7);
 assert.equal(b.quality,1);
 for(let i=0;i<90;i++)b.observe(i%15===0?350:16.7);
 assert.equal(b.quality,.88);
 b.reset();for(let i=0;i<89;i++)b.observe(16.7);
 assert.equal(b.quality,.88);assert.equal(b.frames,89);
});
