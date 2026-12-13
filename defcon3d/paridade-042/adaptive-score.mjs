const TRACKS=['DEFCON1_Pulse_Drive.ogg','DEFCON1_Gravity_Break.ogg'];
export class AdaptiveScore{
 constructor(){this.buffers=null;this.loading=null;this.failed=false;this.attempts=0;this.retryAt=0;this.voices=[];this.intense=null;this.offset=0;this.startedAt=0;}
 prepare(ctx){
  if(this.buffers||this.loading||this.failed||ctx.currentTime<this.retryAt||typeof ctx.decodeAudioData!=='function'||typeof fetch!=='function')return;
  this.attempts++;
  this.loading=Promise.all(TRACKS.map(async name=>{
   const response=await fetch(new URL('./music/'+name,import.meta.url));
   if(!response.ok)throw Error('Music unavailable');
   return ctx.decodeAudioData(await response.arrayBuffer());
  })).then(buffers=>{
   if(buffers.some(b=>Math.abs(b.duration-25.6)>.05))throw Error('Unaligned music loops');
   this.buffers=buffers;
  }).catch(()=>{this.failed=this.attempts>=3;this.retryAt=ctx.currentTime+2**this.attempts;}).finally(()=>{this.loading=null;});
 }
 stop(ctx,reset=false){
  if(this.voices.length&&ctx&&Number.isFinite(ctx.currentTime))
   this.offset=(this.offset+Math.max(0,ctx.currentTime-this.startedAt))%25.6;
  if(reset)this.offset=0;
  for(const {source,gain} of this.voices){
   const dispose=()=>{try{source.disconnect();gain.disconnect();}catch{}};
   if(ctx?.state==='running'&&gain.gain.linearRampToValueAtTime){
    const now=ctx.currentTime,end=now+.055,p=gain.gain;
    if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now);
    else{p.cancelScheduledValues?.(now);p.setValueAtTime(p.value,now);}
    p.linearRampToValueAtTime(0,end);source.onended=dispose;
    try{source.stop(end);}catch{dispose();}
   }else{try{source.stop();}catch{}dispose();}
  }
  this.voices=[];this.intense=null;
 }
 update(ctx,bus,game,intense){
  this.prepare(ctx);
  if(!this.buffers)return false;
  if(!this.voices.length){
   const start=ctx.currentTime+.015;this.startedAt=start;
   for(const [i,buffer] of this.buffers.entries()){
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;source.loop=true;source.loopEnd=Math.min(25.6,buffer.duration);
    gain.gain.value=0;source.connect(gain);gain.connect(bus);
    source.start(start,this.offset);this.voices.push({source,gain});
   }
  }
  if(this.intense!==intense){
   const now=ctx.currentTime;this.intense=intense;
   for(const [i,{gain}] of this.voices.entries()){
    const p=gain.gain,target=i===Number(intense)?.55:0;
    if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now);
    else{p.cancelScheduledValues?.(now);p.setValueAtTime(p.value,now);}
    p.linearRampToValueAtTime(target,now+.8);
   }
  }
  return true;
 }
}
