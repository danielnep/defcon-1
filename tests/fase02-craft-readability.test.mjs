import test from 'node:test';
import assert from 'node:assert/strict';
import * as craft from '../dist/craft.mjs';
import {Renderer} from '../dist/render.mjs';
test('F02-14 pilot highlight follows the approved hull and stays visible at all four zoom levels',()=>{
 assert.equal(typeof craft.drawPilotReadability,'function');
 for(const kind of ['player','lancer','cyclone','bastion'])for(const zoom of [.55,.83,1,1.25]){
  const calls=[],c=new Proxy({}, {get(t,k){return (...a)=>calls.push([k,...a]);},set(t,k,v){calls.push([k,v]);return true;}});
  const before=JSON.stringify(craft.deltaOutline(kind));craft.drawPilotReadability(c,14,kind,zoom,'arco');
  assert.equal(JSON.stringify(craft.deltaOutline(kind)),before);
  assert.ok(calls.some(a=>a[0]==='lineWidth'&&a[1]*zoom>=1));
  assert.ok(calls.some(a=>a[0]==='stroke'));
  assert.ok(!calls.some(a=>a[0]==='arc'),'no permanent shield ring');
  assert.equal(calls.filter(a=>a[0]==='save').length,calls.filter(a=>a[0]==='restore').length);
 }
});
test('F02-15 four Earth wings use their own ship geometry and nozzle anchors',()=>{
 const calls=[],c=new Proxy({}, {get(){return ()=>{};},set(){return true;}});
 const r=Object.assign(Object.create(Renderer.prototype),{c,w:430,h:820,camera:{x:0,y:0,zoom:.55},glow(){},exhaust(...a){calls.push(['exhaust',...a]);},ship(...a){calls.push(['ship',...a.slice(1)]);}});
 const wings=Array.from({length:4},(_,slot)=>({x:slot*20,y:40,slot,angle:0,launchAt:0,mission:'Defesa',assignment:'guard'}));
 r.drawDefenseWings({time:20,orbitalDock:{wings}});
 assert.equal(calls.filter(a=>a[0]==='ship').length,4);
 assert.ok(calls.filter(a=>a[0]==='ship').every(a=>a[2]==='earth-wing'));
 assert.ok(calls.filter(a=>a[0]==='exhaust').every(a=>a[4]==='earth-wing'));
 assert.notDeepEqual(craft.supportOutline('earth-wing'),craft.deltaOutline('player'));
 assert.equal(new Set(['earth-wing','interceptor','guardian'].map(k=>JSON.stringify(craft.supportOutline(k)))).size,3);
 for(const side of [-1,1])assert.ok(craft.aftNozzle('earth-wing',12,side)[0]<0);
});
