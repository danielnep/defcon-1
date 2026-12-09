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
