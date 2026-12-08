// Opt-in, in-memory frame stats. Nothing is stored or sent.
const SIZE=160;
const p95=values=>values.slice().sort((a,b)=>a-b)[Math.ceil(values.length*.95)-1]??0;
export class LocalPerformance{
 constructor(){this.setEnabled(false);}
 setEnabled(value){this.enabled=!!value;this.resetScene('');}
 resetScene(scene){this.scene=scene;this.samples=[];this.next=0;this.cursor=0;this.maximum=0;this.over50=0;this.over100=0;}
 observe(scene,elapsed,simulate,render){
  if(!this.enabled||elapsed<1||!Number.isFinite(elapsed))return;
  if(scene!==this.scene)this.resetScene(scene);
  this.maximum=Math.max(this.maximum,elapsed);
  if(elapsed>50)this.over50++;if(elapsed>100)this.over100++;
  this.samples[this.cursor]={elapsed,simulate,render};this.cursor=(this.cursor+1)%SIZE;
 }
 text(now,meta){
  if(!this.enabled||now<this.next)return null;
  this.next=now+320;
  if(this.samples.length<18)return this.scene+' · medindo os primeiros quadros…';
  const f=p95(this.samples.map(x=>x.elapsed)),d=p95(this.samples.map(x=>x.render)),s=p95(this.samples.map(x=>x.simulate));
  const median=this.samples.map(x=>x.elapsed).sort((a,b)=>a-b)[Math.floor(this.samples.length/2)]||1;
  const n=v=>v.toFixed(1).replace('.',',');
  return this.scene+' · '+meta.w+'×'+meta.h+' · céu '+meta.sky+'\n≈ '+Math.round(1000/median)+' FPS · 95% dos quadros ≤ '+n(f)+' ms\nDesenho '+n(d)+' ms · jogo/áudio '+n(s)+' ms · '+this.samples.length+' quadros recentes\nIntervalo máximo '+n(this.maximum)+' ms na cena\n'+this.over50+' acima de 50 ms · '+this.over100+' acima de 100 ms';
 }
}
