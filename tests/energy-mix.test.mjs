import test from 'node:test';
import assert from 'node:assert/strict';
import {pcm,rate} from '../dist/pulse-data.mjs';
import {GameAudio} from '../dist/audio.mjs';
import {MAX_VOICES,VOICE_GAIN} from '../dist/pulse.mjs';

test('transient has a short envelope, headroom and silent endpoints',()=>{
  const raw=Buffer.from(pcm,'base64'), n=raw.length/2;
  assert.equal(rate,48000);
  assert.equal(n,5952);
  const samples=Array.from({length:n},(_,i)=>raw.readInt16LE(i*2)/32768);
  const peak=Math.max(...samples.map(Math.abs));
  const energy=xs=>xs.reduce((s,x)=>s+x*x,0)/xs.length;
  assert.ok(peak>.45 && peak<.6);
  assert.ok(peak*MAX_VOICES*VOICE_GAIN<.8);
  assert.ok(Math.abs(samples[0])<.001 && Math.abs(samples.at(-1))<.001);
  assert.ok(energy(samples.slice(0,1440))>10*energy(samples.slice(-1440)));
});

test('warning ducks harder than shot and the score recovers afterward',()=>{
  const a=new GameAudio();
  const p=()=>({value:1,setTargetAtTime(v){this.value=v;}});
  a.ctx={currentTime:3,state:'running'};
  a.master={gain:p()};a.scoreBus={gain:p()};
  const g={state:'playing',director:{phase:'relief',pressure:0},player:{overloadTime:0}};
  a.run=g;a.wasPlaying=true;a.next=99;
  a.pulseShot={shot:()=>true};
  a.effect('shot');a.music(g);
  assert.equal(a.scoreBus.gain.value,.59);
  a.combatCue('shieldLow');a.music(g);
  assert.equal(a.scoreBus.gain.value,.32);
  a.ctx.currentTime=4;a.music(g);
  assert.equal(a.scoreBus.gain.value,.76);
  a.enabled=()=>false;a.music(g);
  assert.equal(a.master.gain.value,0);
  assert.equal(a.scoreBus.gain.value,0);
});

