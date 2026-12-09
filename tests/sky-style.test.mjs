import test from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../dist/render.mjs';
import {drawSideSun} from '../dist/solar.mjs';
import {visualSettings} from '../dist/orbital-style.mjs';
test('more cached luminous stars by default while keeping custom density',()=>{
 assert.equal(visualSettings().stars,52);
 assert.equal(visualSettings({stars:11}).stars,11);
 const colors=[],radii=[],a=[],asteroidPaint=[];
 const c={drawImage(...args){asteroidPaint.push(args)},beginPath(){},arc(x,y,r){radii.push(r)},fill(){colors.push(this.fillStyle);a.push(this.globalAlpha)}};
 const r={rocks:[{id:'baked-rock'}],darkRock:source=>source,visual:{stars:100},surface:()=>({getContext:()=>c}),stars:Array.from({length:12},(_,i)=>({x:.05+i/15,y:.50,r:1,layer:i%5,alpha:.22+(i%4)*.14}))};
 assert.equal(Renderer.prototype.starfield.call(r,1366,768).length,5);
 assert.ok(new Set(colors).size>=6);assert.ok(radii.every(r=>r<3));
 assert.ok(a.some(v=>v>=.70));assert.equal(asteroidPaint.length,20);
});
test('solar veil never paints a light source or a full-screen overlay',()=>{
 const fills=[],gradients=[],stops=[];
 const c={save(){},restore(){},translate(){},rotate(){},beginPath(){},moveTo(){},bezierCurveTo(){},closePath(){},fill(){fills.push('ribbon')},fillRect(){fills.push('rect')},createRadialGradient(){throw Error('no solar disk or bright radial wash')},
 createLinearGradient(...args){gradients.push(args);return {addColorStop(at,rgba){stops.push([at,rgba])}}}};
 drawSideSun(c,1366,768);
 assert.deepEqual(fills,['ribbon','ribbon','ribbon']);
 assert.ok(gradients.every(g=>g[2]<=1366*.60));
 assert.ok(stops.every(([,v])=>/^#[0-9a-f]{8}$/i.test(v)&&parseInt(v.slice(-2),16)<=30));
});
