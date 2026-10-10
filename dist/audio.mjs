// Original procedural score: no downloads, samples, accounts or external services.
export class GameAudio{
 constructor({enabled=()=>true}={}){this.enabled=enabled;this.ctx=null;this.next=0;this.step=0;this.last={};this.nodes=0;this.peakNodes=0;this.wasPlaying=false;}
 init(){try{if(!this.ctx){this.ctx=new(globalThis.AudioContext||globalThis.webkitAudioContext||globalThis.window?.AudioContext||globalThis.window?.webkitAudioContext)();const c=this.ctx;this.master=c.createGain();this.master.gain.value=.32;this.compressor=c.createDynamicsCompressor();this.compressor.threshold.value=-16;this.compressor.ratio.value=4;this.compressor.connect(c.destination);this.master.connect(this.compressor);this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const values=this.noise.getChannelData(0);for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1;}if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});}catch{this.ctx=null;}}
 track(source,nodes,end){this.nodes++;this.peakNodes=Math.max(this.nodes,this.peakNodes);source.onended=()=>{for(const node of nodes)node.disconnect();this.nodes--;};source.stop(end+.03);}
 note(f,duration,type,volume,time,slide=0,cutoff=0,attack=.008){
  if(!this.ctx||!this.enabled()||this.ctx.state!=='running')return;const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,time);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),time+duration);g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),time+Math.min(attack,duration*.4));g.gain.exponentialRampToValueAtTime(.0001,time+duration);const nodes=[o,g];o.connect(g);if(cutoff){const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=cutoff;g.connect(filter);filter.connect(this.master);nodes.push(filter);}else g.connect(this.master);o.start(time);this.track(o,nodes,time+duration);
 }
 noiseHit(duration,volume,time,frequency=2000,type='highpass'){
  if(!this.ctx||!this.enabled()||this.ctx.state!=='running')return;const c=this.ctx,s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=this.noise;f.type=type;f.frequency.setValueAtTime(frequency,time);g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(volume,time+.006);g.gain.exponentialRampToValueAtTime(.0001,time+duration);s.connect(f);f.connect(g);g.connect(this.master);s.start(time,.1);this.track(s,[s,f,g],time+duration);
 }
 effect(type){
  if(!this.ctx||!this.enabled())return;const t=this.ctx.currentTime,interval={shot:.1,kill:.09,pickup:.12,shieldHit:.12,enemyShot:.12}[type]||0;if(t-(this.last[type]??-10)<interval)return;this.last[type]=t;
  if(type==='shot'){this.noiseHit(.07,.065,t,3900);this.note(1800,.06,'sawtooth',.018,t,780,3200);}
  else if(['kill','bombBurst','hurt'].includes(type)){this.noiseHit(type==='hurt'?.28:.4,.22,t,950,'lowpass');this.note(75,.28,'sine',.25,t,30);}
  else if(type==='missile'||type==='dash'){this.noiseHit(.28,.11,t,1600,'bandpass');this.note(95,.23,'sawtooth',.03,t,380,1200);}
  else if(type==='pulse'){this.noiseHit(.75,.15,t,1500,'lowpass');this.note(48,.8,'sine',.34,t,160);this.note(392,.65,'triangle',.045,t,1568,1800);}
  else if(type==='shieldHit'||type==='shieldBlock'){this.noiseHit(.13,.09,t,2100,'bandpass');[620,930].forEach(f=>this.note(f,.2,'sine',.035,t,0));}
  else if(type==='shieldEmpty'){this.noiseHit(.35,.15,t,1500,'lowpass');[98,73.4].forEach((f,i)=>this.note(f,.22,'triangle',.08,t+i*.12));}
  else if(type==='shieldLow'){[440,440].forEach((f,i)=>this.note(f,.08,'sine',.075,t+i*.17));}
  else if(type==='laserCharge'){this.noiseHit(1,.065,t,1800,'bandpass');this.note(180,.95,'sawtooth',.05,t,1200,1600,.35);}
  else if(type==='pickup'){[784,1174].forEach((f,i)=>this.note(f,.15,'sine',.06,t+i*.025));}
  else if(['evolution','overload','sector','reserve','victory','commanderDefeated'].includes(type)){[293.66,440,587.33].forEach((f,i)=>this.note(f,.5,'triangle',.07,t+i*.1,0,2000));this.noiseHit(.3,.06,t,3200);}
 }
 music(game){
  const c=this.ctx,playing=!!game&&game.state==='playing'&&this.enabled();if(!c)return;this.master.gain.setTargetAtTime(!this.enabled()?0:playing?.32:.12,c.currentTime,.12);
  if(!playing){this.wasPlaying=false;this.next=c.currentTime;return;}
  if(!this.wasPlaying){this.wasPlaying=true;this.next=c.currentTime;}
  const tension=game.director.phase==='siege'||game.player.overloadTime>0,relief=game.director.phase==='recovery',bpm=tension?138:relief?112:126,interval=60/bpm/2;
  let scheduled=0;while(this.next<c.currentTime+.12&&scheduled++<3){const t=Math.max(this.next,c.currentTime),s=this.step++,bar=Math.floor(s/8)%4,root=[73.416,65.406,87.307,58.27][bar],beat=s%8;
   // Low strings, a minor ostinato, syncopated bass and actual drum parts.
   if(beat===0){const chord=relief?[1,1.25,1.5]:[1,1.1892,1.5];for(const ratio of chord)this.note(root*2*ratio,60/bpm*3.7,'sawtooth',.025,t,0,relief?650:1050,.45);}
   if(beat%2===0||tension&&beat===5)this.note(root*(beat===6?.5:1),interval*1.5,'triangle',.13,t,0,420);
   if(beat===0||beat===4||tension&&beat===7)this.note(145,.18,'sine',.42,t,35);
   if(beat===2||beat===6){this.noiseHit(.16,.17,t,1700,'highpass');this.note(175,.06,'triangle',.07,t,110);}
   this.noiseHit(beat%2?.06:.025,tension?.055:.032,t,7000,'highpass');
   if(!relief){const seq=[0,7,12,3,0,10,7,15];this.note(root*4*Math.pow(2,seq[s%8]/12),interval*.68,'triangle',tension?.038:.022,t,0,tension?2500:1300);}
   this.next=t+interval;
  }
 }
}
