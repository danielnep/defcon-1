export const LESSONS={
 space:{name:'Profundidade do espaço',icon:'◇',category:'PILOTAGEM',copy:'O fundo distante move devagar. Desvie das pedras nítidas no plano de voo.',tip:'Vórtex e inimigos também desviam de obstáculos. Contato de cascos não causa dano.',demo:'flight',focus:'player'},
 capacitor:{name:'Energia amarela',icon:'ϟ',category:'SUPRIMENTO',copy:'Inimigos com marca amarela deixam 25% de carga ao serem destruídos.',tip:'Colete quatro cargas. Barra cheia ativa seis segundos de Descarga Capacitiva.',demo:'overload',focus:'player'},
 boltPattern:{name:'Disparo linear',icon:'—',category:'AMEAÇA',copy:'O feixe segue em linha reta. Cruze sua trajetória depois que passar.',tip:'A luz no canhão avisa antes do ataque.',demo:'scout',focus:'scout'},
 fanPattern:{name:'Leque de disparos',icon:'⋔',category:'AMEAÇA',copy:'Três trajetórias com intervalos. Procure a passagem entre os feixes.',tip:'Prisma intercepta projéteis; pulso abre espaço.',demo:'gunner',focus:'gunner'},
 missilePattern:{name:'Míssil guiado',icon:'↗',category:'AMEAÇA',copy:'Faz curvas limitadas para perseguir. Mude de direção para escapar.',tip:'Tem velocidade menor que sua nave. O impulso ajuda a romper a perseguição.',demo:'hunter',focus:'hunter'},
 grenadePattern:{name:'Granada espacial',icon:'◉',category:'AMEAÇA',copy:'Flutua no espaço. Ao receber um tiro, anuncia a explosão com um anel.',tip:'Você tem 0,85 segundo para sair. A explosão também atinge inimigos.',demo:'tank',focus:'tank'},
 flight:{name:'Você pilota',icon:'↗',category:'PILOTAGEM',copy:'Arraste para curvar. Solte para seguir no mesmo rumo.',tip:'A nave avança sozinha. A/D ou ←/→ no computador.',demo:'flight',focus:'player'},
 aim:{name:'Alinhou. Disparou.',icon:'⌖',category:'PILOTAGEM',copy:'Coloque o inimigo à frente. Os canhões atiram sozinhos.',tip:'Você faz a mira ao pilotar. A nave não vira sozinha.',demo:'weapon',focus:'player'},
 dash:{name:'Impulso',icon:'»',category:'HABILIDADE',copy:'Acelera para a frente e protege você por um instante.',tip:'Toque em IMPULSO ou use Espaço. Recarga: 4,4 s.',demo:'dash',focus:'dash'},
 pulse:{name:'Pulso',icon:'◎',category:'HABILIDADE',copy:'Atinge vários inimigos e apaga os projéteis ao redor.',tip:'Toque em PULSO ou use E. Evolua para desarmar bombas.',demo:'pulse',focus:'pulse'},
 pulseAdvanced:{name:'Pulso ampliado',icon:'◎',category:'HABILIDADE',copy:'Agora a onda desarma bombas e desacelera os inimigos.',tip:'Use a área ampliada para abrir uma saída do cerco.',demo:'pulse',focus:'pulse'},
 weapon:{name:'Canhões evoluídos',icon:'⌖',category:'ARMAMENTO',copy:'Novos canhões e mais cadência. O fogo continua frontal.',tip:'Cada evolução muda a quantidade de disparos na tela.',demo:'weapon',focus:'player'},
 assault:{name:'Escolta Vórtex',icon:'↗',category:'ESCOLTA',copy:'Luta por perto, desvia e protege sua nave.',tip:'Retorna quando você se afasta. Tem integridade própria e pode se sacrificar.',demo:'assault',focus:'assault'},
 interceptor:{name:'Módulo Prisma',icon:'⬡',category:'PROTEÇÃO',copy:'Acoplado à nave. Intercepta projéteis próximos em varreduras rápidas.',tip:'Cada nível remove mais projéteis e amplia o alcance.',demo:'interceptor',focus:'interceptor'},
 guardian:{name:'Escudo Égide',icon:'◈',category:'PROTEÇÃO',copy:'Gasta uma carga para bloquear um acerto na sua nave.',tip:'As cargas recarregam. Níveis maiores guardam mais cargas.',demo:'guardian',focus:'guardian'},
 shield:{name:'Escudo',icon:'⬡',category:'SUPRIMENTO',copy:'Protege contra acertos por 3 segundos após a coleta.',tip:'A moldura azul mostra a proteção. O HUD mostra o tempo.',demo:'shield',focus:'player'},
 overload:{name:'Descarga Capacitiva',icon:'ϟ',category:'HABILIDADE',copy:'Energia amarela enche a barra. Ao chegar a 100%, os canhões ganham força por seis segundos.',tip:'Só inimigos marcados em amarelo deixam essa energia. O timer mostra a descarga.',demo:'overload',focus:'player'},
 repair:{name:'Reparo',icon:'+',category:'SUPRIMENTO',copy:'Pegue o símbolo verde para recuperar integridade.',tip:'A nave começa com 180. A barra mostra quanto ainda resta.',demo:'repair',focus:'player'},
 energy:{name:'Energia',icon:'◇',category:'SUPRIMENTO',copy:'Recarrega o impulso e adianta 5 segundos do pulso.',tip:'Colete o núcleo azul e confira os botões de habilidades.',demo:'energy',focus:'pulse'},
 core:{name:'Núcleos',icon:'◇',category:'SUPRIMENTO',copy:'Colete núcleos dourados para comprar melhorias no hangar.',tip:'O hangar conserva as compras neste aparelho.',demo:'core'},
 reserve:{name:'Reserva emergencial',icon:'◈',category:'PROTEÇÃO',copy:'Impede um abate uma única vez e recupera 10% da integridade.',tip:'Quando o HUD diz CONSUMIDA, a reserva não pode salvar de novo.',demo:'guardian',focus:'player'},
 progress:{name:'Sua nave evolui',icon:'↗',category:'EVOLUÇÃO',copy:'Abates dão 4 XP; bombardeiros dão 6. Desvios por pouco dão 2.',tip:'As metas de XP e voo estão na barra. Pausas não contam. Níveis duram a missão.',demo:'assault'},
 scout:{name:'Sonda hostil',icon:'!',category:'AMEAÇA',copy:'Unidade ágil. Observe a arma e a trajetória antes de se aproximar.',tip:'Desvie do disparo. Alinhe os canhões para responder.',demo:'scout',focus:'scout'},
 hunter:{name:'Caçador',icon:'!',category:'AMEAÇA',copy:'Caçador veloz. Pode flanquear, perseguir ou circular.',tip:'Mude de rumo. A luz no canhão anuncia o próximo ataque.',demo:'hunter',focus:'hunter'},
 gunner:{name:'Plataforma de fogo',icon:'!',category:'AMEAÇA',copy:'Plataforma armada. Mantém distância e varia os ataques.',tip:'Atravesse um intervalo entre os tiros ou use o pulso.',demo:'gunner',focus:'gunner'},
 tank:{name:'Bombardeiro',icon:'!',category:'AMEAÇA',copy:'Unidade blindada. Mais resistência, menor velocidade.',tip:'Afaste-se do anel laranja. Pulso II desarma granadas.',demo:'tank',focus:'tank'},
 boss:{name:'O Núcleo',icon:'!',category:'AMEAÇA',copy:'Alterna tiros em leque, anéis e ataques combinados.',tip:'Desvie pelos intervalos e mantenha o reator à frente.',demo:'boss',focus:'boss'}
};
const circle=(c,x,y,r,color,width=1)=>{c.beginPath();c.arc(x,y,Math.max(0,r),0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
// A separate visual simulation. This never advances or mutates the real battle.
export class GuideDemo {
 constructor(canvas,renderer,key,level=1){this.canvas=canvas;this.c=canvas.getContext('2d');this.renderer=renderer;this.key=key;this.level=level;this.t=0;canvas.width=640;canvas.height=280;}
 ship(kind,x,y,size=23,angle=-Math.PI/2){const c=this.c;c.save();c.translate(x,y);c.rotate(angle);this.renderer.ship(c,size,kind);c.restore();}
 draw(dt){
  this.t+=Math.min(dt,.05);const c=this.c,w=640,h=280,t=this.t%3,a=t/3;const key=this.key;
  c.clearRect(0,0,w,h);c.fillStyle='#090611';c.fillRect(0,0,w,h);for(let i=0;i<24;i++){c.fillStyle='#a090b440';c.fillRect((i*97)%640,(i*61)%280,1,1);}
  c.textAlign='center';c.font='18px monospace';c.fillStyle='#8cb0cd';c.fillText('DEMONSTRAÇÃO',320,25);
  const ownX=key==='tank'?320-Math.min(1,t/1.4)*70:320,ownY=210;
  if(key==='flight'||key==='dash'){const x=180+a*260,y=190-Math.sin(a*Math.PI)*100;circle(c,x,y,37,'#82e9ff40');this.ship('player',x,y,25,-.5-a*2);c.fillStyle='#91dfff';c.fillText(key==='dash'?'IMPULSO → PROTEÇÃO BREVE':this.controls==='sides'?'SEGURE UM LADO → CURVA · SOLTE → CONTINUA':'ARRASTE → CURVA · SOLTE → CONTINUA',320,258);return;}
  this.ship('player',ownX,ownY,24);
  if(['assault','interceptor','guardian','shield'].includes(key)){
    const role=key==='shield'?'guardian':key;const moduleX=role==='assault'?245:role==='interceptor'?302:338,moduleY=role==='assault'?184:210;this.ship(role,moduleX,moduleY,role==='assault'?15:6);circle(c,moduleX,moduleY,role==='assault'?24:10,role==='interceptor'?'#c4a0ff80':'#80e8ff55');
    if(key==='assault'){this.ship('scout',245,65,20,Math.PI/2);for(let i=0;i<this.level;i++){c.fillStyle='#b5f4ff';c.fillRect(242+i*6,175-(t*160)%100,3,17);}c.fillStyle='#a5f0ff';c.fillText('VÓRTEX DISPARA SOZINHA',320,258);}
    else if(key==='interceptor'){const y=55+Math.min(t,1.4)*85;if(t<1.4){c.fillStyle='#ff7055';c.fillRect(318,y-10,3,18);}if(t>1.15&&t<1.6){c.strokeStyle='#c4a0ff';c.lineWidth=3;c.beginPath();c.moveTo(302,210);c.lineTo(320,y);c.stroke();circle(c,320,y,12,'#fff');}c.fillStyle='#c4a0ff';c.fillText('PRISMA REMOVE O PROJÉTIL',320,258);}
    else{const radius=38+Math.sin(t*3)*2;circle(c,320,210,radius,key==='shield'?'#80e8ff':'#81ffd8',2);if(t<1.5){c.fillStyle='#ff7055';c.fillRect(318,45+t*80,3,18);}else circle(c,320,169,12+(t-1.5)*20,'#81ffd8',2);c.fillStyle='#81ffd8';c.fillText(key==='shield'?'ESCUDO · 3 SEGUNDOS':'ÉGIDE BLOQUEIA → CARGA RECARREGA',320,258);}
  }else if(key==='pulse'){
    for(const [x,y]of[[200,100],[330,70],[435,125]]){if(t*110<Math.hypot(x-320,y-210)+20)this.ship('scout',x,y,17,Math.PI/2);if(t*110<Math.hypot(x-320,y+35-210)){c.fillStyle='#ff6854';c.beginPath();c.arc(x,y+35,4,0,7);c.fill();}}if(this.level>=2&&t*110<Math.hypot(120,-20))circle(c,440,190,45,'#ffa56b',2);circle(c,320,210,t*110,'#80e8ff',3);c.fillStyle='#a5f0ff';c.fillText(this.level>=2?'ONDA AMPLIADA → BOMBA DESARMADA':'UMA ONDA → VÁRIOS ALVOS',320,258);
  }else if(['scout','hunter','gunner','tank','boss'].includes(key)){
    this.ship(key,320,78,key==='boss'?34:24,Math.PI/2);
    if(key==='tank'){const gx=345,gy=135+t*7;circle(c,gx,gy,8,'#ffa56b',2);if(t<1.25){c.fillStyle='#eaffff';c.fillRect(gx-1.5,gy+35-(t*35),3,15);}else if(t<2.1){circle(c,gx,gy,56,'#ffa56b',2);c.fillStyle='#ffa56b';c.fillText(Math.max(0,.85-(t-1.25)).toFixed(1)+'s',gx,gy-15);}else circle(c,gx,gy,56+(t-2.1)*40,'#ffbd9b',2);}else{const count=key==='gunner'?3:key==='boss'?7:1;for(let i=0;i<count;i++){const d=i-(count-1)/2,x=320+d*t*30+(key==='hunter'?Math.sin(t*2)*28:0),y=112+t*50;c.fillStyle='#ff745c';c.fillRect(x-1.5,y-10,3,18);}}c.fillStyle='#ffab91';c.fillText(key==='tank'?'ATIRE → DETONAÇÃO · SAIA DO ANEL':'TRAJETÓRIAS HOSTIS → DESVIE',320,258);
  }else if(['repair','energy','core'].includes(key)){
    const color=key==='repair'?'#85f4b2':key==='core'?'#ffd087':'#80e8ff';circle(c,320,95+t*35,12,color,2);c.fillStyle=color;c.font='23px monospace';c.fillText(key==='repair'?'+':'◇',320,102+t*35);c.font='18px monospace';c.fillText('APROXIME A NAVE → COLETA AUTOMÁTICA',320,258);
  }else if(key==='overload'){
    const charged=t>=1.5;c.fillStyle='#7c673c';c.fillRect(235,38,170,5);c.fillStyle='#ffde86';c.fillRect(235,38,170*Math.min(1,t/1.5),5);c.font='15px monospace';c.fillText(charged?`DESCARGA · ${(6-(t-1.5)).toFixed(1)}s`:`CARGA ${Math.floor(Math.min(1,t/1.5)*100)}%`,320,63);
    if(!charged){this.ship('scout',185,107,18,Math.PI/2);circle(c,185,107,26,'#ffd087');const x=185+Math.min(1,t/1.5)*135,y=123+Math.min(1,t/1.5)*87;c.fillStyle='#ffe6a0';c.fillText('ϟ',x,y);c.fillText('ENERGIA AMARELA → BARRA DE CARGA',320,258);}else{this.ship('scout',320,103,18,Math.PI/2);for(const x of [306,319,332]){c.fillStyle='#fff1bb';c.fillRect(x,180-((t-1.5)*190)%60,3,23);}circle(c,320,210,33,'#ffda91');c.fillStyle='#ffd087';c.fillText('100% → SEIS SEGUNDOS DE CANHÕES FORTES',320,258);}c.font='18px monospace';
  }else{
    this.ship('scout',320,65,22,Math.PI/2);const count=key==='overload'?3:this.level>=3?4:this.level>=2?3:2;for(let i=0;i<count;i++){c.fillStyle=key==='overload'?'#ffe0a0':'#b8f7ff';c.fillRect(310+i*7,185-(t*180)%105,3,21);}if(key==='overload'){circle(c,320,65,(t*45)%70,'#ffd087',2);this.ship('scout',415,65,18,Math.PI/2);}c.fillStyle=key==='overload'?'#ffd087':'#a5f0ff';c.fillText(key==='overload'?'BARRA 100% → SEIS SEGUNDOS DE DESCARGA':'ALVO À FRENTE → CANHÕES AUTOMÁTICOS',320,258);
  }
 }
}
