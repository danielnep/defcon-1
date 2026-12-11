// Smoke test of DOM event wiring and persistence without browser/layout emulation.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Game} from '../dist/engine.mjs';
import {GameAudio} from '../dist/audio.mjs';
import {damageDock} from '../dist/orbital-defense.mjs';
import {RockFragments} from '../dist/rock-fragments.mjs';
const acceptRock=RockFragments.prototype.accept;let rockCalls=0,rockAccepted=0;RockFragments.prototype.accept=function(e){rockCalls++;const accepted=acceptRock.call(this,e);if(accepted)rockAccepted++;return accepted;};
const actualEffect=GameAudio.prototype.effect;let shotDispatches=0;const destructionCues=[];
GameAudio.prototype.effect=function(type,event){if(type==='shot')shotDispatches++;if(['kill','dockOffline'].includes(type))destructionCues.push([type,event?.enemyType]);return actualEffect.call(this,type,event);};
let activeGame;const originalUpdate=Game.prototype.update;Game.prototype.update=function(dt){activeGame=this;return originalUpdate.call(this,dt);};
const elements=new Map(),noop=()=>{},ctx=new Proxy({measureText:text=>({width:String(text).length*6})}, {get:(o,k)=>k.startsWith('create')?()=>({addColorStop:noop}):o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
class Element{
 constructor(id='',attrs=''){this.id=id;this.width=Number(attrs.match(/width="(\d+)"/)?.[1])||320;this.height=Number(attrs.match(/height="(\d+)"/)?.[1])||220;this.style={};this.textContent='';this.value='';this.disabled=/\sdisabled(?:\s|>|$)/.test(attrs);this.handlers={};this.dataset={};for(const [,key,value]of attrs.matchAll(/data-([\w-]+)="([^"]*)"/g))this.dataset[key]=value;const match=attrs.match(/class="([^"]*)"/);this.classes=new Set(match?match[1].split(' '):[]);this.classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k),toggle:(k,value)=>{if(value===undefined)value=!this.classes.has(k);value?this.classes.add(k):this.classes.delete(k);},contains:k=>this.classes.has(k)};this.children=[];this.firstElementChild={style:{}};}
 set innerHTML(text){this.html=text;this.children=[];for(const m of text.matchAll(/<(button|select|canvas|input|p)\b([^>]*)>/g)){const id=m[2].match(/id="([^"]+)"/)?.[1]||'',e=new Element(id,m[2]);this.children.push(e);if(id)elements.set(id,e);}}
 get innerHTML(){return this.html;}
 setAttribute(){}focus(){document.activeElement=this;}addEventListener(k,fn){this.handlers[k]=fn;}setPointerCapture(){}getContext(){return ctx;}
 querySelectorAll(selector){let list=this.id==='modal'?[elements.get('modal-close'),...elements.get('modal-content').children]:this.children;if(selector==='[data-perk]')return list.filter(e=>e.dataset.perk);if(selector==='[data-lesson]')return list.filter(e=>e.dataset.lesson);if(selector==='[data-buy]')return list.filter(e=>e.dataset.buy);if(selector==='[data-ship]')return list.filter(e=>e.dataset.ship);return list.filter(e=>!e.disabled&&!e.classes.has('hidden'));}
 querySelector(s){if(s==='small'||s==='.cooldown'){if(!this[s])this[s]=new Element();return this[s];}return this.querySelectorAll(s)[0];}
}
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');for(const m of html.matchAll(/<\w+\b([^>]*\bid="([^"]+)"[^>]*)>/g))elements.set(m[2],new Element(m[2],m[1]));
const callbacks=new Map(),cache=new Map();let now=0,nextFrame;
Object.assign(globalThis,{document:{querySelector:s=>s.startsWith('#')?elements.get(s.slice(1))??null:null,getElementById:id=>{if(!elements.has(id))throw Error('Missing element: '+id);return elements.get(id);},activeElement:null,addEventListener:(k,fn)=>callbacks.set(k,fn),documentElement:{}},window:{addEventListener:(k,fn)=>callbacks.set(k,fn)},localStorage:{getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v)},innerWidth:430,innerHeight:820,devicePixelRatio:1,matchMedia:()=>({matches:true}),requestAnimationFrame:fn=>nextFrame=fn,performance:{now:()=>now}});
Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});
await import('../dist/app.mjs');
const click=id=>{const e=elements.get(id);assert.ok(e?.onclick,`Handler present for ${id}`);e.onclick();};
const advance=(frames=1,autoLessons=true)=>{for(let i=0;i<frames;i++){now+=1000/60;nextFrame(now);if(autoLessons){let guard=0;while(elements.get('modal').dataset.kind==='lesson'&&!elements.get('modal').classes.has('hidden')&&guard++<30)click('lesson-go');}}};
const saved=()=>JSON.parse(cache.get('defcon1-edition2016'));
assert.equal(elements.get('survival-mode').value,'normal');elements.get('survival-mode').onchange({target:{value:'reserve'}});assert.equal(saved().reserveEnabled,true);click('start');advance(3);assert.equal(activeGame.flightAwaiting,'launch');click('flight-engage');advance(3);
assert.ok(elements.get('menu').classes.has('hidden'));assert.ok(elements.get('modal').classes.has('hidden'));assert.ok(!elements.get('hud').classes.has('hidden'));assert.equal(elements.get('hp-num').textContent,'78 / 78');assert.equal(elements.get('reserve-status').textContent,'RESERVA PRONTA');assert.equal(activeGame.state,'playing');
// Run the actual app frame and its processEvents against a real engine volley.
const initialShots=shotDispatches, pilot=activeGame.player;
activeGame.asteroids=[];const target=activeGame.spawnEnemy('scout',pilot.x+Math.cos(pilot.angle)*180,pilot.y+Math.sin(pilot.angle)*180);
target.warning=0;activeGame.fireTimer=0;advance(1);
assert.ok(shotDispatches>initialShots,'real app dispatches shot to GameAudio.effect');
activeGame.enemies=activeGame.enemies.filter(e=>e!==target);activeGame.bullets=[];
// Real app frame drains the engine event and dispatches the visual exactly once.
const rock={x:pilot.x+46,y:pilot.y,r:22,seed:1337,rockId:'smoke:break'};
activeGame.asteroids=[rock];activeGame.asteroidTimer=999;
Object.assign(pilot,{vx:920,vy:0,angle:0,speed:920,dashTime:.22,invul:0});
const priorCalls=rockCalls,priorAccepted=rockAccepted;
advance(4);assert.equal(activeGame.asteroids.length,0);
assert.equal(rockCalls-priorCalls,1);assert.equal(rockAccepted-priorAccepted,1);
advance(45);assert.equal(rockCalls-priorCalls,1);
console.log('Actual app frame dispatched exactly one rock:break to fragment presentation.');
console.log('Actual app frame dispatched a real shot.');
const canvas=elements.get('space');
const opening=activeGame.contactMission;assert.ok(opening);activeGame.contactMission=null; // Isolate the timed upgrade tutorial from campaign pressure.
activeGame.progression.flightTime=110;activeGame.progression.earn(42,activeGame);activeGame.player.invul=999;
const notices=new Set();
function watchNotices(frames){
 for(let i=0;i<frames;i++){
  advance(1,false);
  if(!elements.get('evolution-toast').classes.has('hidden'))notices.add(elements.get('evolution-toast-name').textContent);
 }
}
watchNotices(670);assert.equal(activeGame.state,'playing');assert.ok([...notices].some(x=>/Armamento/.test(x)),[...notices].join(', '));
activeGame.player.invul=999;watchNotices(1320);assert.ok([...notices].some(x=>/Vórtex/.test(x)),[...notices].join(', '));
const beforeNotice=activeGame.time;advance(120);assert.ok(activeGame.time>beforeNotice);assert.ok(saved().seenLessons.includes('assault'));
activeGame.progression.flightTime=410;activeGame.progression.earn(188,activeGame);for(let i=0;i<4;i++)activeGame.progression.tick(30,activeGame);advance(2);assert.equal(activeGame.progression.levels.assault,2);
click('field-manual');assert.equal(activeGame.state,'paused');assert.match(elements.get('modal-content').innerHTML,/Tudo ao seu alcance/);
const manualItem=elements.get('modal-content').querySelectorAll('[data-lesson]').find(e=>e.dataset.lesson==='assault');assert.ok(manualItem?.onclick);manualItem.onclick();assert.match(elements.get('modal-content').innerHTML,/Luta por perto/);const manualTime=activeGame.time;advance(120,false);assert.equal(activeGame.time,manualTime);click('manual-back');click('manual-return');assert.equal(activeGame.state,'playing');
click('pause');click('pause-manual');click('manual-return');assert.equal(activeGame.state,'paused');assert.match(elements.get('modal-content').innerHTML,/Respira/);click('continue');

canvas.handlers.pointerdown({pointerId:1,clientX:100,clientY:600,preventDefault:noop});canvas.handlers.pointermove({pointerId:1,clientX:145,clientY:570,preventDefault:noop});advance(90);canvas.handlers.pointerup({pointerId:1});
activeGame.capacitorCharge=100;activeGame.activateOverload();activeGame.player.shield=35;advance(12);
assert.ok(!elements.get('overload-hud').classes.has('hidden'));assert.ok(parseFloat(elements.get('overload-time').textContent)<6);assert.ok(Math.abs(parseFloat(elements.get('overload-time').textContent)-activeGame.player.overloadTime)<.15);assert.ok(!elements.get('shield-status').classes.has('hidden'));
click('pause');assert.match(elements.get('modal-content').innerHTML,/Respira/);const frozen=elements.get('timer').textContent,power=activeGame.player.overloadTime;advance(100);assert.equal(elements.get('timer').textContent,frozen);assert.equal(activeGame.player.overloadTime,power);
click('continue');click('pulse');click('dash');
activeGame.contactMission=opening;activeGame.contactMission.sent=opening.sorties.length;activeGame.contactMission.raiders=[];activeGame.contactMission.withdrawAt=activeGame.time-3;activeGame.contactMission.secureSince=activeGame.contactMission.withdrawAt;activeGame.orbitalDock.launches=2;advance(2);assert.equal(activeGame.state,'playing');assert.equal(activeGame.stage,1);
assert.ok(elements.get('modal').classes.has('hidden'));const continuing=activeGame.time;advance(120);assert.ok(activeGame.time>continuing);assert.equal(saved().checkpoint.stage,1);const checkpointXP=saved().checkpoint.progression.xp;
activeGame.escorts=[];activeGame.player.overloadTime=0;activeGame.player.shield=0;activeGame.player.invul=0;activeGame.player.hp=6;activeGame.hurt(30);advance(6);assert.equal(saved().checkpoint.reserveUsed,true);assert.equal(elements.get('reserve-status').textContent,'RESERVA CONSUMIDA');
click('pause');click('exit');assert.ok(!elements.get('menu').classes.has('hidden'));click('start');click('resume-run');advance(3);assert.equal(activeGame.flightAwaiting,'launch');click('flight-engage');advance(3);
assert.equal(activeGame.stage,1);assert.equal(activeGame.progression.xp,checkpointXP);
activeGame.stageTime=3;advance(1);assert.equal(activeGame.interceptMission.courier,null);
activeGame.player.invul=999;
// Fase 02: the messenger is presented directly after the first saved rescue.
assert.equal(activeGame.campaignScreen,null);
assert.equal(activeGame.interceptMission.courier,null);
for(let i=0;i<900&&!activeGame.interceptMission.courier;i++)advance(1,false);
assert.ok(activeGame.interceptMission.courier);
const {courier:msg,destination:receiver}=activeGame.interceptMission;assert.ok(receiver);activeGame.interceptMission.routeIndex=activeGame.interceptMission.route.length;Object.assign(msg,{x:receiver.x,y:receiver.y,warning:0});advance(1);
assert.equal(activeGame.state,'playing');assert.equal(activeGame.interceptMission.command.reports,1);assert.ok(elements.get('modal').classes.has('hidden'));assert.equal(saved().checkpoint.stage,1);
click('pause');click('exit');click('start');click('resume-run');advance(3);assert.equal(activeGame.flightAwaiting,'launch');click('flight-engage');advance(3);assert.equal(activeGame.stage,1);assert.equal(activeGame.progression.xp,checkpointXP);
assert.equal(activeGame.interceptMission.courier,null);activeGame.escorts=[];assert.equal(activeGame.player.reserveUsed,true);assert.equal(elements.get('reserve-status').textContent,'RESERVA CONSUMIDA');
const before=saved().cores;activeGame.pickups.push({x:activeGame.player.x,y:activeGame.player.y,type:'core',value:30,life:10,r:8});advance(1);activeGame.player.hp=1;activeGame.player.shield=0;activeGame.player.invul=0;activeGame.fireHostile(activeGame.player.x,activeGame.player.y,activeGame.player.angle,1);advance(1);
assert.equal(activeGame.state,'dead');assert.notEqual(elements.get('modal-content').innerHTML.includes('Nave abatida'),true);advance(44);assert.match(elements.get('modal-content').innerHTML,/Nave abatida/);assert.equal(saved().cores,before+30);assert.match(elements.get('modal-content').innerHTML,new RegExp(`${saved().cores} / 30`));assert.match(elements.get('modal-content').innerHTML,/PRONTA PARA INSTALAR/);
click('result-hangar');assert.match(elements.get('modal-content').innerHTML,/BLINDAGEM/);assert.match(elements.get('modal-content').innerHTML,/Vanguarda/);click('ship-next');assert.match(elements.get('modal-content').innerHTML,/Lança/);click('use-ship');assert.equal(saved().selectedShip,'lancer');assert.equal(saved().upgrades.cannon,0);click('ship-prev');click('use-ship');const wallet=saved().cores,buy=elements.get('modal-content').querySelectorAll('[data-buy]').find(e=>e.dataset.buy==='cannon');assert.equal(buy.disabled,false);buy.onclick();assert.equal(saved().cores,wallet-30);assert.equal(saved().upgrades.cannon,1);assert.equal(saved().fleet.vanguard.cannon,1);assert.equal(saved().fleet.lancer.cannon,0);click('ship-next');click('use-ship');assert.equal(saved().upgrades.cannon,0);click('ship-prev');click('use-ship');assert.equal(saved().upgrades.cannon,1);
click('modal-close');click('settings');assert.match(elements.get('modal-content').innerHTML,/Seu cockpit/);click('toggle-effects');assert.match(elements.get('modal-content').innerHTML,/LEVE/);click('toggle-control');assert.match(elements.get('modal-content').innerHTML,/LADOS DA TELA/);click('modal-close');
click('endless-mode');assert.ok(elements.get('endless-mode').classes.has('selected'));click('start');advance(3);assert.equal(activeGame.flightAwaiting,'launch');click('flight-engage');advance(3);assert.equal(activeGame.mode,'endless');assert.equal(activeGame.player.reserveUsed,false);activeGame.time=70;advance(6);assert.ok(activeGame.boss);assert.ok(!elements.get('boss-hud').classes.has('hidden'));assert.match(elements.get('boss-name').textContent,/NÊMESIS/);activeGame.boss.warning=0;activeGame.damageBoss(10000);advance(6);assert.equal(elements.get('kill-tier-3').textContent,'N3 · 1');assert.equal(elements.get('kill-total').textContent,'1');
canvas.handlers.pointerdown({pointerId:2,clientX:350,clientY:620,preventDefault:noop});advance(10);canvas.handlers.pointerup({pointerId:2});assert.ok(activeGame.player.x>0);
activeGame.player.shield=0;for(let i=0;i<4;i++){activeGame.player.invul=0;activeGame.fireHostile(activeGame.player.x,activeGame.player.y,activeGame.player.angle,1);advance(1);}
assert.equal(activeGame.state,'playing');assert.equal(activeGame.player.reserveUsed,true);activeGame.pickups=[];activeGame.player.shield=0;activeGame.player.hp=1;activeGame.player.shield=0;activeGame.player.invul=0;activeGame.fireHostile(activeGame.player.x,activeGame.player.y,activeGame.player.angle,1);advance(44);
assert.match(elements.get('modal-content').innerHTML,/Nave abatida/);click('retry');advance(3);click('flight-engage');advance(3);assert.ok(elements.get('modal').classes.has('hidden'));assert.equal(activeGame.player.reserveUsed,false);assert.ok(saved().tutorial);assert.equal(saved().controls,'sides');
click('pause');click('exit');click('settings');elements.get('new-pilot-name').value='Dani';click('create-pilot');assert.equal(saved().cores,0);assert.equal(saved().upgrades.cannon,0);assert.equal(saved().killRecords.total,0);const newProfile=JSON.parse(cache.get('defcon1-agents-v1')).active;assert.equal(newProfile,'pilot-2');click('modal-close');elements.get('pilot-profile').onchange({target:{value:'pilot-1'}});assert.equal(saved().upgrades.cannon,1);assert.ok(saved().killRecords[3]>=1);assert.ok(JSON.parse(cache.get('defcon1-agents-v1')).profiles['pilot-1'].history.length>=1);
elements.get('survival-mode').onchange({target:{value:'normal'}});assert.equal(saved().reserveEnabled,false);click('endless-mode');click('start');advance(3);assert.equal(activeGame.flightAwaiting,'launch');click('flight-engage');advance(3);assert.equal(activeGame.reserveEnabled,false);assert.equal(elements.get('reserve-status').textContent,'SEM RESERVA');activeGame.escorts=[];activeGame.asteroids=[];activeGame.player.hp=1;activeGame.player.shield=0;activeGame.player.invul=0;activeGame.fireHostile(activeGame.player.x,activeGame.player.y,0,1);advance(44);assert.equal(activeGame.player.hp,0);assert.equal(activeGame.state,'dead');assert.match(elements.get('modal-content').innerHTML,/Nave abatida/);click('result-home');assert.equal(elements.get('survival-mode').value,'normal');click('flight-mode');assert.ok(elements.get('survival-choice').classes.has('hidden'));click('duel-mode');assert.ok(!elements.get('survival-choice').classes.has('hidden'));
console.log('App smoke passed: explicit flight start, nonblocking explanatory unlocks, repeat evolution notifications, profile creation and isolation, manual navigation, checkpoint XP, touch, overload/shield HUD, pause, abilities, continuous sector transition, consumed reserve persistence, checkpoint resume, death, honest upgrade progress, purchase, settings, endless and retry.');

click('endless-mode');click('start');advance(4);click('flight-engage');advance(3);assert.equal(activeGame.state,'playing');
destructionCues.length=0;
for(const kind of ['scout','hunter','tank']){
 const e=activeGame.spawnEnemy(kind,activeGame.player.x+300,activeGame.player.y);
 e.warning=0;activeGame.damageEnemy(e,10000);
}
const dock=activeGame.orbitalDock;damageDock(activeGame,dock.hp,{x:dock.x,y:dock.y});advance(2);
assert.deepEqual(destructionCues,[['kill','scout'],['kill','hunter'],['kill','tank'],['dockOffline',undefined]]);
console.log('Game events routed to audio with scout, hunter, tank and orbital hull avaria.');
