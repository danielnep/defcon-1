import {trackAnomaly,ANOMALY_SIGNAL} from './anomaly-map.mjs';
import {ARSENAL} from './hangar-arsenal.mjs';
import {openRewardLedger,transactReward,DEPOSIT_IDS} from './reward-ledger.mjs';
import {ruptureStatus,ruptureTarget} from './rupture-mission.mjs';
import {coreStatus} from './core-mission.mjs';
import {siegeGate,siegeStatus} from './siege-mission.mjs';
import {interceptStatus} from './intercept-mission.mjs';
import {contactStatus} from './contact-mission.mjs';
import {orderOrbitalWing,wingAllocation} from './orbital-defense.mjs';
import {orbitalEye,projectRadarContact} from './orbital-view.mjs';
import {LocalPerformance} from './local-performance.mjs';
import {surveyNames,surveyRoute,surveyOrbitSites} from './solar.mjs';
import {FLEET,shipSpec,normalizeFleet} from './fleet.mjs';
import {activatePower,powers,powerCount} from './encounters.mjs';
import {GameAudio} from './audio.mjs';
import {Game,SECTORS,clamp} from './engine.mjs';
import {Renderer} from './render.mjs';
import {IMPLOSION_TIME,shouldPlayCombatEffect} from './player-implosion.mjs';
import {LESSONS,GuideDemo} from './guide.mjs';
import {ESCORT_NAMES} from './escorts.mjs';
import {Memoria} from './agents/memoria/index.mjs';
import {migrateLegacySnapshot} from './progression.mjs';
import {joystickVector,JOYSTICK_SIZE,startTouchPilot,moveTouchPilot,touchPilotInput,releaseTouchPilot,mobileBriefing} from './controls.mjs';
import {watchWebRevision} from './web-revision.mjs';
import {FLIGHT_MODULES,moduleSpec} from './solo-variant.mjs';
import {visualSettings,visualControls,visualCards} from './orbital-style.mjs';
const $=id=>document.getElementById(id), STORAGE='defcon1-edition2016', pad=n=>String(Math.floor(n)).padStart(6,'0'), clock=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(Math.floor(n%60)).padStart(2,'0')}`;
const layoutChoice=new URLSearchParams(globalThis.location?.search||'').get('layout');
const touchLayout=()=>layoutChoice==='mobile'||(layoutChoice!=='desktop'&&typeof matchMedia==='function'&&matchMedia('(pointer: coarse), (max-width: 700px)').matches);
function syncLayout(){if(document.documentElement?.dataset)document.documentElement.dataset.layout=touchLayout()?'mobile':'desktop';}
syncLayout();
const defaults={cores:0,upgrades:{hull:0,cannon:0,pulse:0,magnet:0},records:{},achievements:[],sound:true,musicVolume:80,fxVolume:90,effects:true,tutorial:false,controls:'joystick',controlsVersion:0,difficulty:'pilot',checkpoint:null,reserveEnabled:false,seenLessons:[],flightModule:'standard',anomaly:false,mapAnomalies:true};
let data;try{data={...defaults,...JSON.parse(localStorage.getItem(STORAGE)||'{}')};}catch{data={...defaults};}
data.upgrades={...defaults.upgrades,...data.upgrades};for(const key of Object.keys(defaults.upgrades))data.upgrades[key]=clamp(Number(data.upgrades[key])||0,0,3)|0;data.cores=clamp(Number(data.cores)||0,0,1000000)|0;if(!data.records||typeof data.records!=='object')data.records={};if(!Array.isArray(data.achievements))data.achievements=[];if(!['cadet','pilot','ace'].includes(data.difficulty))data.difficulty='pilot';
if(!Array.isArray(data.seenLessons))data.seenLessons=[];
if(!['joystick','sides'].includes(data.controls))data.controls='joystick';
if(!Object.hasOwn(FLIGHT_MODULES,data.flightModule))data.flightModule='standard';
data.musicVolume=Number.isFinite(data.musicVolume)?clamp(data.musicVolume,0,100):80;data.fxVolume=Number.isFinite(data.fxVolume)?clamp(data.fxVolume,0,100):90;
data.anomaly=data.anomaly===true;data.reserveEnabled=data.reserveEnabled===true;
const inventoryKeys=['cores','upgrades','fleet','selectedShip','killRecords','records','achievements','checkpoint','seenLessons'];const inventory=()=>Object.fromEntries(inventoryKeys.map(k=>[k,data[k]]));const memory=new Memoria({legacy:inventory()});Object.assign(data,memory.inventory());normalizeFleet(data);
if(data.controlsVersion===3&&data.checkpoint?.progression)data.checkpoint.progression=migrateLegacySnapshot(data.checkpoint.progression);
let storageOK=true;const save=()=>{try{localStorage.setItem(STORAGE,JSON.stringify(data));memory.inventory(inventory());storageOK=memory.flush();}catch{storageOK=false;}};
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const renderer=new Renderer($('space'),{skyCanvas:document.querySelector?.('#gpu-sky'),sky2dCanvas:document.querySelector?.('#sky-2d')});renderer.visual=data.visual=visualSettings(data.visual);
renderer.effects=data.effects;let game=null,mode='campaign',modalKind='',last=performance.now(),accumulator=0,paidCores=0,hudTime=0,started=false,keys=new Set(),stick=null,bannerUntil=0,summaryDone=false,brakeTouch=false,guideDemo=null,lessonQueue=[],manualReturn='menu',nextLessonAt=0,evolutionUntil=0,evolutionQueue=[],perkReadyAt=0,selectedPerk=null,hangarPreview=null,shieldAlertUntil=0,activeEvolution=null,walletSaveAt=0;
let hangarBackdropDirty=true;
const frameProbe=new LocalPerformance(),framePanel=document.querySelector?.('#frame-diagnostics');
function toggleFrameProbe(){frameProbe.setEnabled(!frameProbe.enabled);if(framePanel){framePanel.hidden=!frameProbe.enabled;framePanel.textContent=frameProbe.enabled?'Medindo quadros…':'';}settings();}
const audio=new GameAudio({enabled:()=>data.sound,levels:()=>({music:data.musicVolume/100,effects:data.fxVolume/100})});
function menuTone(type){if(!data.sound)return;audio.init();audio.effect(type);}
function chooseMode(value){if(mode!==value)menuTone('uiBrowse');else if(!audio.ctx)menuTone('uiConfirm');mode=value;updateMenu();}
function cockpitMix(){
 const mk=(key,label,id)=>`<label class="setting-row mix-row" for="${id}"><span>${label}</span><input id="${id}" type="range" min="0" max="100" step="5" value="${data[key]}" /><output id="${id}-out" for="${id}">${data[key]}%</output></label>`;
 return `<div class="mix-bank"><div class="engineering-label">ÁUDIO / MIXAGEM</div>${mk('musicVolume','Trilha','volume-music')}${mk('fxVolume','Efeitos','volume-fx')}</div>`;
}
function bindCockpitMix(){
 for(const [id,key,cue] of [['volume-music','musicVolume','uiConfirm'],['volume-fx','fxVolume','uiBrowse']]){
  const slider=$(id);if(!slider)continue;
  slider.oninput=()=>{data[key]=clamp(Number(slider.value)||0,0,100);$(id+'-out').textContent=data[key]+'%';};
  slider.onchange=()=>{save();menuTone(cue);};
 }
}
const missionSignal=document.querySelector?.('#mission-signal');let missionSignalUntil=0;
const missionCard=document.querySelector?.('#mission-card');let missionCardUntil=0;
function showMissionCard(source,title,copy,tone='alert'){
 if(!missionCard)return;
 $('mission-card-source').textContent=source;
 $('mission-card-title').textContent=title;
 $('mission-card-copy').textContent=copy;
 missionCard.dataset.tone=tone;
 missionCard.hidden=false;
 missionCardUntil=performance.now()+(title==='Mensageiro em voo'?1500:source==='ALERTA VERMELHO'?1880:3600);audio.radioDuck?.();
}
function contactRadio(text){if(!missionSignal)return;missionSignal.textContent=text;missionSignal.hidden=false;missionSignalUntil=performance.now()+2900;}
function readHullShape(){
 try{return localStorage.getItem('defcon1-hull-'+memory.current.id)==='delta'?'delta':'arco';}
 catch{return 'arco';}
}
const MODE_BRIEF={
 campaign:'A frota caiu. Seu caça decola primeiro do cargueiro orbital. Intercepte os invasores e dê tempo para os outros caças saírem.',
 endless:'Defenda a órbita por quanto tempo conseguir. As ondas reagem ao seu desempenho e o seu melhor voo fica no painel.',
 flight:'Explore o atlas solar e pratique a pilotagem. Sem inimigos e sem pressão de combate.',
 duel:'Um duelo contra piloto da IA. Use a inércia para virar a mira sem perder velocidade.'
};
function updateMenu(){const brief=$('mode-brief');if(brief)brief.textContent=MODE_BRIEF[mode];$('survival-choice').classList.toggle('hidden',mode==='flight');$('survival-mode').value=data.reserveEnabled?'reserve':'normal';renderer.hullShape=readHullShape();renderer.menuShip=shipSpec(data.selectedShip);$('fleet-caption').textContent=`${renderer.menuShip.code} / ${renderer.menuShip.name.toUpperCase()}`;$('pilot-profile').innerHTML=memory.profiles.map(p=>`<option value="${p.id}">${escapeText(p.name)}</option>`).join('');$('pilot-profile').value=memory.current.id;const score=Number(data.records[`${mode}:${data.difficulty}`])||0;$('record').textContent=`RECORDE ${pad(score)}`;$('core-count').textContent=`${data.cores} cristais de plasma`;$('difficulty').value=data.difficulty;$('sound-label').textContent=data.sound?'ON':'OFF';$('sound').setAttribute('aria-label',data.sound?'Desativar som':'Ativar som');$('campaign-mode').classList.toggle('selected',mode==='campaign');$('endless-mode').classList.toggle('selected',mode==='endless');$('campaign-mode').setAttribute('aria-pressed',mode==='campaign');$('endless-mode').setAttribute('aria-pressed',mode==='endless');$('flight-mode').classList.toggle('selected',mode==='flight');$('flight-mode').setAttribute('aria-pressed',mode==='flight');$('duel-mode').classList.toggle('selected',mode==='duel');$('duel-mode').setAttribute('aria-pressed',mode==='duel');}
function clearInput(){keys.clear();stick=null;tapAssist=null;brakeTouch=false;if(game){game.setBrake(false);game.setInput(0,0);}$('joystick').style.display='none';}
function dismissSplash(){const splash=document.querySelector?.('#splash');if(!splash||splash.hidden)return;splash.hidden=true;document.documentElement.classList?.add('splash-dismissed');}
function showModal(kind,kicker,html,closable=true){dismissSplash();clearInput();guideDemo=null;modalKind=kind;hangarBackdropDirty=true;$('hangar-backdrop').classList.toggle('hangar-retained',kind==='hangar');$('modal').dataset.kind=kind;$('modal-kicker').textContent=kicker;$('modal-content').innerHTML=html;$('modal-close').classList.toggle('hidden',!closable);$('modal').classList.remove('hidden');const focus=$('modal').querySelector('button:not(.hidden):not(:disabled),select');if(focus)focus.focus({preventScroll:true});}
function hideModal(){guideDemo=null;hangarPreview=null;modalKind='';hangarBackdropDirty=true;$('hangar-backdrop').classList.remove('hangar-retained');$('modal').classList.add('hidden');}
function banner(text,duration=2.2){$('banner').textContent=text;$('banner').classList.add('show');bannerUntil=performance.now()+duration*1000;}
let rewardDB, rewardState=null;
const pendingReward=new Map();
const canStoreRewards=()=>!!globalThis.indexedDB;
const ledger=()=>rewardDB??=(openRewardLedger().catch(e=>{rewardDB=null;throw e;}));
const whichPilot=()=>memory.current.id;
function useRewardState(profile,state){
 if(profile!==whichPilot())return;
 rewardState=state;data.cores=state.wallet.cores;data.fleet=state.wallet.fleet;data.upgrades={...data.fleet[data.selectedShip]};save();updateMenu();
}
async function rewardAction(profile,action,legacy=null){
 const db=await ledger();
 if(legacy)await transactReward(db,profile,{type:'wallet:init',legacy});
 const result=await transactReward(db,profile,action);
 if(result.state.wallet)useRewardState(profile,result.state);
 return result;
}
function getRewardState(){
 const profile=whichPilot(),snapshot={cores:data.cores,fleet:data.fleet};
 return rewardAction(profile,{type:'wallet:init',legacy:snapshot});
}
function credit(){
 if(!game)return;
 const amount=Math.max(0,game.cores-paidCores);if(!amount)return;
 if(!canStoreRewards()){
  data.cores+=amount;paidCores=game.cores;save();updateMenu();return;
 }
 const run=game;if(run.creditPending)return;run.creditPending=true;
 const earned=run.cores,profile=run.rewardPilot??whichPilot(),legacy=profile===whichPilot()?{cores:data.cores,fleet:data.fleet}:null;
 rewardAction(profile,{type:'wallet:credit',runId:run.runId,earned,baseline:run.rewardBaseline??0},legacy)
  .then(r=>{if((r.changed||r.reason==='already-credited')&&run===game)paidCores=Math.max(paidCores,earned);})
  .catch(()=>{if(run===game)banner('CRÉDITO AGUARDANDO GRAVAÇÃO');})
  .finally(()=>{run.creditPending=false;});
}
const outboxKey=profile=>'defcon1-blackbox-pending-'+profile;
function captureBlackBox(profile,action){
 if(!canStoreRewards()||action?.mode!=='campaign'||!action.playerAlive||action.effectiveDamage<=0||pendingReward.has(profile))return Promise.resolve(false);
 try{localStorage.setItem(outboxKey(profile),JSON.stringify(action));}catch{}
 pendingReward.set(profile,true);
 return rewardAction(profile,action,profile===whichPilot()?{cores:data.cores,fleet:data.fleet}:null)
  .then(r=>{try{localStorage.removeItem(outboxKey(profile));}catch{}return r.changed;})
  .catch(()=>{if(profile===whichPilot())banner('CAIXA-PRETA AGUARDANDO GRAVAÇÃO · REABRA O HANGAR');return false;})
  .finally(()=>pendingReward.delete(profile));
}
const depositSites=DEPOSIT_IDS.map((id,i)=>Object.freeze({id,x:[0,590,-960,1360,-1930][i],y:[-650,-1110,-1750,-2540,-3260][i]}));
function updateDeposit(){
 if(!rewardState||!game||game.rewardPilot!==whichPilot())return null;
 const run=game,profile=whichPilot(),state=rewardState;
 run.rewardMarkers=depositSites.filter(s=>!state.deposits.includes(s.id));
 const target=run.rewardMarkers.reduce((a,b)=>!a||Math.hypot(b.x-run.player.x,b.y-run.player.y)<Math.hypot(a.x-run.player.x,a.y-run.player.y)?b:a,null);
 if(!target)return 'Depósitos recuperados';
 const dx=target.x-run.player.x,dy=target.y-run.player.y,gap=Math.hypot(dx,dy);
 if(gap<44&&!run.depositPending&&run.time>=(run.nextDepositRetry||0)){
  run.depositPending=true;run.nextDepositRetry=run.time+2;
  rewardAction(profile,{type:'deposit',mode:'flight',id:target.id})
   .then(r=>{if(r.changed&&run===game){audio.effect('pickup');banner('DEPÓSITO RECUPERADO / +1 CRISTAL');}})
   .catch(()=>{if(run===game)banner('DEPÓSITO NÃO SALVO · APROXIME-SE PARA TENTAR DE NOVO');})
   .finally(()=>{run.depositPending=false;});
 }
 return 'Sinal mineral '+['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8]+' '+Math.round(gap)+' u';
}
function checkpoint(){if(!game||game.mode!=='campaign'||game.state!=='playing')return;data.checkpoint={...(game.coreMission?.phase==='escape'?{coreEscape:true}:{}),runId:game.runId,stage:game.stage,difficulty:game.difficulty,score:game.score,kills:game.kills,killsByTier:{...game.killsByTier},ship:game.ship.id,flightModule:game.flightModule,flightConfig:game.flightConfig,arsenal:game.arsenal,rewardBaseline:game.rewardBaseline,anomaly:!!game.gravityField,mapAnomalies:!!game.anomalyMap,worldSeed:game.anomalyMap?.seed,upgrades:{...game.upgrades},shield:game.player.shield,nearMisses:game.nearMisses,cores:game.cores,hp:game.player.hp,perks:{...game.perks},time:game.time,reserveUsed:game.player.reserveUsed,reserveEnabled:game.reserveEnabled,overloadsUsed:game.overloadsUsed,maxChain:game.maxChain,progression:{...game.progression.snapshot(),powers:game.unlockedPowers}};save();}
function achievement(id){if(data.achievements.includes(id))return;data.achievements.push(id);save();banner(`CONQUISTA / ${id}`,2.5);}
let surveyed=new Set();
function loadSurvey(){
 let entries=[];
 try{entries=JSON.parse(localStorage.getItem('defcon1-survey-'+memory.current.id)||'[]');}catch{}
 surveyed=new Set(surveyNames.filter(name=>Array.isArray(entries)&&entries.includes(name)));
}
function updateSurvey(){
 const {sighting,next}=surveyRoute(game.player.x,game.player.y,surveyed,game.time);const mineral=updateDeposit();
 if(sighting&&!surveyed.has(sighting)){
  surveyed.add(sighting);
  try{localStorage.setItem('defcon1-survey-'+memory.current.id,JSON.stringify([...surveyed]));}catch{}
  banner('PLANETA IDENTIFICADO / '+sighting);
 }
 $('survey-status').textContent=surveyed.size+'/'+surveyNames.length+' planetas · '+(next?next.arrow+' '+next.name:'Atlas completo')+(mineral?' · '+mineral:'');
}
function surveySummary(){
 return '<section class="atlas-log"><h3>Atlas do piloto <span>'+surveyed.size+' / '+surveyNames.length+'</span></h3><ul>'+
  surveyNames.map(name=>'<li class="'+(surveyed.has(name)?'found':'')+'"><span aria-hidden="true">'+(surveyed.has(name)?'✓':'○')+'</span>'+name+'<span class="atlas-state">'+(surveyed.has(name)?' identificado':' por explorar')+'</span></li>').join('')+'</ul></section>';
}
let deathPresentation=null,tapAssist=null;
function controlBriefCount(){
 try{return Math.min(3,Math.max(0,Number(localStorage.getItem('defcon1-mobile-brief-'+memory.current.id))||0));}catch{return 0;}
}
function showControlBrief(){
 const hint=$('hint');
 hint.style.opacity='1';
 if(!touchLayout()){$('hud').classList.remove('control-brief-live');hint.classList.remove('control-brief');hint.textContent='A / D ou ← / →: curvar · S ou ↓: freio · Espaço: impulso';game.controlBriefUntil=game.time+4;return;}
 const count=controlBriefCount(),cue=mobileBriefing(data.controls,count);
 try{localStorage.setItem('defcon1-mobile-brief-'+memory.current.id,String(Math.min(3,count+1)));}catch{}
 game.controlBriefUntil=game.time+cue.seconds;$('hud').classList.add('control-brief-live');
 hint.classList.add('control-brief');hint.setAttribute('aria-label',cue.description);
 const turn=cue.mode==='joystick'?'<span><i>⟷</i> Joystick</span>':'<span><i>‹</i> Esquerda</span><span><i>›</i> Direita</span>';
 hint.innerHTML='<div class="control-trace">'+turn+'<span><i>⊙</i> '+(cue.training?'Centro · freio':'Freio')+'</span><span><i>↑</i> Impulso</span></div>'+
 (cue.training?'<small>'+cue.description+'</small>':'');
}
function touchLesson(key){
 if(!touchLayout())return null;
 if(key==='flight')return {copy:mobileBriefing(data.controls,0).description,tip:'Os gestos de freio e impulso são os mesmos nos dois modos. Troque só a direção em Ajustes.'};
 if(key==='dash')return {copy:'Deslize rápido para cima para impulsionar na direção da nave.',tip:'O botão IMPULSO também funciona. Arrasto curto do joystick só muda a direção.'};
 return null;
}
function startGame(cp=null){if(canStoreRewards())getRewardState().catch(()=>{});deathPresentation=null;if(missionCard)missionCard.hidden=true;dismissSplash();if(mode==="flight")loadSurvey();lessonQueue=[];nextLessonAt=0;evolutionQueue=[];evolutionUntil=0;activeEvolution=null;hideModal();audio.init();if(!cp)audio.effect('launchCue');clearInput();document.querySelector?.('#orbital-view')?.setAttribute('aria-pressed','false');game=new Game({mode,difficulty:cp?cp.difficulty:data.difficulty,ship:cp?.ship||data.selectedShip,upgrades:{...(cp?.upgrades||data.upgrades)},stage:cp?cp.stage:0,reserveUsed:cp?.reserveUsed,reserveEnabled:mode!=='flight'&&(cp?cp.reserveEnabled!==false:data.reserveEnabled),progression:cp?.progression,memory,runId:cp?.runId,flightModule:cp?(cp.flightModule||'standard'):data.flightModule,flightConfig:cp?.flightConfig??rewardState?.config??'original',arsenal:cp?.arsenal??rewardState?.arsenal??'none',anomaly:false,hazardMap:cp?.mapAnomalies??data.mapAnomalies,worldSeed:cp?.worldSeed,orbitalIntro:!cp||mode==='campaign'&&cp.stage===0,campaignObjectives:true,extendedCampaign:true,coreEscape:cp?.coreEscape===true});if(cp){game.score=Number(cp.score)||0;game.kills=Number(cp.kills)||0;game.nearMisses=Number(cp.nearMisses)||0;game.cores=Number(cp.cores)||0;game.time=Number(cp.time)||0;game.overloadsUsed=clamp(Number(cp.overloadsUsed)||0,0,100000)|0;game.maxChain=clamp(Number(cp.maxChain)||0,0,1000)|0;game.perks={...game.perks,...cp.perks};game.player.hp=clamp(Number(cp.hp)||game.player.maxHp,1,game.player.maxHp);game.player.shield=clamp(cp.shield===undefined?game.player.maxShield:Number(cp.shield)||0,0,game.player.maxShield);game.killsByTier={1:game.kills,2:0,3:0,...cp.killsByTier};}game.rewardPilot=whichPilot();game.rewardBaseline=cp?.rewardBaseline??game.cores;paidCores=game.cores;summaryDone=false;renderer.rockFragments.reset();renderer.labels=[];renderer.camera={x:0,y:0,zoom:1};renderer.effects=data.effects;game.resize(innerWidth,innerHeight);$('menu').classList.add('hidden');$('hud').classList.remove('hidden');$('hud').dataset.mode=mode;showControlBrief();started=true;accumulator=0;last=performance.now();checkpoint();updateHUD();if(missionSignal){missionSignal.hidden=mode!=='campaign'||!!cp;missionSignal.textContent='COMANDO ORBITAL · PROTEJA O CARGUEIRO';missionSignalUntil=performance.now()+2400;}data.tutorial=true;data.controlsVersion=5;save();if(mode==='flight'){queueLesson('flight');queueLesson('dash');}else{queueLesson('shield',{priority:true});queueLesson('flight');queueLesson('aim');queueLesson('dash');queueLesson('pulse');queueLesson('overload');queueLesson('space');}}
function launch(){if(canStoreRewards()&&!rewardState){getRewardState().finally(()=>launchReady()).catch(()=>{});return;}launchReady();}
function launchReady(){audio.init();if(mode==='campaign'&&data.checkpoint&&data.checkpoint.stage>0&&data.checkpoint.stage<=4){const cp=data.checkpoint;showModal('continue','SINAL RECUPERADO',`<h2 id="modal-title">Sua missão continua.</h2><p class="body-copy">Último ponto seguro: <span class="focus-detail">DEFCON ${5-cp.stage} / ${SECTORS[cp.stage].name}</span>.<br>Continue com ${shipSpec(cp.ship).name}, a dificuldade e as melhorias daquela missão.<br>Regra de sobrevivência: ${cp.reserveEnabled!==false?'Reserva de emergência':'Jogar normal'}.</p><button class="primary" id="resume-run"><span>RETOMAR MISSÃO</span><span>↗</span></button><button class="outline" id="new-run">COMEÇAR DO ZERO</button>`);$('resume-run').onclick=()=>startGame(cp);$('new-run').onclick=()=>startGame();}else startGame();}
function lessonHTML(key,{name,copy,level=1,button='ENTENDIDO. CONTINUAR.',buttonId='lesson-go',kicker=''}={}){
 const o=LESSONS[key],mobile=touchLesson(key);if(mobile)copy=mobile.copy;return `<div class="lesson-heading"><span class="lesson-icon" data-type="${o.category}">${o.icon}</span><div><small>${kicker||o.category}</small><h2 id="modal-title">${name||o.name}</h2></div></div><canvas id="guide-demo" aria-label="Demonstração animada: ${o.name}"></canvas><p class="lesson-copy">${copy||o.copy}</p><p class="lesson-tip">${mobile?.tip||o.tip}</p>${game?'<div class="safe-reading"><i></i> COMBATE PAUSADO · VOCÊ ESTÁ SEGURO</div>':''}<button id="${buttonId}" class="primary"><span>${button}</span><span>↗</span></button>`;
}
function attachDemo(key,level=1){guideDemo=new GuideDemo($('guide-demo'),renderer,LESSONS[key].demo,level);guideDemo.controls=data.controls;guideDemo.draw(0);}
function tutorial(){openManual();}
function queueLesson(key,detail={}){
 if(!LESSONS[key]||touchLayout()&&(key==='flight'||key==='dash'))return;
 if(data.seenLessons.includes(key)){if(detail.name)notifyEvolution({...detail,key,copy:detail.copy||LESSONS[key].copy});return;}
 if(!lessonQueue.some(o=>o.key===key)){if(detail.name){if(!data.seenLessons.includes(key))data.seenLessons.push(key);save();notifyEvolution({...detail,key,copy:detail.copy||LESSONS[key].copy});return;}if(detail.priority){lessonQueue.unshift({key,...detail});}else lessonQueue.push({key,...detail});}else if(detail.name)notifyEvolution(detail);
}
function showNextLesson(){
 if(!lessonQueue.length||game?.time<nextLessonAt||modalKind||game?.state!=='playing'||evolutionUntil||evolutionQueue.length)return;
 const item=lessonQueue.shift(),o=LESSONS[item.key];if(!data.seenLessons.includes(item.key))data.seenLessons.push(item.key);save();notifyEvolution({key:item.key,name:item.name||o.name,copy:item.copy||touchLesson(item.key)?.copy||o.copy});
}
function notifyEvolution(detail){if(detail.level){const index=evolutionQueue.findIndex(e=>!e.level);evolutionQueue.splice(index<0?evolutionQueue.length:index,0,detail);}else evolutionQueue.push(detail);if(!modalKind)showEvolution();}
function showEvolution(){
 if(!evolutionQueue.length||game?.time<nextLessonAt||evolutionUntil||modalKind||game?.state!=='playing')return;const detail=evolutionQueue.shift();activeEvolution=detail;
 $('evolution-toast-icon').textContent=LESSONS[detail.key]?.icon||'↗';$('evolution-toast-name').textContent=detail.name;$('evolution-toast-copy').textContent=detail.copy;$('evolution-toast').classList.remove('hidden');evolutionUntil=game.time+5;nextLessonAt=evolutionUntil+6;
}
function manualLevel(key){return game?.progression.levels[key==='pulseAdvanced'?'pulse':key]??(['weapon','pulse'].includes(key)?1:0);}
function openManual(from=null){
 if(from)manualReturn=from;else{manualReturn=game?.state==='playing'?'play':modalKind==='pause'?'pause':'menu';if(game?.state==='playing')game.pause();}
 const groups=['PILOTAGEM','HABILIDADE','ESCOLTA','ARMAMENTO','EVOLUÇÃO','SUPRIMENTO','PROTEÇÃO','AMEAÇA'];
 showModal('manual','MANUAL VISUAL',`<h2 id="modal-title">Tudo ao seu alcance.</h2><p class="manual-intro">Toque em um sistema para ver como ele funciona.</p>${groups.map(group=>`<div class="manual-category">${group}</div><div class="manual-grid">${Object.entries(LESSONS).filter(([,o])=>o.category===group).map(([key,o])=>`<button class="manual-card" data-lesson="${key}"><span class="manual-symbol">${o.icon}</span><strong>${o.name}</strong><small>${['assault','interceptor','guardian'].includes(key)?manualLevel(key)?'ATIVA · NÍVEL '+manualLevel(key):'A CONQUISTAR':data.seenLessons.includes(key)?'REVISAR':'VER DEMONSTRAÇÃO'}</small></button>`).join('')}</div>`).join('')}<button id="manual-return" class="primary"><span>${game?'VOLTAR À MISSÃO':'VOLTAR AO INÍCIO'}</span><span>↗</span></button>`);
 for(const b of $('modal-content').querySelectorAll('[data-lesson]'))b.onclick=()=>manualDetail(b.dataset.lesson);
 $('manual-return').onclick=closeManual;
}
function manualDetail(key){const level=manualLevel(key)||1;showModal('manual-detail','MANUAL / DEMONSTRAÇÃO',lessonHTML(key,{level,buttonId:'manual-back',button:'VOLTAR AO MANUAL'}));attachDemo(key,level);$('manual-back').onclick=()=>openManual(manualReturn);}
function closeManual(){if(manualReturn==='pause'){hideModal();if(game)game.resume();pause();}else if(game){resume();showNextLesson();}else hideModal();}

function pause(){if(!game||!game.pause())return;audio.effect('sector');showModal('pause','TRANSMISSÃO SUSPENSA',`<h2 id="modal-title">Respira.<br>O espaço espera.</h2>${game.mode==="flight"?surveySummary():`<p class="body-copy">DEFCON ${5-Math.min(game.stage,4)} · ${game.sector.name}<br>${pad(game.score)} pontos / ${game.kills} abates</p>`}<button id="continue" class="primary"><span>CONTINUAR</span><span>↗</span></button><button id="pause-manual" class="outline">MANUAL VISUAL</button><button id="exit" class="outline">VOLTAR AO INÍCIO</button><p class="credits">A campanha guarda o início do último setor. Núcleos coletados são preservados.</p>`);$('continue').onclick=()=>{resume();showNextLesson();};$('pause-manual').onclick=()=>openManual('pause');$('exit').onclick=toMenu;}
function resume(){hideModal();clearInput();if(game)game.resume();accumulator=0;last=performance.now();audio.init();}
function recordKills(){if(!game)return;data.killRecords.total=Math.max(data.killRecords.total,game.kills);for(const tier of [1,2,3])data.killRecords[tier]=Math.max(data.killRecords[tier],game.killsByTier[tier]);}
function toMenu(){recordKills();lessonQueue=[];nextLessonAt=0;evolutionQueue=[];evolutionUntil=0;activeEvolution=null;guideDemo=null;if(game&&!game.maestro.finished)game.maestro.memoria.update(game,game.maestro.observador.update(game),game.maestro.inventor.snapshot(),game.maestro.estrategista.snapshot());$('evolution-toast').classList.add('hidden');$('shield-alert').classList.remove('show');credit();if(game){const key=`${game.mode}:${game.difficulty}`;data.records[key]=Math.max(Number(data.records[key])||0,game.score);save();}hideModal();clearInput();game=null;$('hud').classList.add('hidden');$('menu').classList.remove('hidden');$('banner').classList.remove('show');updateMenu();$('start').focus({preventScroll:true});}
function intermission(event){
 credit();selectedPerk=null;perkReadyAt=performance.now()+1800;
 const options=[{key:'fire',title:'CADÊNCIA',desc:'Reduz o intervalo entre disparos em 0,03 s.'},{key:'damage',title:'PERFURAÇÃO',desc:'+5 de dano por disparo nesta missão.'},{key:'repair',title:'REPARO',desc:'Restaura 65 de integridade. O setor seguinte recupera 20 e reforça o escudo.'}];
 showModal('intermission',game.contactMission?'CARGUEIRO PROTEGIDO':game.interceptMission?'TRANSMISSÃO INTERROMPIDA':game.siegeMission?'ROTA ABERTA':game.ruptureMission?'VESPEIRO ABATIDO':'SETOR NEUTRALIZADO',`<h2 id="modal-title">Escolha uma melhoria.</h2><p class="body-copy mission-story">${SECTORS[Math.min(SECTORS.length-1,game.stage+1)].subtitle}</p><p class="body-copy">+${event.reward} cristais de plasma. O combate está pausado.</p><p id="choice-wait" class="choice-wait">Aguarde um instante…</p>${options.map(o=>`<button disabled aria-pressed="false" class="perk-choice outline" data-perk="${o.key}"><h3>${o.title}</h3><span>${o.desc}</span></button>`).join('')}<button id="perk-confirm" class="primary" disabled><span>OK · CONFIRMAR</span><span>↗</span></button>`,false);
 for(const button of $('modal-content').querySelectorAll('[data-perk]'))button.onclick=()=>{if(performance.now()<perkReadyAt||button.disabled)return;selectedPerk=button.dataset.perk;for(const b of $('modal-content').querySelectorAll('[data-perk]')){b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',b===button?'true':'false');}$('perk-confirm').disabled=false;};
 $('perk-confirm').onclick=()=>{if(performance.now()<perkReadyAt||!selectedPerk||game?.state!=='intermission')return;const key=selectedPerk;if(game.choosePerk(key)){hideModal();clearInput();accumulator=0;last=performance.now();checkpoint();notifyEvolution({key:key==='repair'?'repair':'weapon',name:key==='fire'?'Cadência reforçada':key==='damage'?'Perfuração reforçada':'Integridade restaurada',copy:key==='fire'?'Intervalo dos canhões reduzido em 0,03 segundo.':key==='damage'?'+5 de dano por disparo nesta missão.':'Reparo instalado. Confira sua integridade.'});}};
}
function updateChoice(now){if(modalKind!=='intermission'||now<perkReadyAt)return;for(const button of $('modal-content').querySelectorAll('[data-perk]'))button.disabled=false;$('choice-wait').textContent='Selecione e confirme no botão OK. Sem limite de tempo.';}

function results(victory){recordKills();
  if(summaryDone)return;lessonQueue=[];nextLessonAt=0;evolutionQueue=[];evolutionUntil=0;activeEvolution=null;summaryDone=true;credit();const key=`${game.mode}:${game.difficulty}`,old=Number(data.records[key])||0,newRecord=game.score>old;data.records[key]=Math.max(old,game.score);if(game.mode==='campaign'&&game.missionFailure!=='transmission'&&(victory||!(game.coreMission||game.ruptureMission)))data.checkpoint=null;if(victory)achievement('Sinal cortado');save();
  const newAwards=data.achievements.slice(-3);
  showModal('result',victory?'SINAL ENCERRADO':'MISSÃO ENCERRADA',`<h2 id="modal-title">${victory?(game.mode==='duel'?'Duelo vencido.':game.coreMission?'Terra a salvo.<br>Sinal recebido.':'O Núcleo caiu.<br>Você ainda está aqui.'):game.missionFailure==='transmission'?'O mensageiro escapou.<br>Ele alcançou o Vespeiro.':game.missionFailure==='dock'?'Cargueiro perdido.<br>A defesa orbital caiu.':'Nave abatida.<br>Prepare a próxima saída.'}</h2><div class="result-label">${newRecord?'NOVO RECORDE / ':''}${game.mode==='campaign'?'CAMPANHA':game.mode==='duel'?'DUELO':'INFINITO'} · ${{cadet:'CADETE',pilot:'PILOTO',ace:'ÁS'}[game.difficulty]}</div><div class="stats"><div class="stat"><span>PONTUAÇÃO</span><strong>${pad(game.score)}</strong></div><div class="stat"><span>ELIMINADOS / RECORDE ${data.killRecords.total}</span><strong>${game.kills}</strong></div>${[1,2,3].map(tier=>`<div class="stat"><span>NÍVEL ${tier} / RECORDE ${data.killRecords[tier]}</span><strong>${game.killsByTier[tier]}</strong></div>`).join('')}<div class="stat"><span>DESVIOS POR POUCO</span><strong>${game.nearMisses}</strong></div><div class="stat"><span>TEMPO DE VOO</span><strong>${clock(game.time)}</strong></div><div class="stat"><span>MAIOR CADEIA</span><strong>×${game.maxChain}</strong></div><div class="stat"><span>DESCARGAS CAPACITIVAS</span><strong>${game.overloadsUsed}</strong></div><div class="stat"><span>CRISTAIS GANHOS</span><strong>+${game.cores}</strong></div><div class="stat"><span>CRISTAIS NO HANGAR</span><strong>${data.cores}</strong></div></div>${!victory?showFlightRecap(game.flightRecap.view()):''}${upgradeProgressHTML()}${newAwards.map(a=>`<div class="achievement">↗ ${a}</div>`).join('')}<button id="retry" class="primary"><span>${victory?'VOAR DE NOVO':'TENTAR DE NOVO'}</span><span>↗</span></button><button id="result-hangar" class="outline">MELHORAR A NAVE</button><button id="result-home" class="outline">VOLTAR AO INÍCIO</button>`);
  $('retry').onclick=()=>startGame(!victory&&(game.coreMission||game.ruptureMission||game.missionFailure==='transmission')?data.checkpoint:null);$('result-home').onclick=toMenu;$('result-hangar').onclick=()=>{toMenu();hangar();};
}
const upgrades={hull:{name:'BLINDAGEM',description:'+15 de integridade e +20 de escudo por nível.',cost:[25,50,85]},cannon:{name:'SISTEMA DE ARMAS',description:'Mais cadência para o armamento desta nave.',cost:[30,60,100]},pulse:{name:'CAPACITOR DE PULSO',description:'Recarrega o pulso 1,5 s mais rápido por nível.',cost:[25,50,90]},magnet:{name:'COLETOR',description:'+30 de alcance de coleta por nível.',cost:[15,35,60]}};
function showFlightRecap(summary){
 if(!summary)return '';
 return `<section class="flight-recap"><h3>ÚLTIMOS ${summary.seconds.toFixed(1).replace('.',',')} s DE VOO</h3><p>Causa: <strong>${summary.cause}</strong></p><svg viewBox="0 0 300 88" role="img" aria-label="Sua trajetória nos últimos segundos"><polyline points="${summary.points}" fill="none" stroke="#95e7f4" stroke-width="2" stroke-linejoin="round"/><circle cx="150" cy="44" r="4" fill="#ff7951"/></svg><p>${summary.tip}</p></section>`;
}
function upgradeProgressHTML(){
  const candidates=Object.entries(upgrades).filter(([k])=>data.upgrades[k]<3).map(([key,o])=>({key,...o,price:o.cost[data.upgrades[key]]}));
  if(!candidates.length)return '<div class="upgrade-progress"><span>ENGENHARIA NO MÁXIMO</span></div>';
  const next=candidates.find(o=>o.key==='cannon'&&data.cores>=o.price)||candidates.filter(o=>data.cores>=o.price)[0]||candidates.sort((a,b)=>a.price-b.price)[0],ready=data.cores>=next.price,progress=Math.min(100,data.cores/next.price*100);
  return `<div class="upgrade-progress"><span>PRÓXIMA MELHORIA / ${next.name}</span><div class="progress-copy"><strong>${ready?'PRONTA PARA INSTALAR':`FALTAM ${next.price-data.cores} CRISTAIS`}</strong><small>${data.cores} / ${next.price}</small></div><div class="upgrade-track"><i style="width:${progress}%"></i></div></div>`;
}
function hangar(feedback='',shipId=data.selectedShip,loaded=false){
  if(!loaded&&canStoreRewards()){const profile=whichPilot();getRewardState().then(async()=>{let pending;try{pending=JSON.parse(localStorage.getItem(outboxKey(profile))||'null');}catch{}if(pending)await captureBlackBox(profile,pending);}).then(()=>{if(modalKind==='hangar'&&whichPilot()===profile&&hangarPreview?.id===shipId)hangar(feedback,shipId,true);}).catch(()=>{});}
  const arsenal=canStoreRewards()?'<div class="engineering-label">ARSENAL / EQUIPAMENTO ESPECIAL</div>'+Object.entries(ARSENAL).map(([id,kit])=>{
   const owned=rewardState?.weapons?.includes(id),active=rewardState?.arsenal===id;
   return '<div class="upgrade"><div class="upgrade-info"><h3>'+kit.name+'</h3><p>'+kit.description+'</p></div><button class="buy" data-arsenal="'+id+'" '+(active||(!owned&&data.cores<kit.price)?'disabled':'')+'>'+(active?'EQUIPADO':owned?'EQUIPAR':kit.price+' ◇')+'</button></div>';
  }).join('')+(rewardState?.arsenal&&rewardState.arsenal!=='none'?'<button class="outline" data-arsenal="none">RETIRAR EQUIPAMENTO ESPECIAL</button>':''):'';
  const configurations=rewardState?.blackBox?'<div class="engineering-label">CAIXA-PRETA / CONFIGURAÇÃO DE VOO</div><p class="body-copy">Interceptor: mais velocidade, menos escudo. Bastião: mais escudo, menos velocidade. Uma configuração por vez. Troca grátis.</p><div class="fleet-tabs" role="group" aria-label="Configuração de voo">'+[['original','Original'],['interceptor','Interceptor'],['bastiao','Bastião']].map(([id,name])=>'<button data-flight-config="'+id+'" aria-pressed="'+(rewardState.config===id)+'">'+name+'</button>').join('')+'</div>':'';
  const ship=shipSpec(shipId),index=FLEET.indexOf(ship),installed=data.fleet[ship.id];hangarPreview=ship;
  showModal('hangar','HANGAR / FROTA XF',`<h2 id="modal-title">Sua próxima saída.</h2>${feedback?`<div class="installed-upgrade">${feedback}</div>`:''}<div class="balance">${data.cores} <small>CRISTAIS DE PLASMA</small></div><div class="fleet-view"><canvas id="hangar-deck" aria-hidden="true"></canvas><canvas id="hangar-preview" aria-label="Nave ${ship.name}, nível base 1"></canvas><button id="ship-prev" class="fleet-arrow prev" aria-label="Nave anterior">‹</button><button id="ship-next" class="fleet-arrow next" aria-label="Próxima nave">›</button></div>${ship.kind==='player'?'<label class="setting-row">Casco da Vanguarda<select id="hull-shape"><option value="arco">Arco</option><option value="delta">Delta</option></select></label>':''}<div class="fleet-tabs" role="group" aria-label="Selecionar modelo">${FLEET.map((o,i)=>`<button data-ship="${o.id}" aria-pressed="${o.id===ship.id}" class="${o.id===ship.id?'selected':''}">${String(i+1).padStart(2,'0')}<span>${o.name}</span></button>`).join('')}</div><div class="ship-heading"><div><small>${ship.code} · NÍVEL BASE 1</small><h3>${ship.name}</h3></div><span>${data.selectedShip===ship.id?'EM USO':'DISPONÍVEL'}</span></div><p class="ship-copy">${ship.copy}</p><div class="ship-stats">${['ATAQUE','MOBILIDADE','ESCUDO'].map((label,i)=>`<div><span>${label}</span><i><b style="width:${ship.stats[i]}%;background:${ship.color}"></b></i></div>`).join('')}</div><button id="use-ship" class="outline" ${data.selectedShip===ship.id?'disabled':''}>${data.selectedShip===ship.id?'NAVE SELECIONADA':'USAR '+ship.name.toUpperCase()}</button>${configurations}${arsenal}<div class="engineering-label">MELHORIAS PERMANENTES / ${ship.name.toUpperCase()}</div>${Object.entries(upgrades).map(([key,o])=>{
    const level=installed[key],max=level>=3,cost=o.cost[level],gap=max?0:Math.max(0,cost-data.cores);
    return `<div class="upgrade"><div class="upgrade-info"><h3>${o.name}</h3><p>${o.description}</p><div class="pips">${[0,1,2].map(i=>`<i class="${i<level?'on':''}"></i>`).join('')}</div>${max?'':`<small class="upgrade-gap">${gap?`Faltam ${gap} cristais`:'Pronta para instalar'}</small>`}</div><button class="buy" data-buy="${key}" ${max||gap>0?'disabled':''}>${max?'MÁXIMO':`${cost} ◇ ↗`}</button></div>`;
  }).join('')}<p class="credits">Cada nave conserva suas próprias melhorias neste aparelho. As quatro começam no nível base 1. Evoluções durante o voo são conquistadas a cada missão.</p><button id="hangar-go" class="primary"><span>VOAR COM ${shipSpec(data.selectedShip).name.toUpperCase()}</span><span>↗</span></button>`);
  if(ship.kind==='player'){
   const selector=$('hull-shape');selector.value=renderer.hullShape;
   selector.onchange=()=>{hangarBackdropDirty=true;renderer.hullShape=selector.value;try{localStorage.setItem('defcon1-hull-'+memory.current.id,selector.value);}catch{}};
  }
  renderer.hangar($('hangar-preview'),ship,0,$('hangar-deck'));$('ship-prev').onclick=()=>{menuTone('uiBrowse');hangar('',FLEET[(index+3)%4].id);};$('ship-next').onclick=()=>{menuTone('uiBrowse');hangar('',FLEET[(index+1)%4].id);};for(const b of $('modal-content').querySelectorAll('[data-ship]'))b.onclick=()=>{if(b.dataset.ship!==ship.id)menuTone('uiBrowse');hangar('',b.dataset.ship);};
  $('use-ship').onclick=()=>{menuTone('uiConfirm');data.selectedShip=ship.id;data.upgrades={...data.fleet[ship.id]};save();updateMenu();hangar('NAVE SELECIONADA',ship.id);};
  $('hangar-go').onclick=()=>{hideModal();launch();};
  for(const b of $('modal-content').querySelectorAll('[data-arsenal]'))if(b.dataset.arsenal)b.onclick=async()=>{
   const id=b.dataset.arsenal,profile=whichPilot(),owned=id==='none'||rewardState?.weapons?.includes(id);b.disabled=true;
   try{const r=await rewardAction(profile,{type:owned?'equip-weapon':'wallet:weapon',id},{cores:data.cores,fleet:data.fleet});if(profile===whichPilot()&&modalKind==='hangar'){if(r.changed)menuTone('uiConfirm');hangar(r.changed?'EQUIPAMENTO PRONTO PARA A PRÓXIMA SAÍDA':'CONFIRA O SALDO E O EQUIPAMENTO',ship.id,true);}}catch{if(modalKind==='hangar')hangar('EQUIPAMENTO NÃO GRAVADO · TENTE DE NOVO',ship.id,true);}
  };
  for(const b of $('modal-content').querySelectorAll('[data-flight-config]'))if(b.dataset.flightConfig)b.onclick=async()=>{const profile=whichPilot();b.disabled=true;try{await rewardAction(profile,{type:'equip',id:b.dataset.flightConfig});if(profile===whichPilot()&&modalKind==='hangar'){menuTone('uiConfirm');hangar('CONFIGURAÇÃO PRONTA PARA A PRÓXIMA SAÍDA',ship.id,true);}}catch{if(modalKind==='hangar')hangar('NÃO FOI POSSÍVEL SALVAR A CONFIGURAÇÃO',ship.id,true);}};
  for(const b of $('modal-content').querySelectorAll('[data-buy]'))b.onclick=async()=>{const k=b.dataset.buy,l=installed[k],price=upgrades[k].cost[l],profile=whichPilot();if(l>=3||data.cores<price)return;
   if(canStoreRewards()){b.disabled=true;try{const r=await rewardAction(profile,{type:'wallet:upgrade',ship:ship.id,key:k,expectedLevel:l},{cores:data.cores,fleet:data.fleet});if(profile!==whichPilot()||modalKind!=='hangar')return;if(!r.changed){hangar('SALDO OU MELHORIA ATUALIZADOS · CONFIRA O HANGAR',ship.id,true);return;}}catch{if(modalKind==='hangar')hangar('COMPRA NÃO GRAVADA · TENTE DE NOVO',ship.id,true);return;}}
   else{data.cores-=price;installed[k]++;data.upgrades={...data.fleet[data.selectedShip]};save();updateMenu();}
   audio.init();audio.effect('pickup');hangar(`${upgrades[k].name} · NÍVEL ${data.fleet[ship.id][k]} INSTALADO`,ship.id,true);
  };
}
function bindVisualCards(){
 const draft={...data.visual};
 for(const {key} of visualControls){
  const control=$('visual-'+key);
  control.oninput=()=>{
   draft[key]=Number(control.value);
   $('visual-'+key+'-value').textContent=control.value+'%';
   $('visual-status').textContent='';
  };
 }
 $('apply-visual').onclick=()=>{
  renderer.setVisualSettings(draft);
  data.visual=renderer.visual;
  save();
  $('visual-status').textContent=storageOK?'Aplicado.':'Aplicado nesta sessão.';
 };
}
function settings(){showModal('settings','AJUSTES DE VOO',`<h2 id="modal-title">Seu cockpit.</h2>${visualCards(mode,data.visual)}${cockpitMix()}<div class="setting-row"><span>Piloto: ${escapeText(memory.current.name)}</span><button id="pilot-history" class="toggle">HISTÓRICO</button></div><label class="profile-label" for="new-pilot-name">NOVO PILOTO NESTE APARELHO</label><div class="profile-create"><input id="new-pilot-name" maxlength="24" placeholder="Nome do piloto"><button id="create-pilot" class="toggle" ${memory.profiles.length>=8?'disabled':''}>CRIAR</button></div><div class="setting-row"><span>Forma de pilotar</span><button id="toggle-control" class="toggle">${data.controls==='joystick'?'JOYSTICK':'LADOS DA TELA'}</button></div><p class="control-description body-copy">${mobileBriefing(data.controls,0).description}</p><div class="setting-row"><span>Som e trilha sintetizada</span><button id="toggle-sound" class="toggle">${data.sound?'LIGADO':'DESLIGADO'}</button></div><div class="setting-row"><span>Partículas e efeitos</span><button id="toggle-effects" class="toggle">${data.effects?'COMPLETOS':'LEVE'}</button></div><div class="setting-row"><span>Explicações iniciais</span><button id="reset-lessons" class="toggle">REVER</button></div><div class="setting-row"><label for="flight-kit">Módulo solo</label><select class="toggle" id="flight-kit">${Object.entries(FLIGHT_MODULES).map(([key,item])=>`<option value="${key}" ${key===data.flightModule?'selected':''}>${item.name}</option>`).join('')}</select></div><p class="body-copy">${moduleSpec(data.flightModule).detail} Vale na próxima missão nova.</p><div class="setting-row"><span>Anomalias no mapa</span><button id="solo-anomaly" class="toggle" aria-pressed="${data.mapAnomalies}">${data.mapAnomalies?'LIGADO':'DESLIGADO'}</button></div><p class="body-copy">Nos quatro modos: encontre distorções, lentes e buracos negros ao explorar. Use o impulso para escapar do núcleo. Vale na próxima partida.</p><div class="setting-row"><span>Diagnóstico de quadros (local)</span><button id="toggle-frame-probe" class="toggle" aria-pressed="${frameProbe.enabled}">${frameProbe.enabled?'LIGADO':'DESLIGADO'}</button></div><div class="setting-row"><span>Tela cheia</span><button id="fullscreen" class="toggle">ABRIR ↗</button></div><p class="body-copy">Recordes e melhorias ficam neste navegador. Cada modo e dificuldade tem seu próprio recorde.</p><p class="credits">${storageOK?'Armazenamento local ativo.':'O navegador bloqueou o armazenamento: o progresso atual dura apenas esta sessão.'}<br>DEFCON-1 / Edição 2016 · Daniel Xavier<br>Voo contínuo / Canhões frontais</p>`);$('create-pilot').onclick=()=>{const name=$('new-pilot-name').value.trim();if(!name)return;save();if(memory.create(name)){Object.assign(data,memory.inventory());rewardState=null;normalizeFleet(data);save();updateMenu();settings();}};bindVisualCards();bindCockpitMix();$('toggle-frame-probe').onclick=toggleFrameProbe;$('pilot-history').onclick=pilotHistory;$('toggle-control').onclick=()=>{data.controls=data.controls==='joystick'?'sides':'joystick';save();settings();};$('toggle-sound').onclick=()=>{data.sound=!data.sound;audio.init();save();updateMenu();settings();};$('toggle-effects').onclick=()=>{data.effects=!data.effects;renderer.effects=data.effects;save();settings();};$('reset-lessons').onclick=()=>{data.seenLessons=[];try{localStorage.setItem('defcon1-mobile-brief-'+memory.current.id,'0');}catch{}data.tutorial=false;save();$('reset-lessons').textContent='REATIVADAS';};$('flight-kit').onchange=e=>{if(Object.hasOwn(FLIGHT_MODULES,e.target.value)){data.flightModule=e.target.value;save();settings();}};$('solo-anomaly').onclick=()=>{data.mapAnomalies=!data.mapAnomalies;save();settings();};$('fullscreen').onclick=()=>{if(document.fullscreenElement){document.exitFullscreen?.().catch(()=>{});}else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{banner('Tela cheia indisponível neste navegador');});else $('fullscreen').textContent='INDISPONÍVEL';};}
function pilotHistory(){const p=memory.current;showModal('history','REGISTRO LOCAL',`<h2 id="modal-title">${escapeText(p.name)}</h2><p class="body-copy">${p.rewards.missions} partidas · ${p.rewards.coresEarned} cristais de plasma conquistados</p><div class="pilot-history">${p.history.slice(-8).reverse().map(h=>`<div><strong>${clock(h.time)} · ${h.kills} abates</strong><span>${h.result==='victory'?'VITÓRIA':h.result==='dead'?'NAVE ABATIDA':'MISSÃO ENCERRADA'} · ${pad(h.score)} pontos</span></div>`).join('')||'<p class="body-copy">Seu histórico começa após a primeira missão.</p>'}</div><button id="history-back" class="outline">VOLTAR AOS AJUSTES</button>`);$('history-back').onclick=settings;}
let wingMapTick=-Infinity,wingMapGame=null;
function updateWingConsole(g){
 const panel=$('wing-console'),mini=$('orbital-minimap'),range=$('wing-balance'),recall=$('wing-recall'),count=$('wing-count'),map=$('wing-map'),dock=g.orbitalDock;
 if(!panel||!mini||!range||!recall||!count||!map)return;
 mini.hidden=!dock;panel.hidden=g.mode!=='campaign'||!dock;
 if(!mini.hidden)syncOrbitButton();
 if(!dock)return;
 const state=wingAllocation(dock.wings.length,dock.wingAttack,dock.wingRecall);
 const status=dock.hp<=0?'BAIA INATIVA':dock.wingRecall?'REAGRUPANDO':`${state.guard} D · ${state.strike} A`;
 if(count.textContent!==status)count.textContent=status;
 if(String(range.value)!==String(dock.wingAttack)){
  range.value=String(dock.wingAttack);
  range.style.setProperty?.('--split',range.value+'%');
 }
 const readout=$('wing-split-readout'),splitText=`${100-dock.wingAttack} / ${dock.wingAttack}`;
 if(readout.textContent!==splitText)readout.textContent=splitText;
 $('wing-guard').disabled=dock.hp<=0||dock.wingAttack<=0;
 $('wing-strike').disabled=dock.hp<=0||dock.wingAttack>=100;
 const valueLabel=`${100-dock.wingAttack}% defesa, ${dock.wingAttack}% ataque`;
 if(range.getAttribute?.('aria-valuetext')!==valueLabel)range.setAttribute('aria-valuetext',valueLabel);
 const disabled=dock.hp<=0;if(range.disabled!==disabled)range.disabled=disabled;if(recall.disabled!==disabled)recall.disabled=disabled;
 const pressed=String(dock.wingRecall);if(recall.getAttribute?.('aria-pressed')!==pressed)recall.setAttribute('aria-pressed',pressed);
 if(wingMapGame===g&&g.time-wingMapTick<.10)return;
 wingMapTick=g.time;wingMapGame=g;
 const c=map.getContext?.('2d');if(!c)return;
 const w=map.width,h=map.height,host=g.hostileCarrier,pilot=g.player,tracked=trackAnomaly(g.playerAnomalies,pilot),signal=$('radar-anomaly');
 if(signal){
  signal.hidden=!tracked;
  const brief=tracked?ANOMALY_SIGNAL[tracked.field.kind]:null;
  const text=tracked?brief.name+' · '+(tracked.inside?'NO CAMPO':Math.ceil(tracked.distance/50)*50+' u'):'';
  if(signal.textContent!==text)signal.textContent=text;
  if(brief)signal.style.color=brief.color;
 }
 // Keep room around the pilot while extending the outer sweep for distant targets.
 const loc=p=>projectRadarContact(p,pilot,w,h);
 const mark=(p,shape,r,color)=>{const q=loc(p),{x,y}=q;c.fillStyle=color;c.strokeStyle=color;c.lineWidth=2.5;c.beginPath();
  if(q.out){c.save();c.translate(x,y);c.rotate(q.angle);c.moveTo(9,-4);c.lineTo(14,0);c.lineTo(9,4);c.stroke();c.restore();c.beginPath();}
  if(shape==='orbit'){c.arc(x,y,r,0,Math.PI*2);c.stroke();c.beginPath();c.arc(x,y,2,0,Math.PI*2);c.fill();return;}
  if(shape==='ally'){c.roundRect(x-r,y-r*.45,r*2,r*.9,2);c.stroke();c.fillRect(x-r*.6,y-1,r*1.2,2);return;}
  if(shape==='hostile'){c.moveTo(x-r,y);c.lineTo(x,y-r*.65);c.lineTo(x+r,y);c.lineTo(x,y+r*.65);c.closePath();c.stroke();return;}
  if(shape==='courier'){
   c.moveTo(x-r*.85,y-r*.56);c.lineTo(x+r*.67,y);c.lineTo(x-r*.85,y+r*.56);
   c.moveTo(x-r*.20,y-r*.56);c.lineTo(x+r*1.18,y);c.lineTo(x-r*.20,y+r*.56);c.stroke();return;
  }
  if(shape==='carrier'){
   c.moveTo(x-r,y-r*.62);c.lineTo(x+r*.65,y-r*.62);c.lineTo(x+r,y);
   c.lineTo(x+r*.65,y+r*.62);c.lineTo(x-r,y+r*.62);c.closePath();c.stroke();
   c.moveTo(x-r*.60,y);c.lineTo(x+r*.60,y);c.stroke();return;
  }
  if(shape==='objective'){
   for(const dx of [-1,1])for(const dy of [-1,1]){
    c.moveTo(x+dx*r,y+dy*(r-6));c.lineTo(x+dx*r,y+dy*r);c.lineTo(x+dx*(r-6),y+dy*r);
   }
   c.stroke();return;
  }
  if(shape==='hazard'){c.lineWidth=2.15;c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath();c.stroke();return;}
  c.arc(x,y,r,0,Math.PI*2);c.fill();
 };
 c.clearRect(0,0,w,h);
 const cx=w*.5,cy=h*.5;
 c.strokeStyle='#75bcf56d';c.lineWidth=1.5;
 for(const r of [30,59,88]){c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.stroke();}
 c.strokeStyle='#8fc9ff8a';c.beginPath();
 for(let i=0;i<12;i++){const a=i*Math.PI/6,cs=Math.cos(a),sn=Math.sin(a),r=i%3===0?80:84;c.moveTo(cx+cs*r,cy+sn*r);c.lineTo(cx+cs*88,cy+sn*88);}
 for(const x of [9,w-9]){c.moveTo(x,cy-6);c.lineTo(x,cy+6);}
 c.stroke();
 mark(orbitalEye,'orbit',9,'#82bfff');
 const t=loc(orbitalEye),left=t.x>w-82;c.font='700 20px monospace';c.textAlign=left?'right':'left';
 c.strokeStyle='#080e19';c.lineWidth=4;c.fillStyle='#e0eeff';
 const labelX=t.x+(left?-12:12),labelY=Math.max(17,Math.min(h-5,t.y+5));
 c.strokeText('TERRA',labelX,labelY);c.fillText('TERRA',labelX,labelY);
 mark(dock,'ally',11,dock.hp>0?'#78d8fa':'#8194a6');if(host&&!host.dead)mark(host,'carrier',11,g.interceptMission?.destination===host?'#ff9bbd':'#f6a9dc');
 const groups=new Map();
 let singles=0;
 for(const e of g.enemies){if(e.dead||e.hp<=0)continue;
  if(e.interceptCourier)continue;
  if(e.openingRaider){mark(e,'hostile',8,'#ffb49b');continue;}
  if(!(e.hiveWing||e.squad)){if(singles<14&&!loc(e).out){mark(e,'hostile',5,'#f5acd8');singles++;}continue;}const key=e.squad?.id||(e.orbitalRaider?'raiders':'hostile');if(!groups.has(key)&&groups.size>=8)continue;const cell=groups.get(key)||{x:0,y:0,n:0};cell.x+=e.x;cell.y+=e.y;cell.n++;groups.set(key,cell);}
 for(const cell of groups.values())mark({x:cell.x/cell.n,y:cell.y/cell.n},'hostile',Math.min(6,2.5+cell.n*.5),'#eda9d4');
 for(const wing of dock.wings)mark(wing,'ally',5,wing.assignment==='strike'?'#c7baff':'#88f2ed');
 const courier=g.interceptMission?.courier;
 const atlasName=g.mode==='flight'?surveyRoute(pilot.x,pilot.y,surveyed,g.time).next?.name:null;
 const atlasTarget=atlasName?surveyOrbitSites(g.time).find(s=>s.name===atlasName):null;
 const objective=atlasTarget||siegeGate(g) || ruptureTarget(g) || (courier&&!courier.dead&&courier.hp>0?courier:null)
  || (g.contactMission&&dock.hp>0?dock:null) || (g.boss?.hp>0?g.boss:null);
 if(tracked)mark(tracked.field,'hazard',8,ANOMALY_SIGNAL[tracked.field.kind].color);
 if(objective)mark(objective,'objective',13,'#fff396');
 if(atlasTarget){
  const q=loc(atlasTarget),left=q.x>w*.55;
  c.font='700 17px monospace';c.textAlign=left?'right':'left';c.strokeStyle='#080e19';c.fillStyle='#fff396';c.lineWidth=4;
  const tx=q.x+(left?-17:17),ty=Math.max(17,Math.min(h-7,q.y+19));
  c.strokeText(atlasTarget.name.toUpperCase(),tx,ty);c.fillText(atlasTarget.name.toUpperCase(),tx,ty);
 }
 if(courier&&!courier.dead&&courier.hp>0){
  mark(courier,'courier',9,'#ffd08b');
  const target=loc(courier),toLeft=target.x>w*.51;
  c.textAlign=toLeft?'right':'left';c.font='bold 13px monospace';c.fillStyle='#ffd28f';c.strokeStyle='#0c101b';c.lineWidth=4;
  const x=target.x+(toLeft?-13:13),y=Math.max(17,Math.min(h-9,target.y+(target.y<h*.55?17:-12)));
  c.strokeText('MENSAGEIRO',x,y);c.fillText('MENSAGEIRO',x,y);
 }
 const q=loc(pilot);c.save();c.translate(q.x,q.y);c.rotate(pilot.angle||0);c.fillStyle='#fff';c.beginPath();c.moveTo(13,0);c.lineTo(-8,-7);c.lineTo(-4,0);c.lineTo(-8,7);c.closePath();c.fill();c.restore();
}
$('wing-balance')?.addEventListener('input',e=>{if(game&&orderOrbitalWing(game,'split',Number(e.target.value)))updateWingConsole(game);});
function recallWing(){if(game&&orderOrbitalWing(game,'recall'))updateWingConsole(game);}
function nudgeWing(delta){
 const dock=game?.orbitalDock;
 if(dock&&orderOrbitalWing(game,'split',dock.wingAttack+delta))updateWingConsole(game);
}
$('wing-recall')?.addEventListener('click',recallWing);
$('wing-guard')?.addEventListener('click',()=>nudgeWing(-10));
$('wing-strike')?.addEventListener('click',()=>nudgeWing(10));
// Presentation only: contactStatus remains the mission's source of truth.
let objectiveGame=null, objectiveAction='', objectiveHighlightUntil=0;
function presentObjective(status){
 const action=$('objective'), detail=$('objective-detail'), panel=$('flight-mission');
 const contact=!!game.contactMission;
 let primary=status, secondary='', key='';
 if(contact){
  const parts=status.split(' · '), first=parts[0], second=parts[1]||'';
  const hull=`Cargueiro ${Math.ceil(100*game.orbitalDock.hp/game.orbitalDock.maxHp)}%`;
  if(second.startsWith('Intercepte ')){primary='Intercepte os invasores';secondary=`${hull} · ${second.slice(11)}`;key='intercept';}
  else if(second.startsWith('Caças lançados')){primary='Proteja o cargueiro';secondary=`${hull} · ${second}`;key='protect';}
  else if(second==='Reforços chegando'){primary='Aguarde os reforços';secondary=hull;key='reinforcements';}
  else if(second==='Volte ao cargueiro'){primary=second;secondary=hull;key='return';}
  else if(second==='Vespeiro recuando'){primary=second;secondary=hull;key='withdraw';}
  else {primary=second||first;secondary=second?first:'';key=primary;}
 }
 if(objectiveGame!==game){objectiveGame=game;objectiveAction='';objectiveHighlightUntil=0;}
 if(key!==objectiveAction){if(key&&objectiveAction)objectiveHighlightUntil=performance.now()+900;else objectiveHighlightUntil=0;objectiveAction=key;}
 if(action.textContent!==primary)action.textContent=primary;
 if(detail.textContent!==secondary)detail.textContent=secondary;
 detail.hidden=!contact||!secondary;
 panel.classList.toggle('contact-objective',contact);
 panel.classList.toggle('objective-changed',contact&&performance.now()<objectiveHighlightUntil);
}
function updateHUD(){if(!game)return;const kit=$('cable-kit');if(kit){kit.hidden=game.arsenal!=='cable';kit.disabled=game.cable.ready>game.time||game.cable.active?.phase==='launch';kit.querySelector('small').textContent=game.cable.active?.phase==='hold'?'Lançar':game.cable.ready>game.time?'Recarga':'Engatar';}updateWingConsole(game);if(game.mode==="flight")updateSurvey();const count=powerCount(game);$('power-box').hidden=!count;if(count){const power=powers[game.powerSlot%count];$('power').textContent=power[1]+' · '+(game.powerReady>game.time?Math.ceil(game.powerReady-game.time)+'s':'F');$('power').disabled=game.powerReady>game.time;$('power-next').hidden=count<2;}const p=game.player;$('hp-bar').style.width=`${p.hp/p.maxHp*100}%`;$('hp-bar').style.background=p.hp/p.maxHp<.3?'linear-gradient(90deg,#ff557c,#ffd0d9)':'linear-gradient(90deg,#986dec,#e4d5ff)';$('shield-bar').style.width=`${p.shield/p.maxShield*100}%`;$('shield-num').textContent=`${Math.ceil(p.shield)} / ${p.maxShield}`;$('shield-field').classList.toggle('low',p.shield/p.maxShield<.28);$('hp-num').textContent=`${Math.ceil(p.hp)} / ${p.maxHp}`;$('score').textContent=pad(game.score);$('combo').textContent=game.multiplier>1?`×${game.multiplier} / ${game.combo} EM SEQUÊNCIA`:'';const level=game.mode==='endless'?5-Math.min(4,Math.floor(game.time/38)):5-game.stage;$('defcon').textContent=game.mode==='flight'?'VOO LIVRE':game.mode==='duel'?'DUELO':`DEFCON ${level}`;$('sector-name').textContent=game.mode==='flight'?'ESPAÇO ABERTO':game.mode==='duel'?'COMBATE OFFLINE':game.mode==='endless'?'ESPAÇO SEM FIM':game.sector.name;presentObjective(game.mode==='flight'?'':game.mode==='duel'?(game.duelRival?`Oponente: ${game.duelRival.pilot}`:'Oponente a caminho.'):game.campaignScreen?.ready===false?game.campaignScreen.title+' · '+(game.campaignScreen.guards.filter(e=>!e.dead&&e.hp>0).length||'a caminho'):game.contactMission?contactStatus(game):game.interceptMission?interceptStatus(game):game.siegeMission?siegeStatus(game):game.ruptureMission?ruptureStatus(game):game.coreMission?coreStatus(game):game.boss?'Torres travam a mira antes do laser. Desvie.':game.mode==='endless'?`${game.nearMisses} desvios por pouco`:`${game.stageKills} / ${game.sector.goal} alvos neutralizados`);$('timer').textContent=clock(game.time);$('kills').textContent=`${game.nearMisses} DESVIOS / ${game.cores} ◇ PLASMA`;$('kill-total').textContent=game.kills;$('kill-record').textContent=`RECORDE ${Math.max(game.kills,data.killRecords.total)}`;for(const tier of [1,2,3])$('kill-tier-'+tier).textContent=`N${tier} · ${game.killsByTier[tier]}`;$('speed').textContent=p.dashTime>0?'IMPULSO ATIVO':game.braking?(p.vx*Math.cos(p.angle)+p.vy*Math.sin(p.angle)<0?'RECUO ATIVO':'RETROPROPULSORES ATIVOS'):Math.abs(p.trimLevel)>.50?'DERIVA':p.targetId?'ALVO À FRENTE':p.invul>0?'PROTEÇÃO ATIVA':'VOO CONTÍNUO';$('boss-hud').classList.toggle('hidden',!game.boss);$('hud').classList.toggle('boss-active',!!game.boss);if(game.boss){$('boss-bar').style.width=`${game.boss.hp/game.boss.maxHp*100}%`;$('boss-name').textContent=game.boss.name;$('boss-phase').textContent=game.boss.phase;$('boss-percent').textContent=`${Math.ceil(game.boss.hp/game.boss.maxHp*100)}%`;}
  for(const [id,cd,max]of[['pulse',p.pulseCd,game.pulseMax],['dash',p.dashCd,game.dashMax]]){const button=$(id);button.disabled=cd>0||game.state!=='playing';button.querySelector('small').textContent=cd>0?`${cd.toFixed(1)}s`:'Pronto';button.querySelector('.cooldown').style.height=`${cd/max*100}%`;}
  $('combat-strip').dataset.phase='field';
  $('reserve-status').textContent=!game.reserveEnabled?'SEM RESERVA':p.reserveUsed?'RESERVA CONSUMIDA':'RESERVA PRONTA';$('reserve-status').classList.toggle('spent',!game.reserveEnabled||p.reserveUsed);
  $('shield-status').classList.remove('hidden');$('shield-status').textContent=p.shield<=0?'SEM ESCUDO · BUSQUE ⬡':p.shield/p.maxShield<.28?'ESCUDO BAIXO':'CAMPO DE ESCUDO ATIVO';
  $('overload-hud').classList.toggle('hidden',p.overloadTime<=0);$('overload-time').textContent=`${p.overloadTime.toFixed(1)}s`;$('overload-bar').style.width=`${p.overloadTime/6*100}%`;
  const next=game.progression.next;$('evolution-name').textContent=next?`NÍVEL ${game.progression.index+2} · ${next.name.toUpperCase()}`:'TODOS OS SISTEMAS EVOLUÍDOS';$('evolution-bar').style.width=`${game.progression.fraction*100}%`;$('evolution-xp').textContent=next?`${game.progression.xp} / ${next.xp} XP · ${Math.max(0,Math.ceil(next.flightTime-game.progression.flightTime))}s DE VOO RESTANTE`:`${game.progression.xp} XP · MÁXIMO`;$('escort-status').textContent=game.escorts.length?game.escorts.map(e=>`${ESCORT_NAMES[e.role].toUpperCase()} ${e.level}${e.role==='guardian'?` · ${e.charges}/${e.chargeMax}`:e.role==='assault'?e.hp>0?` · ${Math.ceil(e.hp)} INTEGRIDADE`:` · RECONSTRUÇÃO ${Math.ceil(e.rebuild)}s`:' · ACOPLADO'}`).join(' / '):'SISTEMAS / A CONQUISTAR';$('capacitor-bar').style.width=`${game.capacitorCharge}%`;$('capacitor-value').textContent=`CARGA ${game.capacitorCharge}%`;
  if(game.time>game.controlBriefUntil){$('hint').style.opacity='0';$('hud').classList.remove('control-brief-live');}
}
function processEvents(){
  const events=game.drain(),fatal=events.some(e=>e.type==='dead');
  if(fatal)audio.effect('implosion');
  for(const e of events){
    audio.combatCue(e.type);
    if(shouldPlayCombatEffect(e.type,fatal))audio.effect(e.type,e);
    if(e.type==='visualContact'){
      renderer.contactBursts.accept(game,e);
      if(e.material==='stone'||e.material==='metal')audio.effect(e.material==='stone'?'materialStone':'materialMetal');
    }
    if(e.type==='rock:impact'&&Number.isFinite(e.nx)&&Number.isFinite(e.ny)){
      audio.effect(e.source==='laser'?'materialMineral':'materialStone');
      if(e.hp>0)renderer.contactBursts.accept(game,{material:e.source==='laser'?'mineral':'stone',x:e.contactX??e.x+e.nx*e.r,y:e.contactY??e.y+e.ny*e.r,nx:e.nx,ny:e.ny});
    }
    if(e.type==='cable:attach'||e.type==='cable:launch')audio.effect(e.type==='cable:attach'?'pickup':'pulse');
    if(e.type==='rock:break')renderer.rockFragments.accept(e);
    if(e.type==='rockLaser:acquired')renderer.floating(game.player.x,game.player.y-30,'LASER ANTI-ASTEROIDE','#b8ffe1');
    if(e.type==='powerUnlocked'){const power=powers[e.slot];notifyEvolution({level:e.slot+1,key:'power',name:power[1],copy:power[2]+' Use F ou toque no botão da habilidade.'});}
    else if(e.type==='evolution'){audio.effect('sector');queueLesson(e.key==='pulse'&&e.level===2?'pulseAdvanced':e.key,{...e,key:e.key==='pulse'&&e.level===2?'pulseAdvanced':e.key});}
    else if(e.type==='enemyDiscovered'){queueLesson(e.enemyType);if(e.tier>1)queueLesson('superior');if(e.weapon)queueLesson(e.weapon+'Pattern',{priority:true});if(e.carrier)queueLesson('capacitor');}else if(e.type==='merit')notifyEvolution(e);else if(e.type==='escortLost')notifyEvolution({key:'assault',name:'Vórtex abatida',copy:'Reconstrução em 22 segundos. Confira o indicador.'});else if(e.type==='escortRestored')notifyEvolution({key:'assault',name:'Vórtex reconstruída',copy:'Sua escolta voltou ao combate.'});else if(e.type==='guardianReady'&&!e.charges)queueLesson('guardian');
    else if(e.type==='hiveAlarm')banner('ALARME HOSTIL / CAÇAS DO VESPEIRO A CAMINHO');
    else if(e.type==='hiveWing')renderer.floating(e.x,e.y,'VESPEIRO / '+e.count+' EM VOO','#ffbe9a');
    else if(e.type==='hiveDown'){
      banner('VESPEIRO NEUTRALIZADO / CAÇAS AINDA NO SETOR');
      const run=game,profile=run.rewardPilot??whichPilot();
      captureBlackBox(profile,e.reward).then(acquired=>{if(acquired&&profile===whichPilot()){audio.effect('pickup');if(game===run&&game.state==='playing')showMissionCard('RECOMPENSA CONFIRMADA','Caixa-Preta do Vespeiro','Interceptor e Bastião liberados. Equipe no hangar.','info');}});
    }
    else if(e.type==='contactDistress')contactRadio('Alerta vermelho · Saída da baia');
    else if(e.type==='contactLaunch')showMissionCard('ALERTA VERMELHO','Proteja o cargueiro','Intercepte os caças do Vespeiro antes que destruam a plataforma.');
    else if(e.type==='courierBrief')contactRadio('Central de Inteligência: Mensageiro prestes a partir. Prepare a interceptação.');
    else if(e.type==='contactSectorSecured')contactRadio('Primeira ala repelida · Mantenha o perímetro');
    else if(e.type==='contactSortie')contactRadio(e.label+' · Proteja o cargueiro');
    else if(e.type==='contactClear')contactRadio('Cargueiro seguro · Vespeiro em retirada');
    else if(e.type==='contactLost')results(false);
    else if(e.type==='interceptLaunch')showMissionCard('CENTRAL DE INTELIGÊNCIA','Mensageiro em voo','Siga o sinal âmbar. Intercepte antes que ele chegue à baia do Vespeiro.','intel');
    else if(e.type==='interceptClear')contactRadio('Transmissão interrompida');
    else if(e.type==='interceptEscaped')results(false);
    else if(e.type==='siegeStart')showMissionCard('COMANDO ORBITAL','Atravesse o bloqueio','Limpe cada patrulha e atravesse os sinais verdes na ordem do radar.','intel');
    else if(e.type==='siegeCrossed')contactRadio('Sinal '+e.crossed+'/'+e.total+' · Próximo bloqueio no radar');
    else if(e.type==='campaignScreen')contactRadio(e.title);
    else if(e.type==='siegeClear')contactRadio('Rota aberta · A Terra está atrás de nós');
    else if(e.type==='dockOffline')banner('CARGUEIRO AVARIADO / LANÇAMENTOS INTERROMPIDOS');
    else if(e.type==='dockLaunch'&&game.contactMission){const w=game.orbitalDock.wings.find(p=>p.slot===e.count-1);contactRadio('Caça '+e.count+' · '+(w?.mission||'Em formação'));}
    else if(e.type==='dockLaunch'&&game.mode!=='flight')banner('DEFESA ORBITAL / CAÇA ALIADO EM FORMAÇÃO');
    else if(e.type==='rendezvousOpen')banner('CORREDOR DE CHEGADA / AFASTE OS HOSTIS');
    else if(e.type==='rendezvousClear')banner('CORREDOR LIVRE / CRUZE O SINAL VERDE');
    else if(e.type==='rendezvousArrival')banner('TRANSPORTADOR DE ASSALTO / CHEGANDO');
    else if(e.type==='rendezvousDone')banner('VÓRTEX EM FORMAÇÃO');
    else if(e.type==='reinforcementCall')renderer.floating(e.x,e.y,'PEDINDO REFORÇOS','#ffb18e');
    else if(e.type==='enemyReinforcements')banner('REFORÇOS HOSTIS / '+e.count);
    else if(e.type==='guardianBlock')renderer.floating(game.player.x,game.player.y-40,'ÉGIDE / ACERTO BLOQUEADO','#81ffd8');
    else if(e.type==='kill'){renderer.floating(e.x,e.y,e.distanceBonus?`+${e.points} · TIRO LONGO`:`+${e.points}`,e.chain||e.distanceBonus?'#ffd087':'#1F98FF');if(game.kills>=20)achievement('Primeira reação');}
    else if(e.type==='pickup'){queueLesson(({guard:'shield',repair:'repair',energy:'energy',core:'core',capacitor:'capacitor'})[e.pickupType]);
      const p=game.player,kind=e.pickupType;if(kind==='guard'&&p.shield/p.maxShield>.4){$('shield-alert').classList.remove('show');shieldAlertUntil=0;}const label=kind==='repair'?`+${e.value} REPARO`:kind==='energy'?'ENERGIA':kind==='guard'?`ESCUDO +${Math.round(e.value)}`:kind==='capacitor'?`CARGA +${e.value}%`:kind==='coolant'?'RECARGA TÁTICA':'NÚCLEO';
      renderer.floating(p.x,p.y-30,label,kind==='repair'?'#83e8a4':kind==='capacitor'?'#ffd087':'#95e7f4');
    }else if(e.type==='reserve'){queueLesson('reserve');
      if(game.mode==='campaign'&&data.checkpoint){data.checkpoint.reserveUsed=true;save();}
      banner('RESERVA EMERGENCIAL / ATIVADA',2);renderer.floating(game.player.x,game.player.y-45,'ÚLTIMA RESERVA','#95e7f4');
    }else if(e.type==='overload')banner('CARGA 100% / DESCARGA CAPACITIVA · 6s',1.5);
    else if(e.type==='overloadEnd')renderer.floating(game.player.x,game.player.y-40,'CANHÕES NORMAIS','#95e7f4');
    else if(e.type==='chain')renderer.floating(game.player.x,game.player.y-65,`REAÇÃO EM CADEIA ×${e.count}`,'#ffd087');
    else if(e.type==='shieldLow'||e.type==='shieldEmpty'){$('shield-alert').textContent=e.type==='shieldEmpty'?'⬡ ESCUDO ESGOTADO · BUSQUE A CÉLULA AZUL':'⬡ ESCUDO BAIXO · CÉLULA AZUL À VISTA';$('shield-alert').classList.add('show');shieldAlertUntil=performance.now()+3600;}else if(e.type==='salvage')queueLesson('core');
    else if(e.type==='powerDrop')renderer.floating(e.x,e.y-25,'ENERGIA AMARELA / +25%','#ffd087');
    else if(e.type==='ruptureContact')showMissionCard('CENTRAL DE INTELIGÊNCIA','Vespeiro no radar','Acerte o casco. A baia se abre quando os caças decolam.','intel');
    else if(e.type==='ruptureBay')contactRadio('Ala hostil em voo · Baia vulnerável no lançamento');
    else if(e.type==='ruptureClear')contactRadio('Vespeiro abatido · Rumo ao Núcleo');
    else if(e.type==='coreEscape'&&game.state==='playing'){credit();checkpoint();showMissionCard('COMANDO ORBITAL','Nêmesis caiu','Saia da interferência e transmita o sinal à Terra.','intel');}
    else if(e.type==='commanderDefeated')notifyEvolution({key:'boss',name:'Nêmesis neutralizada',copy:'Cristais e uma célula de escudo liberados no espaço.'});
    else if(e.type==='graze'){if(game.nearMisses%5===0)renderer.floating(game.player.x,game.player.y-25,'POR UM FIO / +25','#95e7f4');if(game.nearMisses>=25)achievement('Fio da navalha');}
    else if(e.type==='sector'&&game.mode!=='flight'&&game.mode!=='duel')banner(`DEFCON ${5-e.stage} / ${SECTORS[e.stage].name}`);
    else if(e.type==='boss'){queueLesson('boss',{priority:true});}

    else if(e.type==='intermission')intermission(e);
    else if(e.type==='dead'&&!deathPresentation){const reduced=!data.effects||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);deathPresentation={game,age:0,end:reduced?.35:IMPLOSION_TIME};clearInput();}
    else if(e.type==='victory')results(true);
  }
  if(game.mode==='endless'&&game.time>=120)achievement('Sem horizonte');showNextLesson();
}
function input(){
 if(!game||game.state!=='playing')return;
 const gesture=stick?.pilot?touchPilotInput(stick.pilot):null,assist=!stick&&tapAssist?.until>performance.now()?tapAssist:null;
 const directive=gesture||assist;
 game.setBrake(!!(directive?.brake||brakeTouch||keys.has('s')||keys.has('arrowdown')));
 $('brake-control').classList.toggle('engaged',game.braking);
 if(directive){
  if(directive.steer)game.setSteer(directive.steer);
  else game.setInput(directive.x,directive.y);
  return;
 }
 if(stick){game.setSteer(stick.x<innerWidth/2?-1:1);return;}
 const turn=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);game.setSteer(turn);
}
function frame(now){const elapsed=Math.max(0,now-last),dt=Math.min(.12,elapsed/1000),probing=frameProbe.enabled&&!document.hidden,simStart=probing?performance.now():0;last=now;if(deathPresentation){if(deathPresentation.game!==game)deathPresentation=null;else{deathPresentation.age+=dt;game.implosionAge=deathPresentation.age;if(deathPresentation.age>=deathPresentation.end){deathPresentation=null;results(false);}}}if(game&&game.state==='playing'){input();accumulator=Math.min(accumulator+dt,.15);while(accumulator>=1/60&&game.state==='playing'){game.update(1/60);renderer.capturePlayerWake(game);accumulator-=1/60;}processEvents();audio.music(game);}else{accumulator=0;audio.music(game,document.hidden?'':modalKind==='hangar'?'hangar':'menu');}const simCost=probing?performance.now()-simStart:0;if(shieldAlertUntil&&now>shieldAlertUntil){$('shield-alert').classList.remove('show');shieldAlertUntil=0;}if(game&&game.cores>paidCores&&now-walletSaveAt>=1500){credit();walletSaveAt=now;}updateChoice(now);if(missionCard&&!missionCard.hidden&&(!game||game.state!=='playing'||now>=missionCardUntil))missionCard.hidden=true;if(missionSignal&&!missionSignal.hidden&&(!game||now>=missionSignalUntil||game.state==='dead'))missionSignal.hidden=true;renderer.observeFrame?.(dt*1000,game?.state==='playing'&&!document.hidden);const drawStart=probing?performance.now():0;if(modalKind!=='hangar'||hangarBackdropDirty){renderer.draw(game,modalKind==='hangar'?0:dt);hangarBackdropDirty=false;}if(guideDemo)guideDemo.draw(dt);if(modalKind==='hangar'&&hangarPreview)renderer.hangar($('hangar-preview'),hangarPreview,dt,$('hangar-deck'));if(probing&&framePanel&&game?.state!=='paused'){const scene=modalKind==='hangar'?'Hangar':game?.state==='playing'?({flight:'Voo Livre',campaign:'Campanha',duel:'Duelo',endless:'Infinito'})[game.mode]:'Menu';frameProbe.observe(scene,elapsed,simCost,performance.now()-drawStart);const stats=frameProbe.text(now,{w:innerWidth,h:innerHeight,sky:renderer.skyBackend||'2D'});if(stats)framePanel.textContent=stats;}if(evolutionUntil&&game&&game.time>=evolutionUntil){$('evolution-toast').classList.add('hidden');evolutionUntil=0;activeEvolution=null;}showEvolution();if(game&&now-hudTime>75){updateHUD();hudTime=now;}if(bannerUntil&&now>bannerUntil){$('banner').classList.remove('show');bannerUntil=0;}requestAnimationFrame(frame);}
function resize(){syncLayout();hangarBackdropDirty=true;renderer.resize(innerWidth,innerHeight,devicePixelRatio||1);if(game)game.resize(innerWidth,innerHeight);clearInput();}
function toggleOrbitalView(){if(!game)return;game.orbitPinned=!game.orbitPinned;syncOrbitButton();}
function syncOrbitButton(){for(const id of ['orbital-view','minimap-expand']){const el=$(id);const pressed=String(!!game?.orbitPinned);if(el?.getAttribute?.('aria-pressed')!==pressed)el?.setAttribute?.('aria-pressed',pressed);}}
for(const id of ['orbital-view','minimap-expand'])$(id)?.addEventListener('click',toggleOrbitalView);
function cyclePower(){if(game?.state==='playing'&&powerCount(game)){game.powerSlot=(game.powerSlot+1)%powerCount(game);updateHUD();}}
$('power').onclick=()=>{if(game)activatePower(game);};$('power-next').onclick=cyclePower;
$('pilot-profile').onchange=e=>{save();if(memory.select(e.target.value)){Object.assign(data,memory.inventory());rewardState=null;normalizeFleet(data);save();updateMenu();if(canStoreRewards())getRewardState().catch(()=>{});}};$('campaign-mode').onclick=()=>chooseMode('campaign');$('endless-mode').onclick=()=>chooseMode('endless');$('flight-mode').onclick=()=>chooseMode('flight');$('duel-mode').onclick=()=>chooseMode('duel');$('difficulty').onchange=e=>{data.difficulty=e.target.value;save();updateMenu();};$('survival-mode').onchange=e=>{data.reserveEnabled=e.target.value==='reserve';save();updateMenu();};$('start').onclick=launch;$('hangar').onclick=()=>{menuTone('hangarOpen');hangar();};$('help').onclick=()=>tutorial(false);$('settings').onclick=()=>{menuTone('uiBrowse');settings();};$('sound').onclick=()=>{data.sound=!data.sound;audio.init();save();updateMenu();if(data.sound)audio.effect('uiConfirm');};$('pause').onclick=pause;$('field-manual').onclick=()=>openManual();$('pulse').onclick=()=>{audio.init();game?.pulse();};$('dash').onclick=()=>{audio.init();game?.dash();};$('modal-close').onclick=()=>{if(!game)menuTone('uiBack');if(['manual','manual-detail'].includes(modalKind))closeManual();else if(modalKind==='pause'){resume();showNextLesson();}else if(modalKind==='result')toMenu();else hideModal();};
$('brake-control').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();brakeTouch=true;$('brake-control').setPointerCapture?.(e.pointerId);});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('brake-control').addEventListener(ev,()=>{brakeTouch=false;});
$('space').addEventListener('pointerdown',e=>{
 if(!game||game.state!=='playing'||stick)return;
 audio.init();tapAssist=null;
 const mobile=touchLayout()&&(e.pointerType!=='mouse'||layoutChoice==='mobile'),control=mobile?data.controls:'sides';
 stick={id:e.pointerId,x:e.clientX,y:e.clientY,pilot:mobile?startTouchPilot(control,e.clientX,e.clientY,innerWidth,performance.now()):null};
 $('space').setPointerCapture?.(e.pointerId);
 const j=$('joystick');j.style.display=control==='joystick'&&stick.pilot.zone!==0?'block':'none';j.style.left=`${e.clientX-JOYSTICK_SIZE/2}px`;j.style.top=`${e.clientY-JOYSTICK_SIZE/2}px`;j.firstElementChild.style.transform='translate(0,0)';
 e.preventDefault();
});
$('space').addEventListener('pointermove',e=>{
 if(!stick?.pilot||stick.id!==e.pointerId)return;
 const s=stick.pilot,j=$('joystick');
 if(moveTouchPilot(s,e.clientX,e.clientY,performance.now()))game?.dash();
 if(s.mode==='joystick'){
  const v=joystickVector(s.dx,s.dy);
  j.style.display=s.boost||s.zone===0&&!s.drag?'none':'block';
  j.firstElementChild.style.transform=`translate(${v.dx}px,${v.dy}px)`;
 }
 e.preventDefault();
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('space').addEventListener(ev,e=>{
 if(!stick||stick.id!==e.pointerId)return;
 const now=performance.now();
 if(ev==='pointerup'&&stick.pilot&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)&&moveTouchPilot(stick.pilot,e.clientX,e.clientY,now))game?.dash();
 const release=ev==='pointerup'?releaseTouchPilot(stick.pilot,now):null;
 tapAssist=release?{...release,until:now+115}:null;
 stick=null;$('joystick').style.display='none';game?.setInput(0,0);
});
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(modalKind){if(e.key==='Tab'){const elements=[...$('modal').querySelectorAll('button:not(:disabled):not(.hidden),select')],first=elements[0],lastEl=elements[elements.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();lastEl?.focus();}else if(!e.shiftKey&&document.activeElement===lastEl){e.preventDefault();first?.focus();}}if(e.key==='Escape'){if(['manual','manual-detail'].includes(modalKind))closeManual();else if(modalKind==='pause'){resume();showNextLesson();}else if(!['intermission','result','onboarding','lesson'].includes(modalKind))hideModal();}return;}if(!game)return;if(e.target?.id==='wing-balance'&&['arrowup','arrowdown','arrowleft','arrowright','home','end','pageup','pagedown',' '].includes(k))return;if(e.target?.id==='wing-recall'&&[' ','enter'].includes(k))return;if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys.add(k);if(e.repeat)return;if(k==='f')activatePower(game);if(k==='q')cyclePower();if(k==='p'||k==='escape')pause();if(k===' ')game.dash();if(k==='e')game.pulse();if(k==='g')game.cable.press(game);if(k==='o')toggleOrbitalView();if(k==='r')recallWing();if(k==='j')nudgeWing(-10);if(k==='k')nudgeWing(10);});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{clearInput();if(game?.state==='playing')pause();});document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden){clearInput();if(game?.state==='playing')pause();}});window.addEventListener('resize',resize);window.addEventListener('pagehide',()=>{credit();if(game&&!game.maestro.finished)game.maestro.memoria.update(game,game.maestro.observador.update(game),game.maestro.inventor.snapshot(),game.maestro.estrategista.snapshot());});
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
updateMenu();resize();if(globalThis.location?.hash==='#combate')launch();requestAnimationFrame(frame);
watchWebRevision({revision: document.querySelector?.('meta[name=defcon-revision]')?.content || '', canReload: () => game === null && !modalKind});

const cableControl=$('cable-kit');if(cableControl)cableControl.onclick=()=>{if(game)game.cable.press(game);};

if(canStoreRewards())getRewardState().catch(()=>{});
