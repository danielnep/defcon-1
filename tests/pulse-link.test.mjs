import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Game} from '../dist/engine.mjs';
import {GameAudio} from '../dist/audio.mjs';
import {MAX_VOICES} from '../dist/pulse.mjs';
class Param {value=1; setValueAtTime(v){this.value=v} exponentialRampToValueAtTime(v){this.value=v} setTargetAtTime(v){this.value=v}}
class Node {gain=new Param;frequency=new Param;threshold=new Param;ratio=new Param;connect(n){this.output=n}disconnect(){}start(t=0){this.started=t;if(this.buffer)this.ctx.shots.push(this)}stop(){}}
class Context {state='running';currentTime=0;sampleRate=48000;destination={};shots=[];createGain(){return new Node}createDynamicsCompressor(){return new Node}createBuffer(c,n,r=this.sampleRate){const a=new Float32Array(n);return {duration:n/r,getChannelData:()=>a}}createBufferSource(){const n=new Node;n.ctx=this;return n}createOscillator(){return new Node}createBiquadFilter(){return new Node}}
test('salva real do Game.update chega ao efeito shot, passando pelo controle de efeitos com margem de pico na sobreposição',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=Context;try{
 let enabled=true;const audio=new GameAudio({enabled:()=>enabled});audio.init();const game=new Game({random:()=>.5});game.drain();
 const p=game.player;game.asteroids=[];const enemy=game.spawnEnemy('scout',p.x+Math.cos(p.angle)*180,p.y+Math.sin(p.angle)*180);enemy.warning=0;game.fireTimer=0;game.drain();
 const app=readFileSync(new URL('../dist/app.mjs',import.meta.url),'utf8');assert.match(app,/for\(const e of events\)\{\s*audio\.combatCue\(e\.type\);\s*if\(shouldPlayCombatEffect\(e\.type,fatal\)\)audio\.effect\(e\.type,e\);/);
 game.update(1/60);const events=game.drain();assert.ok(events.some(e=>e.type==='shot'&&e.count>0));
 for(const e of events){audio.combatCue(e.type);audio.effect(e.type,e)}assert.ok(audio.pulseShot);assert.equal(audio.ctx.shots.length,1);assert.equal(audio.ctx.shots[0].output.output.output,audio.effectsBus);assert.equal(audio.effectsBus.output,audio.master);
 const shot=audio.ctx.shots[0],samples=shot.buffer.getChannelData(0);
 const peak=Math.max(...samples.map(Math.abs));
 assert.ok(peak>.1 && peak*shot.output.gain.value*MAX_VOICES<.40);
 assert.equal(samples[0],0);
 assert.ok(samples.slice(-480).every(x=>Math.abs(x)<.0001));
 for(let i=1;i<12;i++){audio.ctx.currentTime=i*.075;audio.effect('shot')};assert.ok(audio.ctx.shots.length>2);for(const s of audio.ctx.shots){assert.ok(audio.ctx.shots.filter(o=>o.started<=s.started&&o.started+o.buffer.duration>s.started).length<=MAX_VOICES)}
 enabled=false;const count=audio.ctx.shots.length;audio.ctx.currentTime=2;audio.effect('shot');assert.equal(audio.ctx.shots.length,count);audio.music(game);assert.equal(audio.master.gain.value,0);
 }finally{globalThis.AudioContext=previous}
});
