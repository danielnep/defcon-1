export function directorAudio(){
 let ctx,master, muted=false,nextNote=0,part=0;const active=new Set();
 const melody=[45,52,57,60,43,50,55,59,41,48,53,57,40,47,52,55];
 function prime(){
  if(!ctx){
   const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return;
   ctx=new C();master=ctx.createGain();
   master.gain.value=muted?0:.28;master.connect(ctx.destination);
  }
  if(!muted&&ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 function voice(freq,duration,volume,wave,time,glide=freq){
   if(!ctx||muted||active.size>=22)return;
   const source=ctx.createOscillator(),env=ctx.createGain();
   source.type=wave;source.frequency.setValueAtTime(freq,time);
   source.frequency.exponentialRampToValueAtTime(glide,time+duration);
   env.gain.setValueAtTime(.0001,time);env.gain.linearRampToValueAtTime(volume,time+.018);
   env.gain.exponentialRampToValueAtTime(.0001,time+duration);
   source.connect(env);env.connect(master);active.add(source);
   source.onended=()=>{active.delete(source);source.disconnect();env.disconnect();};
   source.start(time);source.stop(time+duration+.02);
 }
 const tone=(note)=>440*2**((note-69)/12);
 return {prime,mute(flag){muted=!!flag;if(ctx)master.gain.setTargetAtTime(muted?0:.28,ctx.currentTime,.06);},
 play(events=[],music=true){
  if(!ctx||muted||ctx.state!=='running')return;
  const t=ctx.currentTime;
  if(music&&t>=nextNote){
   const s=part++%melody.length,f=tone(melody[s]);voice(f,.53,.050,'triangle',t);if(!(s%4))voice(f/2,.94,.046,'sine',t);
   nextNote=t+.33;
  }
  for(const e of events){
   if(e==='fire')voice(418,.075,.064,'triangle',t,188);
   if(e==='enemyFire')voice(229,.1,.058,'sine',t,167);
   if(e==='rupture')voice(146,.34,.18,'triangle',t,92);
   if(e==='corridor'){voice(342,.15,.10,'sine',t);voice(495,.23,.13,'sine',t+.12);}
   if(e==='intercept'){voice(395,.28,.14,'triangle',t);voice(592,.44,.12,'triangle',t+.12);}
   if(e==='impactEarth'||e==='playerHit')voice(76,.3,.13,'sine',t,49);
   if(e==='repair')voice(560,.34,.09,'sine',t,840);
   if(e==='wave'||e==='mother')voice(102,.59,.14,'triangle',t,148);
  }
 },
 stop(){if(!ctx)return;for(const source of active){try{source.stop(ctx.currentTime+.035);}catch{}}nextNote=0;}}
}
