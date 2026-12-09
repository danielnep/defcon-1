import test from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../dist/render.mjs';
const resize=Renderer.prototype.resize;
function fixture(){
 const tiles=[{id:1}],r={w:430,h:820,deviceDpr:1,starTiles:tiles,sky2dTiles:tiles,backdrop:{},sky2d:{},budget:{reset(){r.resets++;}},resets:0,applies:0,applyRenderBudget(){this.applies++;}};
 return {r,tiles};
}
test('identical resize preserves textures and the current frame budget',()=>{
 const {r,tiles}=fixture(),base=r.backdrop;
 for(let i=0;i<30;i++)assert.equal(resize.call(r,430,820,1),false);
 assert.equal(r.starTiles,tiles);assert.equal(r.sky2dTiles,tiles);assert.equal(r.backdrop,base);assert.equal(r.resets,0);assert.equal(r.applies,0);
});
test('real geometry changes invalidate textures, DPR-only changes retain CSS-space art',()=>{
 const {r,tiles}=fixture();
 assert.equal(resize.call(r,430,820,2),true);assert.equal(r.starTiles,tiles);assert.equal(r.resets,1);
 assert.equal(resize.call(r,820,430,2),true);assert.equal(r.starTiles,null);assert.equal(r.sky2dTiles,null);assert.equal(r.backdrop,null);assert.equal(r.applies,2);
 assert.equal(resize.call(r,820,430,2),false);
});
test('initial sizing applies even when viewport matches constructor defaults',()=>{
 const {r}=fixture();delete r.deviceDpr;assert.equal(resize.call(r,430,820,1),true);assert.equal(r.applies,1);
});
test('real Renderer initializes a default HTML canvas even at the default CSS viewport',()=>{
 const ctx={createRadialGradient(){return{addColorStop(){}}},fillRect(){},createLinearGradient(){return{addColorStop(){}}},beginPath(){},arc(){},fill(){},stroke(){},moveTo(){},lineTo(){},closePath(){},save(){},restore(){},translate(){},rotate(){},scale(){},ellipse(){},clip(){},quadraticCurveTo(){},bezierCurveTo(){},clearRect(){},setTransform(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){}};
 const canvas={width:300,height:150,getContext(){return ctx}};
 const r=new Renderer(canvas,{createCanvas:()=>null});
 assert.equal(r.resize(430,820,1),true);
 assert.equal(canvas.width,430);assert.equal(canvas.height,820);
 assert.equal(r.resize(430,820,1),false);
});
