import test from 'node:test';
import assert from 'node:assert/strict';
import {GameAudio} from '../dist/audio.mjs';
class Param{constructor(){this.value=0;}setValueAtTime(v,t){assert.ok(Number.isFinite(v)&&t>=0);}exponentialRampToValueAtTime(v,t){assert.ok(v>0&&t>=0);}setTargetAtTime(v,t,d){assert.ok(v>=0&&t>=0&&d>0);this.value=v;}}
class Node{constructor(c){this.c=c;this.gain=new Param();this.frequency=new Param();this.threshold=new Param();this.ratio=new Param();this.connections=[];this.ended=false;}connect(n){this.connections.push(n);}disconnect(){this.connections=[];}start(t){assert.ok(t>=this.c.currentTime);}stop(t){assert.ok(t>=this.c.currentTime);this.end=t;this.c.scheduled.push(this);}}
class Context{constructor(){this.currentTime=0;this.state='running';this.sampleRate=8000;this.destination={};this.scheduled=[];}createGain(){return new Node(this);}createOscillator(){return new Node(this);}createBufferSource(){return new Node(this);}createBiquadFilter(){return new Node(this);}createDynamicsCompressor(){return new Node(this);}createBuffer(_,size){return {getChannelData:()=>new Float32Array(size)};}advance(t){this.currentTime=t;for(const n of this.scheduled)if(n.end<=t&&!n.ended){n.ended=true;n.onended?.();}}}
test('trilha lenta tem harmonia e dinâmica, com agendamento e nós limitados',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;try{const a=new GameAudio();a.init();const g={state:'playing',director:{phase:'assault'},player:{overloadTime:0}};for(let i=0;i<1200;i++){a.ctx.advance(i/60);if(i===400)g.director.phase='siege';if(i===800)g.director.phase='recovery';a.music(g);if(i%10===0)a.effect('shot');}assert.ok(a.step>=40&&a.step<=60);assert.ok(a.ctx.scheduled.some(n=>n.buffer));assert.ok(a.ctx.scheduled.some(n=>n.type==='sawtooth'));assert.ok(a.peakNodes<50);assert.ok(a.nodes<30);g.state='paused';const step=a.step;a.music(g);a.ctx.advance(25);a.music(g);assert.equal(a.step,step);assert.equal(a.nodes,0);}finally{globalThis.AudioContext=previous;}
});
test('silêncio não agenda efeitos nem trilha; novo navegador sem áudio continua funcionando',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;try{const a=new GameAudio({enabled:()=>false});a.init();a.effect('kill');a.music({state:'playing',director:{phase:'siege'},player:{}});assert.equal(a.nodes,0);assert.equal(a.step,0);globalThis.AudioContext=undefined;const unavailable=new GameAudio();unavailable.init();unavailable.effect('shot');unavailable.music(null);assert.equal(unavailable.ctx,null);}finally{globalThis.AudioContext=previous;}
});
test('death and escort loss reuse cinematic destruction audio',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;
 try{const a=new GameAudio();a.init();a.effect('dead');a.effect('escortLost');assert.equal(a.nodes,4);}
 finally{globalThis.AudioContext=previous;}
});

test('front score has its own bus, intentional first gesture and independent levels',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;
 try{
  const mix={music:.4,effects:.65};
  const a=new GameAudio({levels:()=>mix});a.music(null,'menu');assert.equal(a.ctx,null);
  a.init();a.music(null,'menu');assert.ok(a.nodes>0);assert.equal(a.frontBus.gain.value,.83*.4);
  assert.equal(a.scoreBus.gain.value,0);assert.equal(a.effectsBus.gain.value,.65);
  a.music(null,'hangar');assert.equal(a.frontBus.gain.value,.66*.4);
  const g={state:'playing',director:{phase:'assault'},player:{overloadTime:0}};a.music(g,'hangar');
  assert.equal(a.frontBus.gain.value,0);assert.equal(a.scoreBus.gain.value,.76*.4);
  mix.music=0;a.music(g);assert.equal(a.scoreBus.gain.value,0);assert.equal(a.effectsBus.gain.value,.65);
  a.enabled=()=>false;a.music(null,'menu');assert.equal(a.frontBus.gain.value,0);assert.equal(a.master.gain.value,0);
 }finally{globalThis.AudioContext=previous;}
});
test('menu, launch and distinct materials produce bounded sounds while mute suppresses them',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;
 try{
  const a=new GameAudio();a.init();a.effect('uiBrowse');const ui=a.nodes;
  assert.ok(ui>0);a.effect('uiBrowse');assert.equal(a.nodes,ui);
  for(const [name,min] of [['launchCue',8],['materialStone',2],['materialMetal',2],['materialMineral',4],['implosion',2]]){
   const before=a.nodes;a.effect(name);assert.ok(a.nodes-before>=min,name);
  }
  const end=a.nodes;a.enabled=()=>false;a.effect('launchCue');assert.equal(a.nodes,end);
 }finally{globalThis.AudioContext=previous;}
});

test('escudo, casco e implosão limitam rajadas e liberam suas vozes',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;
 try{
  const audio=new GameAudio();audio.init();
  for(let i=0;i<40;i++)
   for(const type of ['shieldBlock','shieldHit','hurt','implosion'])audio.effect(type);
  assert.equal(audio.nodes,6);
  audio.ctx.advance(.32);
  assert.equal(audio.nodes,0);
  audio.effect('shieldHit');audio.effect('shieldBlock');
  assert.equal(audio.nodes,2);
 }finally{globalThis.AudioContext=previous;}
});

test('destruições por porte e ruptura interna do cargueiro',()=>{
 const audio=new GameAudio();audio.ctx={currentTime:1,state:'running'};
 const tones=[],noise=[];audio.note=(...v)=>tones.push(v);audio.noiseHit=(...v)=>noise.push(v);
 for(const enemyType of ['scout','hunter','tank','boss'])audio.effect('kill',{enemyType});
 assert.equal(tones.length,4);
 for(let i=1;i<4;i++){assert.ok(tones[i][0]<tones[i-1][0]);assert.ok(tones[i][1]>tones[i-1][1]);}
 audio.effect('kill',{enemyType:'boss'});assert.equal(tones.length,4);
 audio.effect('hiveDown');assert.equal(noise.length,5);
 audio.effect('dockOffline');assert.equal(noise.length,7);assert.ok(noise.at(-1)[2]>1);
 audio.enabled=()=>false;audio.ctx.currentTime=2;audio.effect('dockOffline');assert.equal(noise.length,7);
});

test('campanha usa pulso crescente sem substituir o mix e apaga a trilha ao pausar',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;
 try{
  const a=new GameAudio();a.init();
  const g={state:'playing',mode:'campaign',stage:0,director:{phase:'assault',pressure:.55},player:{overloadTime:0},contactMission:{}};
  for(let i=0;i<1200;i++){a.ctx.advance(i/60);if(i===480){g.stage=1;g.interceptMission={courier:{hp:180}};}a.music(g);}
  assert.ok(a.step>176&&a.step<236);
  assert.ok(a.ctx.scheduled.some(n=>n.buffer));
  assert.ok(a.peakNodes<56);
  a.radioDuck();a.music(g);assert.ok(a.scoreBus.gain.value>=.8&&a.scoreBus.gain.value<1.2);
  g.state='paused';a.music(g);assert.equal(a.scoreBus.gain.value,0);
 }finally{globalThis.AudioContext=previous;}
});

test('leaving a run releases game references and retires only its scheduled score voices',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;
 try{
  const a=new GameAudio();a.init();
  const g={state:'playing',mode:'campaign',director:{phase:'assault'},player:{overloadTime:0}};
  a.music(g);a.effect('dead');
  const score=[...a.voices].filter(v=>v.output===a.scoreBus);
  const effects=[...a.voices].filter(v=>v.output===a.effectsBus);
  assert.ok(score.length&&effects.length);
  a.ctx.advance(.02);a.music(null,'menu');
  assert.equal(a.run,null);assert.equal(a.scoreGame,null);
  assert.ok(score.every(v=>v.source.end<=.08+1e-8));
  assert.ok(effects.every(v=>v.source.end>.08));
  a.ctx.advance(.09);
  assert.ok(score.every(v=>!a.voices.has(v)&&!v.source.connections.length));
  assert.equal(a.nodes,a.voices.size);
 }finally{globalThis.AudioContext=previous;}
});
test('score voices do not survive a scene change or immediate restart; repeated endings are idempotent',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;
 try{
  const a=new GameAudio();a.init();a.music(null,'menu');
  const front=[...a.voices].filter(v=>v.output===a.frontBus);
  assert.ok(front.length);a.ctx.advance(.01);
  const g={state:'playing',mode:'campaign',director:{phase:'assault'},player:{overloadTime:0}};
  a.music(g);const first=[...a.voices].filter(v=>v.output===a.scoreBus);
  assert.ok(front.every(v=>v.source.end<=.07+1e-8));
  a.ctx.advance(.02);a.music({...g});
  assert.ok(first.every(v=>v.source.end<=.08+1e-8));
  a.ctx.advance(.1);
  const count=a.nodes;front[0].source.onended?.();assert.equal(a.nodes,count);assert.equal(a.nodes,a.voices.size);
 }finally{globalThis.AudioContext=previous;}
});
test('returning to menu and ending a game never retain the old simulation in audio',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;
 try{
  const a=new GameAudio();a.init();
  const g={state:'playing',mode:'campaign',director:{phase:'assault'},player:{overloadTime:0}};
  a.music(g);g.state='paused';a.music(g);assert.equal(a.run,g);
  a.music(null,'menu');assert.equal(a.run,null);assert.equal(a.scoreGame,null);
  g.state='playing';a.music(g);g.state='victory';a.music(g);
  assert.equal(a.run,null);assert.equal(a.scoreGame,null);
 }finally{globalThis.AudioContext=previous;}
});

test('pause retires scheduled music without cancelling effects; fast resume preserves score position',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;
 try{
  const a=new GameAudio();a.init();
  const g={state:'playing',mode:'campaign',director:{phase:'assault'},player:{overloadTime:0}};
  a.music(g);a.effect('dead');
  const score=[...a.voices].filter(v=>v.output===a.scoreBus),effects=[...a.voices].filter(v=>v.output===a.effectsBus);
  assert.ok(score.length>0&&effects.length>0);
  const step=a.step;
  a.ctx.advance(.02);g.state='paused';a.music(g);
  assert.ok(score.every(v=>v.source.end<=.075+1e-8));
  assert.ok(effects.every(v=>v.source.end>.075));
  assert.equal(a.step,step);assert.equal(a.run,g);
  g.state='playing';a.ctx.advance(.03);a.music(g);assert.ok(a.step>step);
  a.ctx.advance(.09);assert.ok(score.every(v=>!a.voices.has(v)));
 }finally{globalThis.AudioContext=previous;}
});
test('shot waveform is prepared during enabled audio initialization, once per context',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;
 try{
  let enabled=false;const a=new GameAudio({enabled:()=>enabled});
  a.init();assert.equal(a.pulseShot,undefined);
  enabled=true;a.init();assert.ok(a.pulseShot);
  const prepared=a.pulseShot;
  a.init();a.effect('shot');assert.equal(a.pulseShot,prepared);
 }finally{globalThis.AudioContext=previous;}
});
