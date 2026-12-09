// On-demand guided tour. The simulation is paused only by an explicit user action.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function spotlightGeometry(rect,w,h,cardW,cardH,pad=7){
 const left=clamp(rect.left-pad,0,w),top=clamp(rect.top-pad,0,h);
 const right=clamp(rect.right+pad,left,w),bottom=clamp(rect.bottom+pad,top,h);
 const margin=12,gap=12;
 const x=clamp((left+right-cardW)/2,margin,Math.max(margin,w-cardW-margin));
 const below=h-bottom-margin-gap,above=top-margin-gap;
 let y;
 if(below>=cardH)y=bottom+gap;
 else if(above>=cardH)y=top-cardH-gap;
 else y=below>=above?clamp(bottom+gap,margin,h-cardH-margin):clamp(top-cardH-gap,margin,h-cardH-margin);
 // On very short screens, use free horizontal space before overlapping the item.
 let cx=x;
 if(below<cardH&&above<cardH){
  if(w-right-gap-margin>=cardW){cx=right+gap;y=clamp((top+bottom-cardH)/2,margin,h-cardH-margin);}
  else if(left-gap-margin>=cardW){cx=left-cardW-gap;y=clamp((top+bottom-cardH)/2,margin,h-cardH-margin);}
 }
 return {left,top,width:right-left,height:bottom-top,x:cx,y};
}
const menuSteps=[
 {id:'campaign-mode',title:'Escolha sua missão',copy:'Campanha defende a Terra em cinco setores. Infinito busca o recorde; Voo Livre explora o sistema; Duelo enfrenta um rival.'},
 {id:'survival-mode',title:'Sua regra de sobrevivência',copy:'No modo normal, casco zero encerra a missão. A reserva oferece um resgate por partida.'},
 {id:'hangar',title:'Evolução permanente',copy:'Plasma da exploração e dos objetivos, além do minério extraído dos asteroides, financiam melhorias no hangar.'},
 {id:'start',title:'Decolar',copy:'Escolha a dificuldade e inicie. As melhorias conquistadas durante a missão não exigem uma tela de escolha.'}
];
const playSteps=[
 {id:'flight-telemetry',title:'Integridade e escudo',copy:g=>`Casco ${Math.ceil(g.player.hp)}/${g.player.maxHp}; escudo ${Math.ceil(g.player.shield)}/${g.player.maxShield}. Células azuis repõem o escudo. Kits verdes reparam o casco.`},
 {id:'flight-mission',title:'Objetivo atual',copy:'A prioridade muda conforme a missão. Complete o objetivo para avançar sem interromper o voo.'},
 {id:'orbital-minimap',title:'Radar orbital',copy:'Localize a Terra, aliados, hostis e objetivos. O botão no canto amplia a visão orbital.'},
 {id:'wing-console',title:'Comando da ala',copy:'Distribua caças entre defesa e ataque. Recolher chama a ala de volta; não recupera sua vida.'},
 {id:'evolution-hud',title:'Próxima evolução',copy:g=>g.progression.next?`XP ${g.progression.xp}/${g.progression.next.xp}. Abates e manobras premiam habilidade; fragmentos tecnológicos dos inimigos dão XP extra. Ao cumprir os requisitos, o sistema é instalado automaticamente.`:'Todos os sistemas desta missão evoluíram.'},
 {id:'pulse',title:'Pulso',copy:'Libera uma onda de energia próxima. O indicador informa a recarga. Use E no teclado ou toque neste botão.'},
 {id:'dash',title:'Impulso',copy:'Acelera a nave na direção do bico. Use espaço no teclado, o botão ou o gesto de impulso da pilotagem.'},
 {id:'desktop-commands',title:'Atalhos de combate',copy:'E aciona o pulso, Espaço o impulso, G o cabo equipado, F o poder disponível e Q alterna poderes. Os indicadores mostram a recarga; nenhum deles é um botão.'},
 {id:'pause',title:'Pausa e revisão',copy:'A pausa é voluntária. Você pode consultar o manual e este guia sempre que precisar.'}
];
export class SpotlightGuide{
 constructor(get,onClose){this.get=get;this.onClose=onClose;this.active=false;this.steps=[];this.index=0;}
 open(game){
  this.game=game;this.steps=(game?playSteps:menuSteps).filter(step=>{
   const el=this.get(step.id);return el?.getClientRects?.().length>0&&el.getBoundingClientRect().width>0;
  });
  if(!this.steps.length)return false;
  this.active=true;this.index=0;this.previousFocus=document.activeElement;
  const overlay=this.get('spotlight-guide');overlay.hidden=false;
  this.get('spotlight-prev').onclick=()=>this.move(-1);
  this.get('spotlight-next').onclick=()=>this.move(1);
  this.get('spotlight-close').onclick=()=>this.close();
  this.show();this.get('spotlight-next').focus({preventScroll:true});return true;
 }
 move(delta){if(!this.active)return;if(this.index+delta>=this.steps.length){this.close();return;}this.index=clamp(this.index+delta,0,this.steps.length-1);this.show();}
 show(){
  const step=this.steps[this.index],target=this.get(step.id);
  target.scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'instant'});
  this.get('spotlight-step').textContent=`GUIA DE VOO · ${this.index+1}/${this.steps.length}`;
  this.get('spotlight-title').textContent=step.title;
  this.get('spotlight-copy').textContent=typeof step.copy==='function'?step.copy(this.game):step.copy;
  this.get('spotlight-prev').disabled=this.index===0;
  this.get('spotlight-next').textContent=this.index===this.steps.length-1?'CONCLUIR':'PRÓXIMO';
  this.layout();
 }
 layout(){
  if(!this.active)return;
  const target=this.get(this.steps[this.index].id),hole=this.get('spotlight-hole'),card=this.get('spotlight-card');
  if(!target?.getBoundingClientRect)return;
  const r=target.getBoundingClientRect(),c=card.getBoundingClientRect(),g=spotlightGeometry(r,innerWidth,innerHeight,c.width,c.height);
  Object.assign(hole.style,{left:g.left+'px',top:g.top+'px',width:g.width+'px',height:g.height+'px'});
  Object.assign(card.style,{left:g.x+'px',top:g.y+'px'});
 }
 key(e){
  if(!this.active)return false;
  if(e.key==='Escape'){e.preventDefault();this.close();return true;}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();this.move(e.key==='ArrowRight'?1:-1);return true;}
  if(e.key==='Tab'){
   const buttons=['spotlight-close','spotlight-prev','spotlight-next'].map(this.get).filter(b=>!b.disabled);
   const i=buttons.indexOf(document.activeElement);e.preventDefault();buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
  }
  return true;
 }
 close(){
  if(!this.active)return;this.active=false;this.get('spotlight-guide').hidden=true;this.onClose();
  if(this.previousFocus?.getClientRects?.().length)this.previousFocus.focus({preventScroll:true});
 }
}
