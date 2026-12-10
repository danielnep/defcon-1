import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {contactFocus,contactThreat} from '../dist/contact-mission.mjs';
function make(){return new Game({orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});}
test('a abertura tem uma ação de cada vez, com condição e progresso explícitos',()=>{
 const g=make();const m=g.contactMission;
 assert.equal(contactFocus(g).key,'launch');
 g.stageTime=2;assert.equal(contactFocus(g).key,'protect');
 m.sent=1;m.raiders=[{id:'one',x:g.orbitalDock.x+10,y:g.orbitalDock.y-60,hp:8,warning:0}];
 const f=contactFocus(g);assert.equal(f.key,'intercept');assert.match(f.detail,/1 hostil/);
 assert.equal(f.wave,'1/1');
 g.player.x=2000;assert.equal(contactFocus(g).key,'return');
 g.player.x=0;m.raiders[0].dead=true;m.lastClearAt=g.time;
 assert.equal(contactFocus(g).key,'reforming');m.withdrawAt=g.time;
 assert.equal(contactFocus(g).key,'withdraw');
});
test('radar destaca um invasor real que ameaça o cargueiro, não um morto nem outra nave',()=>{
 const g=make();const d=g.orbitalDock;const m=g.contactMission;
 const closest={id:1,x:d.x+90,y:d.y-20,hp:8,warning:0};
 const phantom={id:2,x:d.x+1,y:d.y-10,hp:8,dead:true,warning:0};
 const far={id:3,x:d.x-400,y:d.y-40,hp:8,warning:0};
 m.raiders=[closest,phantom,far];assert.equal(contactThreat(g),closest);
 closest.dead=true;assert.equal(contactThreat(g),far);
 far.hp=0;assert.equal(contactThreat(g),null);
 assert.equal(contactThreat(new Game({mode:'flight'})),null);
});
