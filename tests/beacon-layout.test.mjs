import test from 'node:test';
import assert from 'node:assert/strict';
import {placeRewardBeacons} from '../dist/beacon-layout.mjs';
const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
test('three close offscreen rewards get distinct readable boxes on portrait, landscape and desktop',()=>{
 for(const [w,h] of [[390,844],[430,820],[844,390],[1280,720]]){
  for(const x of [27,w/2,w-27])for(const y of [245,h-95]){
   const items=['ESCUDO','PLASMA','TECNOLOGIA'].map((label,i)=>({x:x+i*.1,y,a:-1.57,label,id:i}));
   const result=placeRewardBeacons(items,w,h);assert.equal(result.length,3,JSON.stringify({w,h,x,y,result}));
   for(let i=0;i<result.length;i++){const a=result[i];assert.equal(a.id,i);assert.equal(a.a,items[i].a);assert.ok(a.rect.left>=0&&a.rect.right<=w&&a.rect.top>=0&&a.rect.bottom<=h);for(let j=0;j<i;j++)assert.ok(!overlaps(a.rect,result[j].rect));}
  }
 }
});
test('isolated item keeps original location and tiny screens retain highest priority',()=>{
 const item={x:180,y:320,label:'ESCUDO',a:0};
 const [single]=placeRewardBeacons([item],430,820);assert.equal(single.x,item.x);assert.equal(single.y,item.y);
 const list=placeRewardBeacons([item,{...item,label:'PLASMA'}],65,120);
 assert.equal(list.length,1);assert.equal(list[0].label,'ESCUDO');
});
