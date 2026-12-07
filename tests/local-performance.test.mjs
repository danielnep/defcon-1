import test from 'node:test';
import assert from 'node:assert/strict';
import {LocalPerformance} from '../dist/local-performance.mjs';
test('stats are off by default, bounded, keep freezes and reset when entering a new scene',()=>{
 const d=new LocalPerformance(),meta={w:1366,h:768,sky:'2D'};
 d.observe('Menu',99,0,90);assert.equal(d.text(200,meta),null);
 d.setEnabled(true);
 for(let i=0;i<300;i++)d.observe('Hangar',i>290?310:16.7,2,7);
 assert.equal(d.samples.length,160);
 let out=d.text(300,meta);
 assert.match(out,/Hangar/);assert.match(out,/310,0 ms/);
 assert.equal(d.text(430,meta),null);
 d.observe('Combate',28,3,14);out=d.text(700,meta);
 assert.match(out,/medindo os primeiros/);assert.match(out,/Combate/);
 d.setEnabled(false);assert.equal(d.text(900,meta),null);
});
