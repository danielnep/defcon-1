import {rate,pcm} from './pulse-data.mjs';
export const MAX_VOICES=2, VOICE_GAIN=.65;
// output: existing game SFX bus, downstream of master/mute settings.
export function createPulse(context,output){
 const bytes=atob(pcm), buffer=context.createBuffer(1,bytes.length/2,rate), data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++){let n=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8);data[i]=(n>=32768?n-65536:n)/32768;}
 // Excite a damped, moving resonance with the existing air transient.
 // The resonator loses energy between impulses instead of sustaining a note.
 let previous=0,older=0,peak=0;
 const damping=.976;
 for(let i=0;i<data.length;i++){
  const t=i/rate,air=data[i];
  const center=580+1280*Math.exp(-t/.026);
  const angle=2*Math.PI*center/rate;
  const resonant=2*damping*Math.cos(angle)*previous-damping*damping*older
   +(1-damping)*Math.sin(angle)*air;
  older=previous;previous=resonant;
  const attack=Math.min(1,t/.0025);
  const tail=Math.max(0,1-t/.105);
  data[i]=attack*tail*(.35*air+3.1*resonant);
  peak=Math.max(peak,Math.abs(data[i]));
 }
 if(peak>0)for(let i=0;i<data.length;i++)data[i]*=.19/peak;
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
