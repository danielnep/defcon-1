import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');
test('opening and menu identify Backstage Play and keep the creator credit',()=>{
 const html=read('index.html');
 assert.match(html,/BACKSTAGE PLAY \/ COMANDO ORBITAL/);
 assert.match(html,/BACKSTAGE <span>PLAY<\/span>/);
 assert.match(html,/CRIADO POR DANIEL XAVIER/);
 assert.doesNotMatch(html,/XAVIER(?: <span>| )GAMES/);
});
test('briefing is contextual and the campaign signal is not a new overlay',()=>{
 const app=read('app.mjs');
 assert.match(app,/mode-brief/);
 assert.match(app,/flight:'Voe com a Terra ao fundo.*Sem inimigos/);
 assert.match(app,/mode==='campaign'&&!cp&&!game.contactMission/);
 assert.match(app,/missionNotices.tick\(dt,game\?\.state==='playing'/);
 assert.doesNotMatch(app,/missionSignalUntil/);
 assert.equal((read('index.html').match(/id="mission-card"/g)||[]).length,1);
});
