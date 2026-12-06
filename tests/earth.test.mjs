import test from 'node:test';
import assert from 'node:assert/strict';
import {moonOrbit} from '../dist/earth.mjs';
test('moon follows a tilted orbit and moves behind and in front of Earth',()=>{
 const a=moonOrbit(0,50),b=moonOrbit(34,50),c=moonOrbit(73,50);
 assert.ok(Math.abs(a.x-b.x)>20);
 assert.ok(Math.abs(a.y-b.y)>5);
 assert.notEqual(a.behind,b.behind);
 assert.ok([a,b,c].every(point=>Math.hypot(point.x,point.y)<=97));
});
