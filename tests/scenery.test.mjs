import test from 'node:test';
import assert from 'node:assert/strict';
import {STAR_PLANES, ROCK_PLANES, starTrail} from '../dist/scenery.mjs';
test('background parallax moves nearer layers more than distant layers', () => {
  for (const planes of [STAR_PLANES, ROCK_PLANES]) {
    assert.ok(planes.every((factor, i) => i === 0 || factor > planes[i - 1]));
  }
});
test('star wakes follow camera displacement and get longer in nearer planes', () => {
  const near = starTrail(220, -140, STAR_PLANES.at(-1));
  const middle = starTrail(220, -140, STAR_PLANES.at(-2));
  assert.ok(near.x > middle.x && middle.x > 0);
  assert.ok(near.y < middle.y && middle.y < 0);
  assert.ok(Math.hypot(...Object.values(starTrail(1000, 800, STAR_PLANES.at(-1))).slice(0, 2)) <= 15.0000001);
});
test('no wakes while still, in reduced effects, or when the camera jumps', () => {
  assert.equal(starTrail(0, 0, .1), null);
  assert.equal(starTrail(180, -120, .1, false), null);
  assert.equal(starTrail(2400, 0, .1), null);
  assert.equal(starTrail(NaN, 0, .1), null);
});
import {repeatTile} from '../dist/scenery.mjs';
test('one prebuilt tile reaches all corners with four draws even after a long flight',()=>{
 const draws=[],tile={kind:'star sheet'},w=900,h=600;
 repeatTile({drawImage:(image,...rect)=>{assert.equal(image,tile);draws.push(rect);}},tile,w,h,-360633,829347);
 assert.equal(draws.length,4);
 for(const [x,y] of [[0,0],[w-1,0],[0,h-1],[w-1,h-1]]) assert.ok(draws.some(([l,t,a,b])=>x>=l&&x<l+a&&y>=t&&y<t+b));
});

test('visible quadrants cover viewport exactly at fractional shifts and preserve source scale',()=>{
 const tile={width:378,height:720},w=430,h=820;
 for(const [dx,dy] of [[0,0],[-.52,7.17],[132.7,-819.99],[-360633,829347]]){
  const draws=[];
  repeatTile({drawImage:(img,...rect)=>{assert.equal(img,tile);draws.push(rect);}},tile,w,h,dx,dy);
  assert.ok(draws.length>=1&&draws.length<=4);
  const area=draws.reduce((n,[sx,sy,sw,sh,x,y,dw,dh])=>{
   assert.ok(sx>=0&&sy>=0&&sw>0&&sh>0&&sx+sw<=tile.width+1e-8&&sy+sh<=tile.height+1e-8);
   assert.ok(x>=0&&y>=0&&dw>0&&dh>0&&x+dw<=w+1e-8&&y+dh<=h+1e-8);
   assert.ok(Math.abs(sw/dw-tile.width/w)<1e-8&&Math.abs(sh/dh-tile.height/h)<1e-8);
   return n+dw*dh;
  },0);
  assert.ok(Math.abs(area-w*h)<1e-7);
  for(const [i,a] of draws.entries())for(const b of draws.slice(i+1))assert.ok(Math.min(a[4]+a[6],b[4]+b[6])-Math.max(a[4],b[4])<=1e-8||Math.min(a[5]+a[7],b[5]+b[7])-Math.max(a[5],b[5])<=1e-8);
 }
});
