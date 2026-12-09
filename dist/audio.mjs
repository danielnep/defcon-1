// Original procedural score: no downloads, samples, accounts or external services.
import {createPulse} from './pulse.mjs';
export class GameAudio{
 constructor({enabled=()=>true,levels=()=>({music:1,effects:1})}={}){this.enabled=enabled;this.levels=levels;this.frontNext=0;this.frontBar=0;this.frontScene='';this.gainTargets=new WeakMap();this.ctx=null;this.next=0;this.step=0;this.last={};this.nodes=0;this.peakNodes=0;this.voices=new Set();this.run=null;this.scoreGame=null;this.wasPlaying=false;this.rewardPending=false;this.duckUntil=0;this.shotUntil=0;}
 init(){try{if(!this.ctx){this.ctx=new(globalThis.AudioContext||globalThis.webkitAudioContext||globalThis.window?.AudioContext||globalThis.window?.webkitAudioContext)();const c=this.ctx;this.master=c.createGain();this.master.gain.value=.32;this.compressor=c.createDynamicsCompressor();this.compressor.threshold.value=-16;this.compressor.ratio.value=4;this.compressor.connect(c.destination);this.master.connect(this.compressor);this.scoreBus=c.createGain();this.scoreBus.gain.value=0;this.scoreBus.connect(this.master);this.frontBus=c.createGain();this.frontBus.gain.value=0;this.frontBus.connect(this.master);this.effectsBus=c.createGain();this.effectsBus.gain.value=1;this.effectsBus.connect(this.master);this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const values=this.noise.getChannelData(0);for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1;}if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});}catch{this.ctx=null;}if(this.ctx&&this.enabled()&&!this.pulseShot){try{this.pulseShot=createPulse(this.ctx,this.effectsBus||this.master);}catch{/* Keep audio available; the shot path can retry. */}}}
 track(source,nodes,end,output,gain){
  const voice={source,nodes,output,gain,end:end+.03};
  this.voices.add(voice);this.nodes=this.voices.size;this.peakNodes=Math.max(this.nodes,this.peakNodes);
  source.onended=()=>{if(!this.voices.delete(voice))return;for(const node of nodes)node.disconnect();this.nodes=this.voices.size;};
  source.stop(voice.end);
 }
 retireBus(output){
  if(!output||!this.ctx)return;
  const end=this.ctx.currentTime+.055;
  for(const voice of this.voices)if(voice.output===output&&voice.end>end){
   // End abandoned phrases after a short per-voice fade, without muting active SFX.
   const gain=voice.gain;
   if(gain?.cancelScheduledValues&&gain.linearRampToValueAtTime){
    const t=this.ctx.currentTime;
    if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);
    else{const value=gain.value;gain.cancelScheduledValues(t);gain.setValueAtTime(value,t);}
    gain.linearRampToValueAtTime(.0001,end);
   }
   voice.end=end;voice.source.stop(end);
  }
 }
 note(f,duration,type,volume,time,slide=0,cutoff=0,attack=.008,output=this.effectsBus||this.master){
  if(!this.ctx||!this.enabled()||this.ctx.state!=='running')return;const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,time);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),time+duration);g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),time+Math.min(attack,duration*.4));g.gain.exponentialRampToValueAtTime(.0001,time+duration);const nodes=[o,g];o.connect(g);if(cutoff){const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=cutoff;g.connect(filter);filter.connect(output);nodes.push(filter);}else g.connect(output);o.start(time);this.track(o,nodes,time+duration,output,g.gain);
 }
 noiseHit(duration,volume,time,frequency=2000,type='highpass',output=this.effectsBus||this.master){
  if(!this.ctx||!this.enabled()||this.ctx.state!=='running')return;const c=this.ctx,s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=this.noise;f.type=type;f.frequency.setValueAtTime(frequency,time);g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(volume,time+.006);g.gain.exponentialRampToValueAtTime(.0001,time+duration);s.connect(f);f.connect(g);g.connect(output);s.start(time,.1);this.track(s,[s,f,g],time+duration,output,g.gain);
 }
 destruction(size,t,pressurized=false){
  // Larger hulls decay more slowly and resonate lower at similar peak levels.
  const [frequency,duration]=[[186,.115],[143,.19],[99,.31],[72,.49]][size];
  this.note(frequency,duration,'sine',.055,t,frequency*.57,frequency*4,.009+size*.005);
  this.noiseHit(duration*.45,.035,t,frequency*4,'bandpass');
  if(pressurized){
   this.noiseHit(.17,.047,t+.045,550,'lowpass');
   this.note(116,.24,'sine',.027,t+.065,83,390,.014);
  }
 }
 effect(type,event={}){
  if(!this.ctx||!this.enabled())return;
  if(type==='shot'){if(this.ctx.state==='running'){this.pulseShot??=createPulse(this.ctx,this.effectsBus||this.master);if(this.pulseShot.shot())this.shotUntil=this.ctx.currentTime+.050;}return;}
  const size=type==='hiveDown'||type==='dockOffline'||event.enemyType==='boss'?3:
   event.enemyType==='tank'?2:['gunner','hunter'].includes(event.enemyType)?1:0;
  const group=type==='kill'?'kill'+size:type==='shieldBlock'?'shieldHit':type;
  const t=this.ctx.currentTime,interval={kill0:.12,kill1:.16,kill2:.24,kill3:.40,hiveDown:.45,dockOffline:.45,escortLost:.14,pickup:.12,shieldHit:.12,hurt:.14,implosion:.16,enemyShot:.20,materialStone:.12,materialMetal:.095,materialMineral:.23,uiBrowse:.075,dockHit:.22}[group]||0;
  if(t-(this.last[group]??-10)<interval)return;
  this.last[group]=t;
  const motif=(notes,dur=.28,mix=.05,gap=.07)=>{
   for(const [i,n] of notes.entries()){
    const f=440*2**((n-69)/12),at=t+i*gap;
    this.note(f,dur,'triangle',mix,at,0,1600,.022);
    this.note(f*2,dur*.36,'sine',mix*.30,at,0,2600,.005);
   }
  };
  if(type==='uiBrowse'){motif([62],.10,.037);this.noiseHit(.032,.026,t,1520,'bandpass');}
  else if(type==='uiBack'){motif([57,50],.13,.037,.045);}
  else if(type==='uiConfirm'){motif([50,57,62],.32,.075,.074);}
  else if(type==='hangarOpen'){motif([50,57,65],.53,.067,.095);this.noiseHit(.115,.035,t,760,'bandpass');}
  else if(type==='launchCue'){
   motif([38,45,50,57],.67,.12,.13);
   this.noiseHit(.48,.059,t,680,'lowpass');
  }
  else if(type==='materialStone'){this.noiseHit(.095,.09,t,990,'bandpass');this.note(155,.085,'triangle',.033,t,0,760);}
  else if(type==='materialMetal'){this.noiseHit(.076,.054,t,2350,'bandpass');this.note(336,.13,'sine',.066,t);}
  else if(type==='materialMineral'){motif([57,69],.24,.045,.050);this.noiseHit(.165,.083,t,1480,'bandpass');}
  else if(type==='enemyShot'){this.noiseHit(.067,.054,t,1480,'bandpass');this.note(183,.088,'triangle',.049,t,0,950);}
  else if(type==='dockHit'){this.noiseHit(.19,.081,t,440,'lowpass');this.note(145,.19,'sine',.051,t);}
  else if(type==='dockLaunch'||type==='rendezvousDone'){motif([50,57,62],.32,.065,.085);}
  else if(type==='hiveAlarm'||type==='hiveRelief'){
   motif(type==='hiveRelief'?[45,51,45]:[50,51,45],.36,.072,.105);
  }
  else if(type==='rendezvousClear'){motif([57,62],.27,.063,.085);}
  else if(type==='implosion'){this.noiseHit(.093,.032,t,470,'lowpass');this.note(88,.24,'sine',.044,t+.025,38,290,.033);}
  else if(type==='hurt'){this.noiseHit(.045,.074,t,1430,'bandpass');this.note(141,.127,'sine',.067,t+.002,116,430,.003);}
  else if(['kill','hiveDown','dockOffline','escortLost'].includes(type)){this.destruction(size,t,type==='dockOffline');}
  else if(['bombBurst','dead'].includes(type)){this.noiseHit(.4,.22,t,950,'lowpass');this.note(75,.28,'sine',.25,t,30);}
  else if(type==='missile'||type==='dash'){this.noiseHit(.28,.11,t,1600,'bandpass');this.note(95,.23,'sawtooth',.03,t,380,1200);}
  else if(type==='pulse'){this.noiseHit(.75,.15,t,1500,'lowpass');this.note(48,.8,'sine',.34,t,160);this.note(392,.65,'triangle',.045,t,1568,1800);}
  else if(type==='shieldHit'||type==='shieldBlock'){this.noiseHit(.065,.047,t,1770,'bandpass');this.note(825,.119,'sine',.024,t,773,0,.009);}
  else if(type==='shieldEmpty'){this.noiseHit(.35,.15,t,1500,'lowpass');[98,73.4].forEach((f,i)=>this.note(f,.22,'triangle',.08,t+i*.12));}
  else if(type==='shieldLow'){[440,440].forEach((f,i)=>this.note(f,.08,'sine',.075,t+i*.17));}
  else if(type==='laserCharge'){this.noiseHit(1,.065,t,1800,'bandpass');this.note(180,.95,'sawtooth',.05,t,1200,1600,.35);}
  else if(type==='laserLock'){
   this.note(1060,.086,'triangle',.16,t,830,2600,.007);
   this.note(440,.105,'sine',.084,t+.007,0,0,.009);
  }
  else if(type==='pickup'){[784,1174].forEach((f,i)=>this.note(f,.15,'sine',.06,t+i*.025));}
  else if(['evolution','overload','sector','reserve','victory','commanderDefeated'].includes(type)){[293.66,440,587.33].forEach((f,i)=>this.note(f,.5,'triangle',.07,t+i*.1,0,2000));this.noiseHit(.3,.06,t,3200);}
 }
 combatCue(type){
  if(!this.ctx||!this.enabled())return;
  if(['kill','graze','pickup'].includes(type))this.rewardPending=true;
  if(type==='laserLock')this.duckUntil=Math.max(this.duckUntil,this.ctx.currentTime+.44);
  else if(['laserCharge','shieldLow','shieldEmpty','hurt','hiveAlarm','hiveRelief','dockOffline'].includes(type)){
   this.duckUntil=this.ctx.currentTime+(type==='laserCharge'?1:.55);
  }
 }
 mixGain(bus,target,tau){
  const param=bus?.gain;if(!param||this.gainTargets.get(param)===target)return;
  this.gainTargets.set(param,target);
  const t=this.ctx.currentTime;
  if(param.linearRampToValueAtTime){
   const start=param.value;
   if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);
   else param.cancelScheduledValues?.(t);
   param.setValueAtTime(start,t);
   param.linearRampToValueAtTime(target,t+tau);
  }else param.setTargetAtTime(target,t,tau);
 }
 frontScore(scene){
  const c=this.ctx,bus=this.frontBus;if(!bus)return;
  if(!scene||c.state!=='running'){this.mixGain(bus,0,.05);if(this.frontScene)this.retireBus(bus);this.frontScene='';return;}
  const hangar=scene==='hangar',volume=this.levels().music;
  this.mixGain(bus,(hangar?.66:.83)*volume,.16);
  if(!this.frontScene){this.frontNext=c.currentTime+.02;this.frontBar=0;}
  this.frontScene=scene;
  if(c.currentTime+.16<this.frontNext)return;
  const bar=this.frontBar++%4,t=Math.max(this.frontNext,c.currentTime+.012),root=[50,51,43,45][bar],tint=hangar?780:1250;
  this.frontNext=t+(hangar?4.6:4.15);
  const pitch=n=>440*2**((n-69)/12);
  this.note(pitch(root-12),3.52,'triangle',.132,t,0,590,.36,bus);
  this.note(pitch(root+7),3.4,'sawtooth',.047,t+.045,0,tint,.56,bus);
  const phrase=[[62,65,69],[63,67,65],[62,67,70],[61,64,57]][bar];
  for(const [i,n] of phrase.entries()){
   const start=t+.22+i*(hangar?.69:.50);
   this.note(pitch(n),2.05,'triangle',hangar?.048:.077,start,0,1650,.051,bus);
   this.note(pitch(n+12),.45,'sine',.029,start,0,2350,.008,bus);
  }
 }
 radioDuck(){if(this.ctx)this.duckUntil=Math.max(this.duckUntil,this.ctx.currentTime+.65);}
 campaignBeat(slot,bar,t,tick,tension,tone){
  const hz=n=>440*2**((n-69)/12);
  // Eight-bar cue: Dm / Bb / Gm / A, then a climbing orchestral answer.
  const root=[38,34,43,45,38,34,43,45][bar];
  const chord=[0,bar%4===3?4:3,7];
  const lead=[[62,69,65],[65,70,74],[67,74,70],[69,73,76],[69,74,77],[70,77,82],[74,79,82],[76,81,85]][bar];
  const steps=[0,7,12,7,3,7,14,12,0,7,15,12,7,3,10,7];
  const raw=steps[slot],interval=raw===3?chord[1]:raw===15?12+chord[1]:raw;
  const pulse=slot%4===0||slot===7||slot===11;
  // Layered bowed-string ostinato, with breath between sixteenth notes.
  const n=hz(root+24+interval);
  tone(n,tick*(pulse?1.52:.94),'sawtooth',(pulse?.18:.10)*(1+.15*tension),t,1780+tension*1650,.016);
  if(slot%2===0)tone(n*.995,tick*1.4,'triangle',.11,t+.006,2150,.023);
  if(slot===0||slot===6||slot===8||slot===14){
   tone(hz(root-12),tick*(slot%8===0?5.6:2),'triangle',.27,t,765,.031);
   tone(hz(root),tick*(slot%8===0?5.1:1.9),'sawtooth',.085,t,355,.036);
  }
  const kick=slot===0||slot===8||tension>.62&&(slot===3||slot===11||slot===14);
  if(kick){
   this.note(122,.18,'sine',.30,t,39,210,.004,this.scoreBus);
   if(slot%8===0)this.noiseHit(.028,.064,t,2900,'bandpass',this.scoreBus);
  }
  if(slot===4||slot===12){
   this.noiseHit(.16,.19,t,2100,'bandpass',this.scoreBus);
   this.note(180,.11,'triangle',.095,t,89,610,.005,this.scoreBus);
  }else if(tension>.53&&slot%4===2)this.noiseHit(.038,.043,t,6500,'highpass',this.scoreBus);
  if(bar>=4&&(slot===0||slot===6||slot===12)){
   const pitch=hz(lead[slot===0?0:slot===6?1:2]),strong=tension>.60;
   tone(pitch,tick*(strong?5:3.8),'triangle',strong?.22:.105,t,1960,.042);
   tone(pitch*(strong?.5:1.003),tick*4.3,'sawtooth',strong?.095:.048,t+.022,1400,.043);
  }
  if(slot===0&&(bar===0||bar===4)){
   for(const step of [0,chord[1],7])tone(hz(root+12+step),tick*9.7,'sawtooth',.055,t,1050,.066);
  }
 }
 music(game,scene=''){
  const c=this.ctx,enabled=this.enabled(),playing=!!game&&game.state==='playing'&&enabled;if(!c)return;
  const level=this.levels();
  this.mixGain(this.effectsBus,level.effects,.08);
  this.mixGain(this.master,!enabled?0:playing?.32:.26,.12);
  this.frontScore(!game&&enabled?scene:'');
  if(this.run&&this.run!==game){
   this.retireBus(this.scoreBus);this.run=null;this.scoreGame=null;this.wasPlaying=false;
  }
  if(!playing||c.state!=='running'){
   if(this.wasPlaying)this.retireBus(this.scoreBus);
   if(this.run&&(game?.state==='dead'||game?.state==='victory')){this.retireBus(this.scoreBus);this.run=null;this.scoreGame=null;}
   this.wasPlaying=false;this.rewardPending=false;this.next=c.currentTime;
   this.mixGain(this.scoreBus,0,.03);return;
  }
  if(this.run!==game){this.run=game;this.step=0;this.next=c.currentTime;}
  if(!this.wasPlaying){this.wasPlaying=true;this.next=c.currentTime;}
  const siege=game.director.phase==='siege'||game.player.overloadTime>0;
  const relief=game.director.phase==='recovery';
  const pressure=Math.min(1,Math.max(0,game.director.pressure||0));
  const campaign=game.mode==='campaign'||game.mode==='endless'||game.mode==='duel';
  const chase=!!game.interceptMission?.courier&&!game.interceptMission?.result;
  const threatened=game.enemies?.some(e=>!e.dead&&e.warning<=0&&e.hp>0)||game.boss?.hp>0;
  const targetTension=(chase||siege||threatened)?.94:relief?.48:.49+pressure*.27;
  if(this.scoreGame!==game){this.scoreGame=game;this.scoreTension=targetTension;}
  this.scoreTension+=(targetTension-this.scoreTension)*.035;
  const tension=this.scoreTension;
  const bpm=campaign?139+19*tension:(relief?62:siege?84:70)+pressure*4;
  const tick=60/bpm/(campaign?4:2);
  const duck=c.currentTime<this.duckUntil;
  const shot=c.currentTime<this.shotUntil;
  const scoreMix=campaign?(duck?.88:shot?1.24:1.47):(duck?.32:shot?.59:.76);
  this.mixGain(this.scoreBus,scoreMix*level.music,duck?.03:shot?.025:.15);
  const tone=(f,d,type,vol,t,cutoff=0,attack=.008)=>this.note(f,d,type,vol,t,0,cutoff,attack,this.scoreBus);
  while(this.next<c.currentTime+.12){
   const t=Math.max(this.next,c.currentTime),step=this.step++,slot=step%8,bar=Math.floor(step/8)%4;
   if(campaign){
    this.campaignBeat(step%16,Math.floor(step/16)%8,t,tick,tension,tone);
    if(this.rewardPending&&step%16===0){tone(880,.45,'sine',.025,t,2110,.03);this.rewardPending=false;}
    this.next=t+tick;continue;
   }
   // D minor / E-flat / G minor / A7. Motif ends on the unresolved leading tone.
   const root=[50,51,43,45][bar],third=bar===3?4:3;
   const hz=n=>440*2**((n-69)/12),pitch=interval=>hz(root+interval);
   if(slot===0){
    tone(pitch(-12),tick*6.4,'triangle',.14,t,550,.21);
    tone(pitch(7),tick*5.8,'triangle',.071,t,980,.35);
    const notes=bar===1?[7,12,16]:bar===3?[7,10,16]:[third+12,19];
    for(const [i,n] of notes.entries())
     tone(pitch(n),tick*6.1,'sawtooth',.025,t+i*.044,relief?630:1040,.37);
   }
   if(slot===0||slot===3||slot===6&&!relief){
    const motifs=[[62,63,69],[67,65,63],[62,67,70],[69,67,61]];
    const f=hz(motifs[bar][slot===0?0:slot===3?1:2]);
    tone(f,tick*1.8,'triangle',.10,t,2000,.026);
    tone(f*2,tick*.40,'sine',.032,t,3000,.005);
   }
   if(siege&&(slot===2||slot===5)){
    tone(pitch(12+(slot===2?0:7)),tick*.72,'triangle',.052,t,940,.025);
   }
   if(this.rewardPending&&(slot===0||slot===4)){
    tone(pitch(19),tick*1.6,'sine',.039,t,1950,.04);
    this.rewardPending=false;
   }
   this.next=t+tick;
  }
 }
}
