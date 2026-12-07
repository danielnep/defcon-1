// Original procedural score: no downloads, samples, accounts or external services.
import {createPulse} from './pulse.mjs';
export class GameAudio{
 constructor({enabled=()=>true}={}){this.enabled=enabled;this.ctx=null;this.next=0;this.step=0;this.last={};this.nodes=0;this.peakNodes=0;this.wasPlaying=false;this.rewardPending=false;this.duckUntil=0;this.shotUntil=0;}
 init(){try{if(!this.ctx){this.ctx=new(globalThis.AudioContext||globalThis.webkitAudioContext||globalThis.window?.AudioContext||globalThis.window?.webkitAudioContext)();const c=this.ctx;this.master=c.createGain();this.master.gain.value=.32;this.compressor=c.createDynamicsCompressor();this.compressor.threshold.value=-16;this.compressor.ratio.value=4;this.compressor.connect(c.destination);this.master.connect(this.compressor);this.scoreBus=c.createGain();this.scoreBus.connect(this.master);this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const values=this.noise.getChannelData(0);for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1;}if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});}catch{this.ctx=null;}}
 track(source,nodes,end){this.nodes++;this.peakNodes=Math.max(this.nodes,this.peakNodes);source.onended=()=>{for(const node of nodes)node.disconnect();this.nodes--;};source.stop(end+.03);}
 note(f,duration,type,volume,time,slide=0,cutoff=0,attack=.008,output=this.master){
  if(!this.ctx||!this.enabled()||this.ctx.state!=='running')return;const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,time);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),time+duration);g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),time+Math.min(attack,duration*.4));g.gain.exponentialRampToValueAtTime(.0001,time+duration);const nodes=[o,g];o.connect(g);if(cutoff){const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=cutoff;g.connect(filter);filter.connect(output);nodes.push(filter);}else g.connect(output);o.start(time);this.track(o,nodes,time+duration);
 }
 noiseHit(duration,volume,time,frequency=2000,type='highpass',output=this.master){
  if(!this.ctx||!this.enabled()||this.ctx.state!=='running')return;const c=this.ctx,s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=this.noise;f.type=type;f.frequency.setValueAtTime(frequency,time);g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(volume,time+.006);g.gain.exponentialRampToValueAtTime(.0001,time+duration);s.connect(f);f.connect(g);g.connect(output);s.start(time,.1);this.track(s,[s,f,g],time+duration);
 }
 effect(type){
  if(!this.ctx||!this.enabled())return;
  if(type==='shot'){if(this.ctx.state==='running'){this.pulseShot??=createPulse(this.ctx,this.master);if(this.pulseShot.shot())this.shotUntil=this.ctx.currentTime+.050;}return;}
  const t=this.ctx.currentTime,interval={kill:.09,pickup:.12,shieldHit:.12,enemyShot:.12}[type]||0;if(t-(this.last[type]??-10)<interval)return;this.last[type]=t;
  if(['kill','bombBurst','hurt','dead','escortLost'].includes(type)){this.noiseHit(type==='hurt'?.28:.4,.22,t,950,'lowpass');this.note(75,.28,'sine',.25,t,30);}
  else if(type==='missile'||type==='dash'){this.noiseHit(.28,.11,t,1600,'bandpass');this.note(95,.23,'sawtooth',.03,t,380,1200);}
  else if(type==='pulse'){this.noiseHit(.75,.15,t,1500,'lowpass');this.note(48,.8,'sine',.34,t,160);this.note(392,.65,'triangle',.045,t,1568,1800);}
  else if(type==='shieldHit'||type==='shieldBlock'){this.noiseHit(.13,.09,t,2100,'bandpass');[620,930].forEach(f=>this.note(f,.2,'sine',.035,t,0));}
  else if(type==='shieldEmpty'){this.noiseHit(.35,.15,t,1500,'lowpass');[98,73.4].forEach((f,i)=>this.note(f,.22,'triangle',.08,t+i*.12));}
  else if(type==='shieldLow'){[440,440].forEach((f,i)=>this.note(f,.08,'sine',.075,t+i*.17));}
  else if(type==='laserCharge'){this.noiseHit(1,.065,t,1800,'bandpass');this.note(180,.95,'sawtooth',.05,t,1200,1600,.35);}
  else if(type==='pickup'){[784,1174].forEach((f,i)=>this.note(f,.15,'sine',.06,t+i*.025));}
  else if(['evolution','overload','sector','reserve','victory','commanderDefeated'].includes(type)){[293.66,440,587.33].forEach((f,i)=>this.note(f,.5,'triangle',.07,t+i*.1,0,2000));this.noiseHit(.3,.06,t,3200);}
 }
 combatCue(type){
  if(!this.ctx||!this.enabled())return;
  if(['kill','graze','pickup'].includes(type))this.rewardPending=true;
  if(['laserCharge','shieldLow','shieldEmpty','hurt'].includes(type)){
   this.duckUntil=this.ctx.currentTime+(type==='laserCharge'?1:.55);
  }
 }
 music(game){
  const c=this.ctx,playing=!!game&&game.state==='playing'&&this.enabled();if(!c)return;this.master.gain.setTargetAtTime(!this.enabled()?0:playing?.32:.12,c.currentTime,.12);
  if(!playing||c.state!=='running'){
   this.wasPlaying=false;this.rewardPending=false;this.next=c.currentTime;
   this.scoreBus.gain.setTargetAtTime(0,c.currentTime,.03);return;
  }
  if(this.run!==game){this.run=game;this.step=0;this.next=c.currentTime;}
  if(!this.wasPlaying){this.wasPlaying=true;this.next=c.currentTime;}
  const siege=game.director.phase==='siege'||game.player.overloadTime>0;
  const relief=game.director.phase==='recovery';
  const pressure=Math.min(1,Math.max(0,game.director.pressure||0));
  const bpm=(relief?144:siege?164:152)+pressure*6;
  const tick=60/bpm/4;
  const duck=c.currentTime<this.duckUntil;
  const shot=c.currentTime<this.shotUntil;
  this.scoreBus.gain.setTargetAtTime(duck?.32:shot?.59:.76,c.currentTime,duck?.015:shot?.012:.12);
  const tone=(f,d,type,vol,t,slide=0,cutoff=0,attack=.008)=>
   this.note(f,d,type,vol,t,slide,cutoff,attack,this.scoreBus);
  const hat=(d,vol,t,f)=>this.noiseHit(d,vol,t,f,'highpass',this.scoreBus);
  while(this.next<c.currentTime+.12){
   const t=Math.max(this.next,c.currentTime),step=this.step++,slot=step%16;
   // D minor, B-flat, F and A. The last dominant pulls the loop back to D.
   const bar=Math.floor(step/16)%4,root=[73.416,58.27,87.307,55][bar];
   const third=bar===0?3:4,pitch=(semitones)=>root*2**(semitones/12);
   if(slot%4===0)tone(154,.15,'sine',.37,t,40);
   if(slot%4===2)tone(pitch(slot===14?7:0),tick*1.55,'sawtooth',.105,t,0,relief?430:720);
   if(slot===4||slot===12){hat(.095,.12,t,1650);tone(178,.07,'triangle',.07,t,105);}
   if(slot%4===2||siege&&slot>=13)hat(slot%4===2?.052:.023,.027,t,5100);
   if(slot===0){
    for(const n of [0,third,7])tone(pitch(n+12),tick*10,'sawtooth',.022,t,0,relief?760:1120,.08);
   }
   if(!relief&&(slot===2||slot===7||slot===10||siege&&slot===14)){
    const motif=[0,7,12,third,7,12,third+12,7];
    tone(pitch(24+motif[slot%8]),tick*1.08,'sine',.026,t,0,1200+slot*45);
   }
   if(this.rewardPending&&slot%4===0){
    // Resolve the tension on the next beat. Multiple rewards share one phrase.
    for(const [i,n] of [7,12,third+12].entries())
     tone(pitch(24+n),tick*(i===2?2.4:.9),'sine',.064,t+i*tick);
    this.rewardPending=false;
   }
   this.next=t+tick;
  }
 }
}
