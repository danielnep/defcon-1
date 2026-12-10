import test from 'node:test';
import assert from 'node:assert/strict';
import {MissionNotices} from '../dist/mission-notices.mjs';
test('mission radio preserves ordering and readable duration without overwrite',()=>{
 const q=new MissionNotices();
 q.enqueue({id:'rebuild',title:'Reconstrução',copy:'Proteja a baia durante o reparo.'});
 assert.equal(q.enqueue({id:'rebuild',title:'Reconstrução'}),false);
 q.enqueue({id:'messenger',title:'Mensageiro'});
 const {notice,started}=q.tick(0);
 assert.equal(started,true);assert.equal(notice.key,'rebuild');
 assert.equal(q.tick(2).notice.key,'rebuild');
 assert.equal(q.hasCompleted('rebuild'),false);
 assert.equal(q.tick(notice.remaining+.01).notice.key,'messenger');
 assert.equal(q.hasCompleted('rebuild'),true);
});
test('pause and hidden document do not consume reading time; new run clears old events',()=>{
 const q=new MissionNotices();q.enqueue({id:'first',title:'Primeiro aviso'});q.enqueue({id:'next',title:'Próximo'});
 const r=q.tick(0).notice.remaining;
 assert.equal(q.tick(60,false).notice,null);assert.equal(q.tick(0,true).notice.remaining,r);
 q.reset();assert.equal(q.tick(0).notice,null);assert.equal(q.hasCompleted('first'),false);
});

import {Game} from '../dist/engine.mjs';
import {updateContactSorties} from '../dist/contact-mission.mjs';
import {updateIntercept} from '../dist/intercept-mission.mjs';
import {stepSiege} from '../dist/siege-mission.mjs';
const gated=stage=>{
 const g=new Game({stage,orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random:()=>.51});
 const q=new MissionNotices();g.missionNoticeReady=(id,notice)=>q.before(id,notice);return {g,q};
};
function finish(q,id){
 const first=q.tick(0);assert.equal(first.notice.key,id);
 assert.equal(q.tick(100,false).notice,null);
 assert.equal(q.hasCompleted(id),false);
 q.tick(first.notice.remaining+.01);assert.equal(q.hasCompleted(id),true);
}
test('first attack, courier and siege patrol wait for their displayed warning, once per event',()=>{
 let {g,q}=gated(0);g.stageTime=5;updateContactSorties(g);assert.equal(g.contactMission.sent,0);
 finish(q,'contact:sortie:0');updateContactSorties(g);assert.equal(g.contactMission.sent,1);
 ({g,q}=gated(1));assert.equal(g.campaignScreen,null);g.stageTime=3;updateIntercept(g);assert.equal(g.interceptMission.courier,null);
 finish(q,'intercept:courier');updateIntercept(g);assert.ok(g.interceptMission.courier);
 ({g,q}=gated(2));g.stageTime=1;stepSiege(g);assert.equal(g.siegeMission.patrols,0);
 finish(q,'siege:patrol:0');stepSiege(g);assert.equal(g.siegeMission.patrols,1);
});
test('final guard and boss have separate advance warnings; no artificial progress',()=>{
 const {g,q}=gated(4);g.stageTime=2;g.advanceCampaignScreen();assert.equal(g.campaignScreen.launched,false);
 finish(q,'screen:4');g.advanceCampaignScreen();assert.equal(g.campaignScreen.launched,true);assert.equal(g.boss,null);
 for(const e of g.campaignScreen.guards)e.dead=true;
 g.advanceCampaignScreen();assert.equal(g.boss,null);
 finish(q,'core:boss');g.advanceCampaignScreen();assert.ok(g.boss);
});
