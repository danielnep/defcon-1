import test from 'node:test';
import assert from 'node:assert/strict';
import {spotlightGeometry} from '../dist/spotlight-guide.mjs';
test('spotlight keeps target open and places explanation below or above',()=>{
 const g=spotlightGeometry({left:10,right:100,top:20,bottom:70},390,844,320,200);
 assert.equal(g.left,3);assert.equal(g.top,13);assert.ok(g.y>g.top+g.height);
 const low=spotlightGeometry({left:10,right:100,top:750,bottom:810},390,844,320,200);
 assert.ok(low.y+200<low.top);
});
test('landscape chooses horizontal free space for a tall target',()=>{
 const g=spotlightGeometry({left:623,right:834,top:10,bottom:196},844,390,320,200);
 assert.ok(g.x+320<g.left);
});
