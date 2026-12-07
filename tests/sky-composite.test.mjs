import test from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../dist/render.mjs';
import {STAR_PLANES} from '../dist/scenery.mjs';

test('2D composes all star planes once without lowering the main canvas',()=>{
 const compose=[],present=[];
 const ctx={setTransform:(...a)=>compose.push(['transform',...a])};
 const r={sky2d:null,surface:(width,height)=>({width,height,getContext:()=>ctx}),
   starfield:(w,h,limit)=>{assert.deepEqual([w,h,limit],[1280,720,720]);return Array(STAR_PLANES.length).fill({});},
   drawSkyPlanes:(dest,w,h,tiles,wake)=>compose.push(['layers',dest,w,h,tiles.length,wake])};
 const canvas={width:1280,height:720};
 const out={canvas,save(){},restore(){},drawImage:(...a)=>present.push(a)};
 const wake={x:5,y:0,opacity:.3};
 for(let i=0;i<2;i++)Renderer.prototype.fallbackSky.call(r,out,1280,720,wake);
 assert.deepEqual([r.sky2d.canvas.width,r.sky2d.canvas.height],[720,405]);
 assert.equal(present.length,2);
 assert.deepEqual(present[0].slice(1),[0,0,1280,720]);
 assert.deepEqual([canvas.width,canvas.height],[1280,720]);
 assert.deepEqual(compose[1],['layers',ctx,1280,720,5,wake]);
});
