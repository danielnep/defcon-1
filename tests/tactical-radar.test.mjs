import test from 'node:test';
import assert from 'node:assert/strict';
import {radarContacts,radarObjectiveText,radarFrame} from '../dist/tactical-radar.mjs';
const pilot={x:0,y:0,angle:0};
test('live radar works without a dock, excludes dead contacts and groups squads',()=>{
 const g={player:pilot,enemies:[{x:100,y:0,hp:5},{x:5,y:0,hp:0},{x:60,y:0,hp:5,squad:{id:1}},{x:80,y:0,hp:5,squad:{id:1}}],escorts:[]};
 const contacts=radarContacts(g);
 assert.equal(contacts.length,2);const squad=contacts.find(c=>c.kind==='squad');assert.equal(squad.count,2);assert.equal(squad.body.x,70);
});
test('objective range and offscreen projection use actual relative position',()=>{
 assert.equal(radarObjectiveText(pilot,{x:1800,y:0}),'ALVO 1800 u · FORA');
 const q=radarFrame({x:3000,y:0},pilot,320,220);assert.equal(q.out,true);assert.equal(q.x,253);assert.equal(q.y,110);
});
