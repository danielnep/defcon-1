// Smoke test of DOM event wiring and persistence without browser/layout emulation.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Game} from '../dist/engine.mjs';
let activeGame;const originalUpdate=Game.prototype.update;Game.prototype.update=function(dt){activeGame=this;return originalUpdate.call(this,dt);};
const elements=new Map(),noop=()=>{},ctx=new Proxy({}, {get:(o,k)=>k.startsWith('create')?()=>({addColorStop:noop}):o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
class Element{
 constructor(id='',attrs=''){this.id=id;this.style={};this.textContent='';this.value='';this.disabled=/\sdisabled(?:\s|>|$)/.test(attrs);this.handlers={};this.dataset={};for(const [,key,value]of attrs.matchAll(/data-([\w-]+)="([^"]*)"/g))this.dataset[key]=value;const match=attrs.match(/class="([^"]*)"/);this.classes=new Set(match?match[1].split(' '):[]);this.classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k),toggle:(k,value)=>{if(value===undefined)value=!this.classes.has(k);value?this.classes.add(k):this.classes.delete(k);},contains:k=>this.classes.has(k)};this.children=[];this.firstElementChild={style:{}};}
 set innerHTML(text){this.html=text;this.children=[];for(const m of text.matchAll(/<(button|select|canvas)\b([^>]*)>/g)){const id=m[2].match(/id="([^"]+)"/)?.[1]||'',e=new Element(id,m[2]);this.children.push(e);if(id)elements.set(id,e);}}
 get innerHTML(){return this.html;}
 setAttribute(){}focus(){document.activeElement=this;}addEventListener(k,fn){this.handlers[k]=fn;}setPointerCapture(){}getContext(){return ctx;}
 querySelectorAll(selector){let list=this.id==='modal'?[elements.get('modal-close'),...elements.get('modal-content').children]:this.children;if(selector==='[data-perk]')return list.filter(e=>e.dataset.perk);if(selector==='[data-lesson]')return list.filter(e=>e.dataset.lesson);if(selector==='[data-buy]')return list.filter(e=>e.dataset.buy);return list.filter(e=>!e.disabled&&!e.classes.has('hidden'));}
 querySelector(s){if(s==='small'||s==='.cooldown'){if(!this[s])this[s]=new Element();return this[s];}return this.querySelectorAll(s)[0];}
}
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');for(const m of html.matchAll(/<\w+\b([^>]*\bid="([^"]+)"[^>]*)>/g))elements.set(m[2],new Element(m[2],m[1]));
const callbacks=new Map(),cache=new Map();let now=0,nextFrame;
Object.assign(globalThis,{document:{getElementById:id=>{if(!elements.has(id))throw Error('Missing element: '+id);return elements.get(id);},activeElement:null,addEventListener:(k,fn)=>callbacks.set(k,fn),documentElement:{}},window:{addEventListener:(k,fn)=>callbacks.set(k,fn)},localStorage:{getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v)},innerWidth:430,innerHeight:820,devicePixelRatio:1,matchMedia:()=>({matches:true}),requestAnimationFrame:fn=>nextFrame=fn,performance:{now:()=>now}});
Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});
await import('../dist/app.mjs');
const click=id=>{const e=elements.get(id);assert.ok(e?.onclick,`Handler present for ${id}`);e.onclick();};
const advance=(frames=1,autoLessons=true)=>{for(let i=0;i<frames;i++){now+=1000/60;nextFrame(now);if(autoLessons){let guard=0;while(elements.get('modal').dataset.kind==='lesson'&&!elements.get('modal').classes.has('hidden')&&guard++<30)click('lesson-go');}}};
const saved=()=>JSON.parse(cache.get('defcon1-edition2016'));
click('start');assert.match(elements.get('modal-content').innerHTML,/Você pilota/);for(let i=0;i<5;i++)click('help-go');advance(3);
assert.ok(elements.get('menu').classes.has('hidden'));assert.ok(!elements.get('hud').classes.has('hidden'));assert.equal(elements.get('hp-num').textContent,'180 / 180');assert.equal(elements.get('reserve-status').textContent,'RESERVA PRONTA');
const canvas=elements.get('space');
activeGame.progression.flightTime=55;activeGame.progression.earn(42,activeGame);advance(1,false);assert.equal(activeGame.state,'paused');assert.match(elements.get('modal-content').innerHTML,/Canhões III/);
const lessonFrozen=JSON.stringify({time:activeGame.time,p:activeGame.player,foes:activeGame.enemies,escorts:activeGame.escorts});advance(120,false);assert.equal(JSON.stringify({time:activeGame.time,p:activeGame.player,foes:activeGame.enemies,escorts:activeGame.escorts}),lessonFrozen);
callbacks.get('keydown')({key:'Escape',preventDefault:noop});assert.equal(activeGame.state,'paused');click('lesson-go');assert.match(elements.get('modal-content').innerHTML,/Escolta Vórtex/);click('lesson-go');assert.equal(activeGame.state,'playing');assert.ok(saved().seenLessons.includes('assault'));
activeGame.progression.flightTime=225;activeGame.progression.earn(188,activeGame);advance(2);assert.equal(activeGame.progression.levels.assault,2);assert.ok(!elements.get('evolution-toast').classes.has('hidden'));
click('field-manual');assert.equal(activeGame.state,'paused');assert.match(elements.get('modal-content').innerHTML,/Tudo ao seu alcance/);
const manualItem=elements.get('modal-content').querySelectorAll('[data-lesson]').find(e=>e.dataset.lesson==='assault');assert.ok(manualItem?.onclick);manualItem.onclick();assert.match(elements.get('modal-content').innerHTML,/Ataca automaticamente/);const manualTime=activeGame.time;advance(120,false);assert.equal(activeGame.time,manualTime);click('manual-back');click('manual-return');assert.equal(activeGame.state,'playing');
click('pause');click('pause-manual');click('manual-return');assert.equal(activeGame.state,'paused');assert.match(elements.get('modal-content').innerHTML,/Respira/);click('continue');

canvas.handlers.pointerdown({pointerId:1,clientX:100,clientY:600,preventDefault:noop});canvas.handlers.pointermove({pointerId:1,clientX:145,clientY:570,preventDefault:noop});advance(90);canvas.handlers.pointerup({pointerId:1});
activeGame.activateOverload();activeGame.player.shieldTime=3;advance(12);
assert.ok(!elements.get('overload-hud').classes.has('hidden'));assert.ok(parseFloat(elements.get('overload-time').textContent)<6);assert.ok(Math.abs(parseFloat(elements.get('overload-time').textContent)-activeGame.player.overloadTime)<.15);assert.ok(!elements.get('shield-status').classes.has('hidden'));
click('pause');assert.match(elements.get('modal-content').innerHTML,/Respira/);const frozen=elements.get('timer').textContent,power=activeGame.player.overloadTime;advance(100);assert.equal(elements.get('timer').textContent,frozen);assert.equal(activeGame.player.overloadTime,power);
click('continue');click('pulse');click('dash');
activeGame.stageKills=activeGame.sector.goal;advance(2);assert.equal(activeGame.state,'intermission');
const perk=elements.get('modal-content').querySelectorAll('[data-perk]').find(e=>e.dataset.perk==='fire');assert.ok(perk?.onclick);perk.onclick();advance(2);assert.equal(saved().checkpoint.stage,1);const checkpointXP=saved().checkpoint.progression.xp;
activeGame.escorts=[];activeGame.player.overloadTime=0;activeGame.player.shieldTime=0;activeGame.player.invul=0;activeGame.player.hp=6;activeGame.hurt(30);advance(6);assert.equal(saved().checkpoint.reserveUsed,true);assert.equal(elements.get('reserve-status').textContent,'RESERVA CONSUMIDA');
click('pause');click('exit');assert.ok(!elements.get('menu').classes.has('hidden'));click('start');click('resume-run');advance(3);
assert.equal(activeGame.stage,1);assert.equal(activeGame.progression.xp,checkpointXP);activeGame.escorts=[];assert.equal(activeGame.player.reserveUsed,true);assert.equal(elements.get('reserve-status').textContent,'RESERVA CONSUMIDA');
const before=saved().cores;activeGame.pickups.push({x:activeGame.player.x,y:activeGame.player.y,type:'core',value:30,life:10,r:8});advance(1);activeGame.player.hp=1;activeGame.player.invul=0;activeGame.fireHostile(activeGame.player.x,activeGame.player.y,activeGame.player.angle,1);advance(1);
assert.equal(activeGame.state,'dead');assert.match(elements.get('modal-content').innerHTML,/Nave abatida/);assert.equal(saved().cores,before+30);assert.match(elements.get('modal-content').innerHTML,new RegExp(`${saved().cores} / 30`));assert.match(elements.get('modal-content').innerHTML,/PRONTA PARA INSTALAR/);
click('result-hangar');assert.match(elements.get('modal-content').innerHTML,/BLINDAGEM/);const wallet=saved().cores,buy=elements.get('modal-content').querySelectorAll('[data-buy]').find(e=>e.dataset.buy==='cannon');assert.equal(buy.disabled,false);buy.onclick();assert.equal(saved().cores,wallet-30);assert.equal(saved().upgrades.cannon,1);
click('modal-close');click('settings');assert.match(elements.get('modal-content').innerHTML,/Seu cockpit/);click('toggle-effects');assert.match(elements.get('modal-content').innerHTML,/LEVE/);click('toggle-control');assert.match(elements.get('modal-content').innerHTML,/LADOS DA TELA/);click('modal-close');
click('endless-mode');assert.ok(elements.get('endless-mode').classes.has('selected'));click('start');advance(3);assert.equal(activeGame.mode,'endless');assert.equal(activeGame.player.reserveUsed,false);
canvas.handlers.pointerdown({pointerId:2,clientX:350,clientY:620,preventDefault:noop});advance(10);canvas.handlers.pointerup({pointerId:2});assert.ok(activeGame.player.x>0);
for(let i=0;i<13;i++){activeGame.player.invul=0;activeGame.fireHostile(activeGame.player.x,activeGame.player.y,activeGame.player.angle,1);advance(1);}
assert.equal(activeGame.state,'playing');assert.equal(activeGame.player.reserveUsed,true);activeGame.pickups=[];activeGame.player.shieldTime=0;activeGame.player.hp=1;activeGame.player.invul=0;activeGame.fireHostile(activeGame.player.x,activeGame.player.y,activeGame.player.angle,1);advance(1);
assert.match(elements.get('modal-content').innerHTML,/Nave abatida/);click('retry');advance(1);assert.ok(elements.get('modal').classes.has('hidden'));assert.equal(activeGame.player.reserveUsed,false);assert.ok(saved().tutorial);assert.equal(saved().controls,'sides');
console.log('App smoke passed: visual onboarding, protected first unlocks, repeat upgrade notifications, manual navigation, checkpoint XP,  onboarding, touch, overload/shield HUD, pause, abilities, sector choice, consumed reserve persistence, checkpoint resume, death, honest upgrade progress, purchase, settings, endless and retry.');
