import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {dockLaunchPoint} from '../dist/capital-mesh.mjs';
import {updateDock} from '../dist/orbital-defense.mjs';
import {openingNotice} from '../dist/mission-notices.mjs';
test('a campanha reformulada decola da Base Orbital sem reativar o resgate clássico',()=>{
 const g=new Game({reform:true,mode:'campaign',manualFlight:true});
 assert.equal(g.contactMission,null);
 assert.equal(g.flightAwaiting,'launch');
 const origin=dockLaunchPoint(g.orbitalDock);
 assert.equal(g.player.x,origin.x);assert.equal(g.player.y,origin.y);
});
test('a base lança as alas de ataque e defesa por saídas distintas',()=>{
 const g=new Game({reform:true,mode:'campaign'});
 g.player.y=-2100;
 for(const t of [5,16]){g.stageTime=t;g.time=t;updateDock(g,1/60);}
 const d=g.orbitalDock;assert.equal(d.wings.length,2);
 assert.deepEqual(d.wings.map(w=>w.assignment),['guard','strike']);
 d.wings.forEach((w,i)=>{const p=dockLaunchPoint(d,i);assert.equal(w.launchX,p.x);assert.equal(w.launchY,p.y);});
 assert.match(openingNotice.title,/Base Orbital/);
 assert.match(openingNotice.copy,/primeiro intruso atacou.*Origem desconhecida/);
});
