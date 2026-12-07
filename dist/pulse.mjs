import {rate,pcm} from './pulse-data.mjs';
export const MAX_VOICES=2, VOICE_GAIN=.65;
// output: existing game SFX bus, downstream of master/mute settings.
export function createPulse(context,output){
 const bytes=atob(pcm), buffer=context.createBuffer(1,bytes.length/2,rate), data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++){let n=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8);data[i]=(n>=32768?n-65536:n)/32768;}
 const bus=context.createGain();bus.connect(output);let voices=new Set(), disposed=false;
 function configure({volume=1,muted=false}={}){bus.gain.value=muted?0:Math.max(0,Math.min(1,Number.isFinite(volume)?volume:0));}
 function shot(){
  if(disposed||context.state!=='running'||bus.gain.value===0)return false;
  for(const v of voices)if(v.end<=context.currentTime)voices.delete(v);
  if(voices.size>=MAX_VOICES)return false;
  const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;gain.gain.value=VOICE_GAIN;source.connect(gain);gain.connect(bus);
  const v={source,end:context.currentTime+data.length/rate};voices.add(v);
  source.onended=()=>{voices.delete(v);source.disconnect();gain.disconnect();};
  try{source.start(context.currentTime);source.stop(v.end);}catch(e){voices.delete(v);source.disconnect();gain.disconnect();throw e;}return true;
 }
 function dispose(){if(disposed)return;disposed=true;for(const v of voices){try{v.source.stop();}catch{}}voices.clear();bus.disconnect();}
 configure();return {shot,configure,dispose};
}
