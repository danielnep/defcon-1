export const LESSONS={
 flight:{name:'Você pilota',icon:'↗',category:'PILOTAGEM',copy:'Arraste para curvar. Solte para seguir no mesmo rumo.',tip:'A nave avança sozinha. A/D ou ←/→ no computador.',demo:'flight',focus:'player'},
 aim:{name:'Alinhou. Disparou.',icon:'⌖',category:'PILOTAGEM',copy:'Coloque o inimigo à frente. Os canhões atiram sozinhos.',tip:'Você faz a mira ao pilotar. A nave não vira sozinha.',demo:'weapon',focus:'player'},
 dash:{name:'Impulso',icon:'»',category:'HABILIDADE',copy:'Acelera para a frente e protege você por um instante.',tip:'Toque em IMPULSO ou use Espaço. Recarga: 4,4 s.',demo:'dash',focus:'dash'},
 pulse:{name:'Pulso',icon:'◎',category:'HABILIDADE',copy:'Atinge vários inimigos e apaga os projéteis ao redor.',tip:'Toque em PULSO ou use E. Evolua para desarmar bombas.',demo:'pulse',focus:'pulse'},
 pulseAdvanced:{name:'Pulso ampliado',icon:'◎',category:'HABILIDADE',copy:'Agora a onda desarma bombas e desacelera os inimigos.',tip:'Use a área ampliada para abrir uma saída do cerco.',demo:'pulse',focus:'pulse'},
 weapon:{name:'Canhões evoluídos',icon:'⌖',category:'ARMAMENTO',copy:'Novos canhões e mais cadência. O fogo continua frontal.',tip:'Cada evolução muda a quantidade de disparos na tela.',demo:'weapon',focus:'player'},
 assault:{name:'Escolta Vórtex',icon:'↗',category:'ESCOLTA',copy:'Ataca automaticamente os inimigos próximos.',tip:'Evolui de um para três disparos. Você continua pilotando.',demo:'assault',focus:'assault'},
 interceptor:{name:'Escolta Prisma',icon:'⬡',category:'ESCOLTA',copy:'Intercepta projéteis que se aproximam de você.',tip:'Cada nível remove mais projéteis e amplia o alcance.',demo:'interceptor',focus:'interceptor'},
 guardian:{name:'Escolta Égide',icon:'◈',category:'ESCOLTA',copy:'Gasta uma carga para bloquear um acerto na sua nave.',tip:'As cargas recarregam. Níveis maiores guardam mais cargas.',demo:'guardian',focus:'guardian'},
 shield:{name:'Escudo',icon:'⬡',category:'SUPRIMENTO',copy:'Protege contra acertos por 3 segundos após a coleta.',tip:'A moldura azul mostra a proteção. O HUD mostra o tempo.',demo:'shield',focus:'player'},
 overload:{name:'Sobrecarga',icon:'ϟ',category:'SUPRIMENTO',copy:'Seis segundos de canhões potentes e explosões em cadeia.',tip:'Pegue o raio dourado. Cada explosão pode atingir outro inimigo.',demo:'overload',focus:'player'},
 repair:{name:'Reparo',icon:'+',category:'SUPRIMENTO',copy:'Pegue o símbolo verde para recuperar integridade.',tip:'A nave começa com 180. A barra mostra quanto ainda resta.',demo:'repair',focus:'player'},
 energy:{name:'Energia',icon:'◇',category:'SUPRIMENTO',copy:'Recarrega o impulso e adianta 5 segundos do pulso.',tip:'Colete o núcleo azul e confira os botões de habilidades.',demo:'energy',focus:'pulse'},
 core:{name:'Núcleos',icon:'◇',category:'SUPRIMENTO',copy:'Colete núcleos dourados para comprar melhorias no hangar.',tip:'O hangar conserva as compras neste aparelho.',demo:'core'},
 reserve:{name:'Reserva emergencial',icon:'◈',category:'PROTEÇÃO',copy:'Impede um abate uma única vez e recupera 10% da integridade.',tip:'Quando o HUD diz CONSUMIDA, a reserva não pode salvar de novo.',demo:'guardian',focus:'player'},
 progress:{name:'Sua nave evolui',icon:'↗',category:'EVOLUÇÃO',copy:'Abates dão 4 XP; bombardeiros dão 6. Desvios por pouco dão 2.',tip:'As metas de XP e voo estão na barra. Pausas não contam. Níveis duram a missão.',demo:'assault'},
 scout:{name:'Sonda hostil',icon:'!',category:'AMEAÇA',copy:'Persegue você e lança disparos vermelhos.',tip:'Desvie do tiro e da nave. Alinhe os canhões para responder.',demo:'scout',focus:'scout'},
 hunter:{name:'Caçador',icon:'!',category:'AMEAÇA',copy:'Lança mísseis que fazem curvas para seguir você.',tip:'Mude de rumo. Pulso e Prisma também removem mísseis.',demo:'hunter',focus:'hunter'},
 gunner:{name:'Plataforma de fogo',icon:'!',category:'AMEAÇA',copy:'Lança três disparos em leque e tenta manter distância.',tip:'Atravesse um intervalo entre os tiros ou use o pulso.',demo:'gunner',focus:'gunner'},
 tank:{name:'Bombardeiro',icon:'!',category:'AMEAÇA',copy:'Marca uma área e explode uma bomba após 2,2 segundos.',tip:'Saia do círculo laranja. Pulso II pode desarmar a bomba.',demo:'tank',focus:'tank'},
 boss:{name:'O Núcleo',icon:'!',category:'AMEAÇA',copy:'Alterna tiros em leque, anéis e ataques combinados.',tip:'Desvie pelos intervalos e mantenha o reator à frente.',demo:'boss',focus:'boss'}
};
export const BOOT_LESSONS=['flight','aim','dash','pulse','progress'];
const circle=(c,x,y,r,color,width=1)=>{c.beginPath();c.arc(x,y,Math.max(0,r),0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
// A separate visual simulation. This never advances or mutates the real battle.
export class GuideDemo {
 constructor(canvas,renderer,key,level=1){this.canvas=canvas;this.c=canvas.getContext('2d');this.renderer=renderer;this.key=key;this.level=level;this.t=0;canvas.width=640;canvas.height=280;}
 ship(kind,x,y,size=23,angle=-Math.PI/2){const c=this.c;c.save();c.translate(x,y);c.rotate(angle);this.renderer.ship(c,size,kind);c.restore();}
 draw(dt){
  this.t+=Math.min(dt,.05);const c=this.c,w=640,h=280,t=this.t%3,a=t/3;const key=this.key;
  c.clearRect(0,0,w,h);c.fillStyle='#071323';c.fillRect(0,0,w,h);c.strokeStyle='#70caff0c';c.lineWidth=1;for(let x=0;x<w;x+=32){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}for(let y=0;y<h;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
  c.textAlign='center';c.font='18px monospace';c.fillStyle='#8cb0cd';c.fillText('DEMONSTRAÇÃO',320,25);
  const ownX=320,ownY=210;
  if(key==='flight'||key==='dash'){const x=180+a*260,y=190-Math.sin(a*Math.PI)*100;circle(c,x,y,37,'#82e9ff40');this.ship('player',x,y,25,-.5-a*2);c.fillStyle='#91dfff';c.fillText(key==='dash'?'IMPULSO → PROTEÇÃO BREVE':this.controls==='sides'?'SEGURE UM LADO → CURVA · SOLTE → CONTINUA':'ARRASTE → CURVA · SOLTE → CONTINUA',320,258);return;}
  this.ship('player',ownX,ownY,24);
  if(['assault','interceptor','guardian','shield'].includes(key)){
    const role=key==='shield'?'guardian':key;this.ship(role,245,184,20);circle(c,245,184,34,role==='interceptor'?'#c4a0ff80':'#80e8ff55');
    if(key==='assault'){this.ship('scout',245,65,20,Math.PI/2);for(let i=0;i<this.level;i++){c.fillStyle='#b5f4ff';c.fillRect(242+i*6,175-(t*160)%100,3,17);}c.fillStyle='#a5f0ff';c.fillText('VÓRTEX DISPARA SOZINHA',320,258);}
    else if(key==='interceptor'){const y=55+Math.min(t,1.4)*85;if(t<1.4){c.fillStyle='#ff7055';c.beginPath();c.arc(320,y,6,0,7);c.fill();}if(t>1.15&&t<1.6){c.strokeStyle='#c4a0ff';c.lineWidth=3;c.beginPath();c.moveTo(245,184);c.lineTo(320,y);c.stroke();circle(c,320,y,12,'#fff');}c.fillStyle='#c4a0ff';c.fillText('PRISMA REMOVE O PROJÉTIL',320,258);}
    else{const radius=38+Math.sin(t*3)*2;circle(c,320,210,radius,key==='shield'?'#80e8ff':'#81ffd8',2);if(t<1.5){c.fillStyle='#ff7055';c.beginPath();c.arc(320,55+t*80,6,0,7);c.fill();}else circle(c,320,169,12+(t-1.5)*20,'#81ffd8',2);c.fillStyle='#81ffd8';c.fillText(key==='shield'?'ESCUDO · 3 SEGUNDOS':'ÉGIDE BLOQUEIA → CARGA RECARREGA',320,258);}
  }else if(key==='pulse'){
    for(const [x,y]of[[200,100],[330,70],[435,125]]){if(t*110<Math.hypot(x-320,y-210)+20)this.ship('scout',x,y,17,Math.PI/2);if(t*110<Math.hypot(x-320,y+35-210)){c.fillStyle='#ff6854';c.beginPath();c.arc(x,y+35,4,0,7);c.fill();}}if(this.level>=2&&t*110<Math.hypot(120,-20))circle(c,440,190,45,'#ffa56b',2);circle(c,320,210,t*110,'#80e8ff',3);c.fillStyle='#a5f0ff';c.fillText(this.level>=2?'ONDA AMPLIADA → BOMBA DESARMADA':'UMA ONDA → VÁRIOS ALVOS',320,258);
  }else if(['scout','hunter','gunner','tank','boss'].includes(key)){
    this.ship(key,320,78,key==='boss'?34:24,Math.PI/2);
    if(key==='tank'){circle(c,360,180,56,'#ffa56b',2);c.fillStyle='#ffa56b';c.fillText((2.2-t%2.2).toFixed(1)+'s',360,180);}else{const count=key==='gunner'?3:key==='boss'?7:1;for(let i=0;i<count;i++){const d=i-(count-1)/2,x=320+d*t*30+(key==='hunter'?Math.sin(t*2)*28:0),y=112+t*50;c.fillStyle='#ff745c';c.beginPath();c.arc(x,y,5,0,7);c.fill();}}c.fillStyle='#ffab91';c.fillText(key==='tank'?'ÁREA MARCADA → SAIA DO CÍRCULO':'TRAJETÓRIAS HOSTIS → DESVIE',320,258);
  }else if(['repair','energy','core'].includes(key)){
    const color=key==='repair'?'#85f4b2':key==='core'?'#ffd087':'#80e8ff';circle(c,320,95+t*35,12,color,2);c.fillStyle=color;c.font='23px monospace';c.fillText(key==='repair'?'+':'◇',320,102+t*35);c.font='18px monospace';c.fillText('APROXIME A NAVE → COLETA AUTOMÁTICA',320,258);
  }else{
    this.ship('scout',320,65,22,Math.PI/2);const count=key==='overload'?3:this.level>=3?4:this.level>=2?3:2;for(let i=0;i<count;i++){c.fillStyle=key==='overload'?'#ffe0a0':'#b8f7ff';c.fillRect(310+i*7,185-(t*180)%105,3,21);}if(key==='overload'){circle(c,320,65,(t*45)%70,'#ffd087',2);this.ship('scout',415,65,18,Math.PI/2);}c.fillStyle=key==='overload'?'#ffd087':'#a5f0ff';c.fillText(key==='overload'?'SEIS SEGUNDOS → EXPLOSÕES EM CADEIA':'ALVO À FRENTE → CANHÕES AUTOMÁTICOS',320,258);
  }
 }
}
