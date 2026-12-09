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
test('a rare 310 ms freeze remains visible after hundreds of fast frames until scene change',()=>{
 const d=new LocalPerformance(),meta={w:1366,h:768,sky:'2D'};
 d.setEnabled(true);
 for(let i=0;i<185;i++)d.observe('Voo Livre',i===12?310:i===15?63:16.7,2,7);
 const text=d.text(200,meta);
 assert.match(text,/95% dos quadros ≤ 16,7 ms/);
 assert.match(text,/Intervalo máximo 310,0 ms/);
 assert.match(text,/2 acima de 50 ms/);assert.match(text,/1 acima de 100 ms/);assert.match(text,/1 acima de 250 ms/);assert.match(text,/p99 16,7 ms/);
 for(let i=0;i<20;i++)d.observe('Campanha',17.0,2,7);
 const fresh=d.text(600,meta);
 assert.match(fresh,/Intervalo máximo 17,0 ms/);
 assert.match(fresh,/0 acima de 50 ms/);
});

test('average FPS includes stalled time instead of reporting the median as throughput',()=>{
 const d=new LocalPerformance();d.setEnabled(true);
 for(let i=0;i<100;i++)d.observe('Campanha',i<10?300:16.7,1,2);
 const out=d.text(500,{w:430,h:820,sky:'2D'});
 assert.match(out,/≈ 22 FPS médios/);
 assert.match(out,/p99 300,0 ms/);
});
