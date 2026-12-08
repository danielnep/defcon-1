import test from 'node:test';
import assert from 'node:assert/strict';
import * as solar from '../dist/solar.mjs';
test('Lua has the measured size, elliptical orbit and real front/back ordering',()=>{
 assert.equal(typeof solar.surveyMoons,'function');
 const moon=seconds=>solar.surveyMoons('Terra',seconds,42)[0];
 const a=moon(0),b=moon(27.322/2),c=moon(27.322);
 assert.equal(a.name,'Lua');assert.ok(Math.abs(a.radius/42-3475/12756)<1e-12);
 assert.ok(Math.hypot(a.x-c.x,a.y-c.y)<1e-8);
 assert.notDeepEqual([a.x,a.y],[b.x,b.y]);
 assert.notEqual(a.behind,b.behind);assert.ok(Math.abs(a.x)>0&&Math.abs(a.y)>0);
 assert.deepEqual(solar.surveyMoons('Mercúrio',0,42),[]);
 assert.deepEqual(solar.surveyMoons('Vênus',0,42),[]);
});
test('the principal moons stay assigned to each parent and preserve size ratios',()=>{
 const sets=[['Marte',['Fobos','Deimos']],['Júpiter',['Io','Europa','Ganímedes','Calisto']],
 ['Saturno',['Encélado','Titã']],['Urano',['Miranda','Titânia','Oberon']],['Netuno',['Tritão']]];
 for(const [planet,names] of sets){
  const m=solar.surveyMoons(planet,1.2,60);
  assert.deepEqual(m.map(x=>x.name),names);
  assert.ok(m.every(x=>x.radius>0&&x.radius<60&&Number.isFinite(x.x+x.y)));
 }
 const [phobos,deimos]=solar.surveyMoons('Marte',0,60);
 assert.ok(phobos.radius>deimos.radius);
 assert.ok(solar.surveyMoons('Júpiter',0,60)[2].radius>solar.surveyMoons('Júpiter',0,60)[1].radius);
});
