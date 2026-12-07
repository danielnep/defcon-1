import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGpuSky,skySize,softwareWebGL} from '../dist/gpu-sky.mjs';
import {earthFrame} from '../dist/earth.mjs';
test('sky caps resolution without distorting the viewport',()=>{
 assert.deepEqual(skySize(1920,1080,1.5),[960,540]);
 assert.deepEqual(skySize(390,844,2),[444,960]);
 assert.deepEqual(skySize(390,844,1),[390,844]);
});
test('unsupported hardware leaves the separate sky canvas untouched',()=>{
 const canvas={hidden:true,getContext:(name,attributes)=>{assert.equal(name,'webgl');assert.equal(attributes.failIfMajorPerformanceCaveat,true);return null;}};
 assert.equal(createGpuSky(canvas),null);
 assert.equal(canvas.hidden,true);
});
test('Earth indexes its offline rotation atlas across the full cycle',()=>{
 assert.deepEqual(earthFrame(0),{column:0,row:0});
 assert.deepEqual(earthFrame(360/3.8),{column:6,row:7});
 assert.deepEqual(earthFrame(720/3.8),earthFrame(0));
 const manifest=JSON.parse(readFileSync(new URL('../dist/offline-manifest.json',import.meta.url)));
 for(const asset of ['./gpu-sky.mjs','./earth-rotation.webp'])assert.ok(manifest.includes(asset));
});

test('an emulated WebGL context never compiles the sky shader',()=>{
 const lost=[];
 const gl={getExtension:n=>n==='WEBGL_debug_renderer_info'?{UNMASKED_RENDERER_WEBGL:123}:n==='WEBGL_lose_context'?{loseContext:()=>lost.push(true)}:null,
  getParameter:()=> 'ANGLE (Google, SwiftShader Device (Subzero))',createShader:()=>assert.fail('software context compiled')};
 const canvas={getContext:()=>gl,hidden:true,dataset:{}};
 assert.equal(createGpuSky(canvas),null);
 assert.equal(canvas.dataset.renderer,'canvas2d');
 assert.deepEqual(lost,[true]);
 assert.equal(softwareWebGL({...gl,getParameter:()=> 'ANGLE (Intel, Intel Iris Xe Graphics)'}),false);
 assert.equal(softwareWebGL({...gl,getExtension:()=>null}),false);
});
