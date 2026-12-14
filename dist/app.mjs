import { arenaTelemetry, drawArenaRadar, recordSurvival } from './arena-v9.mjs';
import {DEMO_SECONDS,TEST_LEDGER,readAccess,updateAccess,flightLoadout,demoEnded,scopedRecordStorage} from './access-v9.mjs';
import { SHOWCASE, readEquip, storeEquip, carousel, presentation as v9HangarPresentation } from './hangar-v9.mjs';
import {activeEarthRaider,EARTH_PROTECTION} from './earth-passage.mjs';
import {readReformCampaign,storeReformCampaign,clearReformCampaign,restoreReformCampaign} from './reform-save.mjs';
import {HOSTILE_RANKS} from './reform-escalation.mjs';
import {PREMIUM_CATALOG,premiumPreview,simulatedBundleParts,brMoney} from './premium-preview.mjs';
import {FrameRetention} from './frame-retention.mjs';
import {hudText,hudProperty,hudDataset,hudStyle,hudClass} from './hud-presentation.mjs';
import {MissionNotices,openingNotice,courierNotice} from './mission-notices.mjs';
import {SpotlightGuide} from './spotlight-guide.mjs';
import {trackAnomaly,ANOMALY_SIGNAL} from './anomaly-map.mjs';
import {ARSENAL} from './hangar-arsenal.mjs';
import {openRewardLedger,transactReward,replaceRewards,DEPOSIT_IDS} from './reward-ledger.mjs';
import {ruptureStatus,ruptureTarget} from './rupture-mission.mjs';
import {coreStatus} from './core-mission.mjs';
import {siegeGate,siegeStatus} from './siege-mission.mjs';
import {interceptStatus} from './intercept-mission.mjs';
import {snapshotSuperReward} from './super-reward.mjs';
import {battleReadout} from './battle-readout.mjs';
import {contactFocus,contactThreat} from './contact-mission.mjs';
import {orderOrbitalWing,wingAllocation} from './orbital-defense.mjs';
import {orbitalEye,projectRadarContact,activeObjectiveCourier} from './orbital-view.mjs';
import {LocalPerformance} from './local-performance.mjs';
import {surveyNames,surveyRoute,surveyOrbitSites} from './solar.mjs';
import {FLEET,shipSpec,normalizeFleet,hullHandling,V9_PREMIUM_SHIP} from './fleet.mjs';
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
import {createCloudSave,recoverInterruptedRestore,RESTORE_JOURNAL,createSaveSession,withSaveLock} from './cloud-save.mjs';
import {FLIGHT_MODULES,moduleSpec} from './solo-variant.mjs';
import {visualSettings,visualControls,visualCards} from './orbital-style.mjs';
const reformPreview=new URLSearchParams(globalThis.location?.search||'').get('reforma')==='1';
const getReformStorage=()=>{try{return globalThis.localStorage;}catch{return null;}};
// Only versioned DextPlay test aliases can enter simulated access.
const v9AccessEnabled=reformPreview&&/^\/reconstrucao-3d\/v9-revisoes\/[a-f0-9]{40}\//.test(new URL(import.meta.url).pathname);
const volatileProfile=new Map();let premiumTrial='standard';
let recoveryPending=false;
try{recoveryPending=!reformPreview&&!!localStorage.getItem(RESTORE_JOURNAL);}catch{/* Storage may be disabled for a fresh session. */}
if(recoveryPending){
 try{
  const recoveryDB=await openRewardLedger();
  try{await recoverInterruptedRestore({storage:localStorage,writeRewards:r=>replaceRewards(recoveryDB,r)});}finally{recoveryDB.close();}
 }catch(error){
  const menu=document.getElementById('menu');
  if(menu){menu.classList.remove('hidden');menu.textContent='Sua cópia anterior está protegida. Feche outras abas do jogo e reabra para concluir a recuperação.';}
  throw error; // Do not start gameplay or upload a partially restored profile.
 }
}
const profileStorage=createSaveSession(reformPreview?{getItem:k=>volatileProfile.get(k)??null,setItem:(k,v)=>volatileProfile.set(k,v),removeItem:k=>volatileProfile.delete(k)}:{getItem:k=>globalThis.localStorage.getItem(k),setItem:(k,v)=>globalThis.localStorage.setItem(k,v),removeItem:k=>globalThis.localStorage.removeItem(k)});
const $=id=>document.getElementById(id), STORAGE='defcon1-edition2016', pad=n=>String(Math.floor(n)).padStart(6,'0'), clock=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(Math.floor(n%60)).padStart(2,'0')}`;
const layoutChoice=new URLSearchParams(globalThis.location?.search||'').get('layout');
const touchLayout=()=>layoutChoice==='mobile'||(layoutChoice!=='desktop'&&typeof matchMedia==='function'&&matchMedia('(pointer: coarse), (max-width: 700px)').matches);
function syncLayout(){if(document.documentElement?.dataset)document.documentElement.dataset.layout=touchLayout()?'mobile':'desktop';}
syncLayout();
const defaults={cores:0,upgrades:{hull:0,cannon:0,pulse:0,magnet:0},records:{},achievements:[],sound:true,musicVolume:80,fxVolume:90,effects:true,tutorial:false,controls:reformPreview?'sides':'joystick',controlsVersion:0,difficulty:'pilot',checkpoint:null,reserveEnabled:false,seenLessons:[],flightModule:'standard',anomaly:false,mapAnomalies:true};
let data;try{data={...defaults,...JSON.parse(profileStorage.getItem(STORAGE)||'{}')};}catch{data={...defaults};}
data.upgrades={...defaults.upgrades,...data.upgrades};for(const key of Object.keys(defaults.upgrades))data.upgrades[key]=clamp(Number(data.upgrades[key])||0,0,3)|0;data.cores=clamp(Number(data.cores)||0,0,1000000)|0;if(!data.records||typeof data.records!=='object')data.records={};if(!Array.isArray(data.achievements))data.achievements=[];if(!['cadet','pilot','ace'].includes(data.difficulty))data.difficulty='pilot';
if(!Array.isArray(data.seenLessons))data.seenLessons=[];
if(!['joystick','sides'].includes(data.controls))data.controls='joystick';
if(!Object.hasOwn(FLIGHT_MODULES,data.flightModule))data.flightModule='standard';
data.musicVolume=Number.isFinite(data.musicVolume)?clamp(data.musicVolume,0,100):80;data.fxVolume=Number.isFinite(data.fxVolume)?clamp(data.fxVolume,0,100):90;
data.anomaly=data.anomaly===true;data.reserveEnabled=data.reserveEnabled===true;
const inventoryKeys=['cores','upgrades','fleet','selectedShip','killRecords','records','achievements','checkpoint','seenLessons'];const inventory=()=>Object.fromEntries(inventoryKeys.map(k=>[k,data[k]]));const memory=new Memoria({storage:profileStorage,legacy:inventory()});Object.assign(data,memory.inventory());normalizeFleet(data);if(reformPreview){restoreV9Equip();restoreV9Controls();}
if(data.controlsVersion===3&&data.checkpoint?.progression)data.checkpoint.progression=migrateLegacySnapshot(data.checkpoint.progression);
let cloudSave=null,storageOK=true;const save=()=>{try{profileStorage.setItem(STORAGE,JSON.stringify(data));memory.inventory(inventory());storageOK=memory.flush();if(storageOK)cloudSave?.schedule();}catch{storageOK=false;}};
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const renderer=new Renderer($('space'),{skyCanvas:document.querySelector?.('#gpu-sky'),sky2dCanvas:document.querySelector?.('#sky-2d')});renderer.visual=data.visual=visualSettings(data.visual);
renderer.reformArt=reformPreview;renderer.effects=data.effects;let game=null,mode='campaign',modalKind='',last=performance.now(),accumulator=0,paidCores=0,hudTime=0,started=false,keys=new Set(),stick=null,bannerUntil=0,summaryDone=false,brakeTouch=false,guideDemo=null,lessonQueue=[],manualReturn='menu',nextLessonAt=0,evolutionUntil=0,evolutionQueue=[],hangarPreview=null,shieldAlertUntil=0,activeEvolution=null,walletSaveAt=0;
let hangarBackdropDirty=true;
const retainedFrame=new FrameRetention();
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
const missionCard=document.querySelector?.('#mission-card');
const missionNotices=new MissionNotices();
function showMissionCard(source,title,copy,tone='alert'){
 missionNotices.enqueue({source,title,copy,tone});
}
function contactRadio(text){missionNotices.enqueue({title:text});}
function updateMissionNotice(dt){
 if(!missionCard)return;
 const {notice,started}=missionNotices.tick(dt,game?.state==='playing'&&game.flightAwaiting!=='launch'&&!document.hidden);
 hudProperty(missionCard,'hidden',!notice);
 if(!notice)return;
 if(started||$('mission-card-title').textContent!==notice.title||$('mission-card-copy').textContent!==notice.copy){
  hudText($('mission-card-source'),notice.source);
  hudText($('mission-card-title'),notice.title);
  hudText($('mission-card-copy'),notice.copy);
  hudDataset(missionCard,'tone',notice.tone);
  if(started)audio.radioDuck?.();
 }
}
function readHullShape(){
 try{return profileStorage.getItem('defcon1-hull-'+memory.current.id)==='delta'?'delta':'arco';}
 catch{return 'arco';}
}
const MODE_BRIEF={
 campaign:'O primeiro intruso atacou a Terra. Pilote a partir da Base Orbital e intercepte os próximos. A origem ainda é desconhecida.',
 endless:'Defenda a órbita por quanto tempo conseguir. As ondas reagem ao seu desempenho e o seu melhor voo fica no painel.',
 flight:'Voe com a Terra ao fundo e pratique a pilotagem. Sem inimigos e sem pressão de combate.',
 duel:'Um duelo contra piloto da IA. Use a inércia para virar a mira sem perder velocidade.'
};
function updateMenu(){const brief=$('mode-brief');if(brief)brief.textContent=MODE_BRIEF[mode];$('survival-choice').classList.toggle('hidden',mode==='flight');$('survival-mode').value=data.reserveEnabled?'reserve':'normal';renderer.hullShape=readHullShape();renderer.menuShip=shipSpec(data.selectedShip);$('fleet-caption').textContent=`${renderer.menuShip.code} / ${renderer.menuShip.name.toUpperCase()}`;$('pilot-profile').innerHTML=memory.profiles.map(p=>`<option value="${p.id}">${escapeText(p.name)}</option>`).join('');$('pilot-profile').value=memory.current.id;const score=Number(data.records[`${mode}:${data.difficulty}`])||0;$('record').textContent=`RECORDE ${pad(score)}`;$('core-count').textContent=`${data.cores} cristais de plasma`;$('difficulty').value=data.difficulty;$('sound-label').textContent=data.sound?'ON':'OFF';$('sound').setAttribute('aria-label',data.sound?'Desativar som':'Ativar som');$('campaign-mode').classList.toggle('selected',mode==='campaign');$('endless-mode').classList.toggle('selected',mode==='endless');$('campaign-mode').setAttribute('aria-pressed',mode==='campaign');$('endless-mode').setAttribute('aria-pressed',mode==='endless');$('flight-mode').classList.toggle('selected',mode==='flight');$('flight-mode').setAttribute('aria-pressed',mode==='flight');$('duel-mode').classList.toggle('selected',mode==='duel');$('duel-mode').setAttribute('aria-pressed',mode==='duel');}
function clearInput(){keys.clear();stick=null;tapAssist=null;brakeTouch=false;if(game){game.setBrake(false);game.setInput(0,0);}$('joystick').style.display='none';}
function dismissSplash(){const splash=document.querySelector?.('#splash');if(!splash||splash.hidden||document.documentElement.classList.contains('v9-preparing'))return;splash.hidden=true;document.documentElement.classList?.add('splash-dismissed');}
function showModal(kind,kicker,html,closable=true){dismissSplash();clearInput();guideDemo=null;modalKind=kind;hangarBackdropDirty=true;$('hangar-backdrop').classList.toggle('hangar-retained',kind==='hangar');$('modal').dataset.kind=kind;$('modal-kicker').textContent=kicker;$('modal-content').innerHTML=html;$('modal-close').classList.toggle('hidden',!closable);$('modal').classList.remove('hidden');const focus=$('modal').querySelector('button:not(.hidden):not(:disabled),select');if(focus)focus.focus({preventScroll:true});}
function hideModal(){guideDemo=null;hangarPreview=null;modalKind='';hangarBackdropDirty=true;$('hangar-backdrop').classList.remove('hangar-retained');$('modal').classList.add('hidden');}
function banner(text,duration=2.2){$('banner').textContent=text;$('banner').classList.add('show');bannerUntil=performance.now()+duration*1000;}
let rewardDB, rewardState=null;
const pendingReward=new Map();
const canStoreRewards=()=>!reformPreview&&!!globalThis.indexedDB;
const ledger=()=>rewardDB??=(openRewardLedger().catch(e=>{rewardDB=null;throw e;}));
const whichPilot=()=>memory.current.id;
const v9Access=()=>v9AccessEnabled?readAccess(getReformStorage(),whichPilot()):null;
const v9Ship=()=>v9Access()?.tier==='premium'&&v9Access().hull===SHOWCASE?SHOWCASE:data.selectedShip;
const v9RecordStorage=()=>scopedRecordStorage(getReformStorage(),game?.v9AccessTier);
let v9Ledger;
const v9DB=()=>v9Ledger??=openRewardLedger(globalThis.indexedDB,TEST_LEDGER).catch(error=>{v9Ledger=null;throw error;});
function useV9Rewards(pilot,result){
 if(pilot!==whichPilot()||!result?.state?.wallet)return;
 const {cores,fleet}=result.state.wallet;
 data.cores=cores;data.fleet=fleet;data.upgrades={...fleet[data.selectedShip]};save();updateMenu();
}
async function prepareV9Wallet(){
 const pilot=whichPilot(),legacy={cores:data.cores,fleet:structuredClone(data.fleet)};
 const result=await transactReward(await v9DB(),pilot,{type:'wallet:init',legacy});
 useV9Rewards(pilot,result);
 return result;
}
function v9CampaignStorage(){
 const ls=getReformStorage(); if(!v9AccessEnabled||!ls)return ls;
 const pilot=whichPilot(),prefix='campanha-v9:'+pilot+':';
 const prior=k=>{
  const scoped=ls.getItem(prefix+k);
  if(scoped!==null||pilot!=='pilot-1'||ls.getItem(prefix+'migrado'))return scoped;
  const legacy=ls.getItem(k);if(legacy!==null)ls.setItem(prefix+k,legacy);
  ls.setItem(prefix+'migrado','1');return legacy;
 };
 return {getItem:prior,setItem:(k,v)=>{ls.setItem(prefix+'migrado','1');ls.setItem(prefix+k,v);},removeItem:k=>{ls.setItem(prefix+'migrado','1');ls.removeItem(prefix+k);}};
}
function useRewardState(profile,state){
 if(profile!==whichPilot())return;
 rewardState=state;data.cores=state.wallet.cores;data.fleet=state.wallet.fleet;data.upgrades={...data.fleet[data.selectedShip]};save();updateMenu();
}
function rewardAction(profile,action,legacy=null){return withSaveLock(async()=>{profileStorage.assertCurrent();return rewardActionInner(profile,action,legacy);});}
async function rewardActionInner(profile,action,legacy=null){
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
function creditV9(run){
 if(run.creditPending||run.cores<=(run.v9Paid??0))return;
 run.creditPending=true;const earned=run.cores,pilot=run.rewardPilot;
 v9DB().then(async db=>{
  const result=await transactReward(db,pilot,{type:'wallet:credit',runId:run.runId,earned,baseline:0});
  useV9Rewards(pilot,result);
  if(result.changed||result.reason==='already-credited'){
   run.v9Paid=Math.max(run.v9Paid??0,earned);
   if(run===game)paidCores=run.v9Paid;
  }
 }).catch(()=>{if(run===game)banner('CRÉDITO DE TESTE NÃO GRAVADO');}).finally(()=>{
  run.creditPending=false;
  if((run.v9Paid??0)>=earned&&run.cores>earned)creditV9(run);
 });
}
function credit(){
 if(!game)return;
 const amount=Math.max(0,game.cores-paidCores);if(!amount)return;
 if(v9AccessEnabled){creditV9(game);return;}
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
 try{profileStorage.setItem(outboxKey(profile),JSON.stringify(action));}catch{}
 pendingReward.set(profile,true);
 return rewardAction(profile,action,profile===whichPilot()?{cores:data.cores,fleet:data.fleet}:null)
  .then(r=>{try{profileStorage.removeItem(outboxKey(profile));}catch{}return r.changed;})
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
function checkpoint(){if(reformPreview){if(!v9AccessEnabled||game?.v9AccessTier==='premium')storeReformCampaign(v9CampaignStorage(),game);return;}if(!game||game.mode!=='campaign'||game.state!=='playing')return;data.checkpoint={...(game.coreMission?.phase==='escape'?{coreEscape:true}:{}),runId:game.runId,stage:game.stage,dock:game.dockCheckpoint(),difficulty:game.difficulty,score:game.score,kills:game.kills,killsByTier:{...game.killsByTier},ship:game.ship.id,flightModule:game.flightModule,flightConfig:game.flightConfig,arsenal:game.arsenal,rewardBaseline:game.rewardBaseline,anomaly:!!game.gravityField,mapAnomalies:!!game.anomalyMap,worldSeed:game.anomalyMap?.seed,upgrades:{...game.upgrades},shield:game.player.shield,nearMisses:game.nearMisses,cores:game.cores,hp:game.player.hp,perks:{...game.perks},time:game.time,reserveUsed:game.player.reserveUsed,reserveEnabled:game.reserveEnabled,overloadsUsed:game.overloadsUsed,maxChain:game.maxChain,progression:{...game.progression.snapshot(),powers:game.unlockedPowers},superReward:snapshotSuperReward(game)};save();}
function achievement(id){if(data.achievements.includes(id))return;data.achievements.push(id);save();banner(`CONQUISTA / ${id}`,2.5);}
let surveyed=new Set();
function loadSurvey(){
 let entries=[];
 try{entries=JSON.parse(profileStorage.getItem('defcon1-survey-'+memory.current.id)||'[]');}catch{}
 surveyed=new Set(surveyNames.filter(name=>Array.isArray(entries)&&entries.includes(name)));
}
function updateSurvey(){
 const mineral=game?.reform?'':updateDeposit();
 hudText($('survey-status'),'VOO LIVRE'+(mineral?' · '+mineral:''));
}
function surveySummary(){return '<p class="body-copy">Voo livre perto da Terra. Sem inimigos nem meta de combate.</p>';}
let deathPresentation=null,tapAssist=null;
function controlBriefCount(){
 try{return Math.min(3,Math.max(0,Number(profileStorage.getItem('defcon1-mobile-brief-'+memory.current.id))||0));}catch{return 0;}
}
function showControlBrief(){
 const hint=$('hint');
 hint.style.opacity='1';
 if(!touchLayout()){$('hud').classList.remove('control-brief-live');hint.classList.remove('control-brief');hint.textContent='↑: iniciar · A / D ou ← / →: curvar · ↓: '+(game.reform?'ré':'freio')+' · Espaço: impulso';game.controlBriefUntil=game.time+4;return;}
 const count=controlBriefCount(),cue=mobileBriefing(data.controls,count);
 try{profileStorage.setItem('defcon1-mobile-brief-'+memory.current.id,String(Math.min(3,count+1)));}catch{}
 game.controlBriefUntil=game.time+cue.seconds;$('hud').classList.add('control-brief-live');
 const described=game.reform?cue.description.replace('Segure no centro para corrigir a deriva.','Segure no centro para dar ré.'):cue.description;
 hint.classList.add('control-brief');hint.setAttribute('aria-label',described);
 const turn=cue.mode==='joystick'?'<span><i>⟷</i> Joystick</span>':'<span><i>‹</i> Esquerda</span><span><i>›</i> Direita</span>';
 hint.innerHTML='<div class="control-trace">'+turn+'<span><i>⊙</i> '+(game.reform?(cue.training?'Centro · ré':'Ré'):(cue.training?'Centro · freio':'Freio'))+'</span><span><i>↑</i> Impulso</span></div>'+
 (cue.training?'<small>'+described+'</small>':'');
}
function touchLesson(key){
 if(!touchLayout())return null;
 if(key==='flight')return {copy:mobileBriefing(data.controls,0).description,tip:'Os gestos de freio e impulso são os mesmos nos dois modos. Troque só a direção em Ajustes.'};
 if(key==='dash')return {copy:'Deslize rápido para cima para impulsionar na direção da nave.',tip:'O botão IMPULSO também funciona. Arrasto curto do joystick só muda a direção.'};
 return null;
}
function startGame(cp=null,reformSave=null){setTactical(false);if(reformPreview)cp=null;if(!profileStorage.current()){banner("Backup recuperado em outra aba. Reabra o jogo.");return;}retainedFrame.reset();if(canStoreRewards())getRewardState().catch(()=>{});deathPresentation=null;missionNotices.reset();if(missionCard)missionCard.hidden=true;dismissSplash();if(mode==="flight")loadSurvey();lessonQueue=[];nextLessonAt=0;evolutionQueue=[];evolutionUntil=0;activeEvolution=null;hideModal();audio.init();clearInput();document.querySelector?.('#orbital-view')?.setAttribute('aria-pressed','false');const access=v9Access(),loadout=access?flightLoadout(access,reformSave?.ship||v9Ship(),data.fleet):null;game=new Game({mode,reform:reformPreview,difficulty:reformSave?.difficulty??(cp?cp.difficulty:data.difficulty),ship:loadout?.ship??(reformSave?.ship||cp?.ship||data.selectedShip),upgrades:loadout?.upgrades??{...(cp?.upgrades||data.upgrades)},v9Module:loadout?.v9Module,v9PremiumHull:loadout?.v9PremiumHull,stage:cp?cp.stage:0,reserveUsed:reformSave?.reserveUsed??cp?.reserveUsed,reserveEnabled:mode!=='flight'&&(reformSave?.reserve??(cp?cp.reserveEnabled!==false:data.reserveEnabled)),progression:cp?.progression,memory,runId:access?(reformSave?.runId??('v9:'+crypto.randomUUID())):cp?.runId,flightModule:cp?(cp.flightModule||'standard'):data.flightModule,flightConfig:cp?.flightConfig??rewardState?.config??'original',arsenal:cp?.arsenal??rewardState?.arsenal??'none',anomaly:false,hazardMap:cp?.mapAnomalies??data.mapAnomalies,worldSeed:cp?.worldSeed,orbitalIntro:!cp||mode==='campaign'&&cp.stage===0,campaignObjectives:true,extendedCampaign:true,manualFlight:true,coreEscape:cp?.coreEscape===true,superReward:cp?.superReward});if(reformPreview&&reformSave&&game.escalation)restoreReformCampaign(game,reformSave);game.v9AccessTier=access?.tier??null;if(access)game.cores=reformSave?.earned??0;game.missionNoticeReady=(id,notice)=>missionNotices.before(id,notice);game.reformNoticeDone=rank=>missionNotices.hasCompleted('reform:'+rank);game.premiumVisual=premiumPreview(premiumTrial);if(cp){game.score=Number(cp.score)||0;game.kills=Number(cp.kills)||0;game.nearMisses=Number(cp.nearMisses)||0;game.cores=Number(cp.cores)||0;game.time=Number(cp.time)||0;game.overloadsUsed=clamp(Number(cp.overloadsUsed)||0,0,100000)|0;game.maxChain=clamp(Number(cp.maxChain)||0,0,1000)|0;game.perks={...game.perks,...cp.perks};game.player.hp=clamp(Number(cp.hp)||game.player.maxHp,1,game.player.maxHp);game.player.shield=clamp(cp.shield===undefined?game.player.maxShield:Number(cp.shield)||0,0,game.player.maxShield);game.killsByTier={1:game.kills,2:0,3:0,...cp.killsByTier};if(cp.dock)game.restoreDockCheckpoint(cp.dock);}game.rewardPilot=whichPilot();game.rewardBaseline=cp?.rewardBaseline??game.cores;paidCores=access?0:game.cores;summaryDone=false;renderer.resetTransientEffects();renderer.camera={x:0,y:0,zoom:1};renderer.effects=data.effects;game.resize(innerWidth,innerHeight);$('menu').classList.add('hidden');$('hud').classList.remove('hidden');$('hud').dataset.mode=mode;$('hud').dataset.reform=game.reform?'yes':'no';showControlBrief();started=true;accumulator=0;last=performance.now();checkpoint();updateHUD();if(mode==='campaign'&&!cp&&!game.contactMission){if(game.escalation){if(!reformSave)missionNotices.enqueue({id:'reform-opening',source:'COMANDO DA BASE ORBITAL',title:'Intruso confirmado',copy:'O primeiro intruso atacou. A origem é desconhecida. Decole da Base Orbital e proteja a Terra.',tone:'info'});}else contactRadio('Proteja a Base Orbital');}data.tutorial=true;data.controlsVersion=5;save();if(mode==='flight'){queueLesson('flight');queueLesson('dash');}else{queueLesson('shield',{priority:true});queueLesson('flight');queueLesson('aim');queueLesson('dash');queueLesson('pulse');queueLesson('overload');queueLesson('space');}}
function launch(){if(!profileStorage.current()){banner("Backup recuperado em outra aba. Reabra o jogo.");return;}if(canStoreRewards()&&!rewardState){getRewardState().finally(()=>launchReady()).catch(()=>{});return;}if(v9AccessEnabled){prepareV9Wallet().then(()=>launchReady()).catch(()=>banner('Armazenamento de teste indisponível. Tente novamente.'));return;}launchReady();}
function launchReady(){audio.init();if(reformPreview&&mode==='campaign'){
 const resume=!v9AccessEnabled||v9Access()?.tier==='premium'?readReformCampaign(v9CampaignStorage()):null;
 if(!resume){startGame();return;}
 const label=resume.phase==='mother'?'Nêmesis':HOSTILE_RANKS[resume.rank].name+' · '+resume.count+'/'+HOSTILE_RANKS[resume.rank].quota;
 showModal('continue','CAMPANHA DE TESTE',`<h2 id="modal-title">Retomar campanha?</h2><p class="body-copy">Ponto de retorno: <strong>${label}</strong>. O combate recomeça neste escalão, com a nave e o casco salvos.</p><button class="primary" id="resume-run">RETOMAR MISSÃO</button><button class="outline" id="new-run">COMEÇAR DO ZERO</button>`);
 $('resume-run').onclick=()=>startGame(null,resume);$('new-run').onclick=()=>{clearReformCampaign(v9CampaignStorage());startGame();};return;
 }if(mode==='campaign'&&data.checkpoint&&(data.checkpoint.stage>0||data.checkpoint.stage===0&&data.checkpoint.dock)&&data.checkpoint.stage<=4){const cp=data.checkpoint;showModal('continue','SINAL RECUPERADO',`<h2 id="modal-title">Sua missão continua.</h2><p class="body-copy">Último ponto seguro: <span class="focus-detail">DEFCON ${5-cp.stage} / ${SECTORS[cp.stage].name}</span>.<br>Continue com ${shipSpec(cp.ship).name}, a dificuldade e as melhorias daquela missão.<br>Regra de sobrevivência: ${cp.reserveEnabled!==false?'Reserva de emergência':'Jogar normal'}.</p><button class="primary" id="resume-run"><span>RETOMAR MISSÃO</span><span>↗</span></button><button class="outline" id="new-run">COMEÇAR DO ZERO</button>`);$('resume-run').onclick=()=>startGame(cp);$('new-run').onclick=()=>startGame();}else startGame();}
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
 if(game?.contactMission&&game.stageTime<7.5)return;
 if(!lessonQueue.length||game?.time<nextLessonAt||modalKind||game?.state!=='playing'||evolutionUntil||evolutionQueue.length)return;
 const item=lessonQueue.shift(),o=LESSONS[item.key];if(!data.seenLessons.includes(item.key))data.seenLessons.push(item.key);save();notifyEvolution({key:item.key,name:item.name||o.name,copy:item.copy||touchLesson(item.key)?.copy||o.copy});
}
function notifyEvolution(detail){if(detail.level){const index=evolutionQueue.findIndex(e=>!e.level);evolutionQueue.splice(index<0?evolutionQueue.length:index,0,detail);}else evolutionQueue.push(detail);if(!modalKind)showEvolution();}
function showEvolution(){
 if(!evolutionQueue.length||game?.time<nextLessonAt||evolutionUntil||modalKind||game?.state!=='playing')return;const detail=evolutionQueue.shift();activeEvolution=detail;
 $('evolution-toast-icon').textContent=LESSONS[detail.key]?.icon||'↗';$('evolution-toast-name').textContent=detail.name;$('evolution-toast-copy').textContent=detail.copy;$('evolution-toast').classList.remove('hidden');evolutionUntil=game.time+5;nextLessonAt=evolutionUntil+6;
}
const spotlight=new SpotlightGuide($,()=>{
 const returnToPause=spotlightReturn==='pause';
 modalKind='';
 if(game){game.resume();if(returnToPause)pause();else{clearInput();accumulator=0;last=performance.now();}}
 else $('help').focus({preventScroll:true});
});
let spotlightReturn='menu';
function openSpotlight(){
 spotlightReturn=manualReturn;
 hideModal();clearInput();
 if(game?.state==='playing')game.pause();
 modalKind='spotlight';
 if(!spotlight.open(game)){modalKind='';if(game)game.resume();}
}
function manualLevel(key){return game?.progression.levels[key==='pulseAdvanced'?'pulse':key]??(['weapon','pulse'].includes(key)?1:0);}
function openManual(from=null){
 if(from)manualReturn=from;else{manualReturn=game?.state==='playing'?'play':modalKind==='pause'?'pause':'menu';if(game?.state==='playing')game.pause();}
 const groups=['PILOTAGEM','HABILIDADE','ESCOLTA','ARMAMENTO','EVOLUÇÃO','SUPRIMENTO','PROTEÇÃO','AMEAÇA'];
 showModal('manual','MANUAL VISUAL',`<h2 id="modal-title">Tudo ao seu alcance.</h2><p class="manual-intro">Toque em um sistema para ver como ele funciona.</p><button id="manual-spotlight" class="outline">GUIA INTERATIVO DA TELA</button>${groups.map(group=>`<div class="manual-category">${group}</div><div class="manual-grid">${Object.entries(LESSONS).filter(([,o])=>o.category===group).map(([key,o])=>`<button class="manual-card" data-lesson="${key}"><span class="manual-symbol">${o.icon}</span><strong>${o.name}</strong><small>${['assault','interceptor','guardian'].includes(key)?manualLevel(key)?'ATIVA · NÍVEL '+manualLevel(key):'A CONQUISTAR':data.seenLessons.includes(key)?'REVISAR':'VER DEMONSTRAÇÃO'}</small></button>`).join('')}</div>`).join('')}<button id="manual-return" class="primary"><span>${game?'VOLTAR À MISSÃO':'VOLTAR AO INÍCIO'}</span><span>↗</span></button>`);
 for(const b of $('modal-content').querySelectorAll('[data-lesson]'))b.onclick=()=>manualDetail(b.dataset.lesson);
 $('manual-return').onclick=closeManual;$('manual-spotlight').onclick=openSpotlight;
}
function manualDetail(key){const level=manualLevel(key)||1;showModal('manual-detail','MANUAL / DEMONSTRAÇÃO',lessonHTML(key,{level,buttonId:'manual-back',button:'VOLTAR AO MANUAL'}));attachDemo(key,level);$('manual-back').onclick=()=>openManual(manualReturn);}
function closeManual(){if(manualReturn==='pause'){hideModal();if(game)game.resume();pause();}else if(game){resume();showNextLesson();}else hideModal();}

function pause(){if(!game||!game.pause())return;if(game.escalation)checkpoint();audio.effect('sector');showModal('pause','TRANSMISSÃO SUSPENSA',`<h2 id="modal-title">Respira.<br>O espaço espera.</h2>${game.mode==="flight"?surveySummary():`<p class="body-copy">DEFCON ${5-Math.min(game.stage,4)} · ${game.sector.name}<br>${pad(game.score)} pontos / ${game.kills} abates</p>`}<button id="continue" class="primary"><span>CONTINUAR</span><span>↗</span></button><button id="pause-manual" class="outline">MANUAL VISUAL</button><button id="exit" class="outline">VOLTAR AO INÍCIO</button><p class="credits">A campanha guarda o início do último setor. Núcleos coletados são preservados.</p>`);$('continue').onclick=()=>{resume();showNextLesson();};$('pause-manual').onclick=()=>openManual('pause');$('exit').onclick=toMenu;}
function resume(){if(!profileStorage.current()){banner("Backup recuperado em outra aba. Reabra o jogo.");return;}hideModal();clearInput();if(game)game.resume();accumulator=0;last=performance.now();audio.init();}
function recordKills(){if(!game)return;data.killRecords.total=Math.max(data.killRecords.total,game.kills);for(const tier of [1,2,3])data.killRecords[tier]=Math.max(data.killRecords[tier],game.killsByTier[tier]);}
function toMenu(){if(game?.escalation)checkpoint();recordKills();lessonQueue=[];nextLessonAt=0;evolutionQueue=[];evolutionUntil=0;activeEvolution=null;guideDemo=null;if(game&&!game.maestro.finished)game.maestro.memoria.update(game,game.maestro.observador.update(game),game.maestro.inventor.snapshot(),game.maestro.estrategista.snapshot());$('evolution-toast').classList.add('hidden');$('shield-alert').classList.remove('show');credit();if(game){const key=`${game.mode}:${game.difficulty}`;data.records[key]=Math.max(Number(data.records[key])||0,game.score);save();}hideModal();clearInput();renderer.resetTransientEffects();game=null;$('hud').classList.add('hidden');$('menu').classList.remove('hidden');$('banner').classList.remove('show');updateMenu();$('start').focus({preventScroll:true});}
function sectorReward(event){
 credit();checkpoint();
 renderer.floating(game.player.x,game.player.y-30,'+'+event.reward+' PLASMA · SETOR CONCLUÍDO','#d5baff');
}

function results(victory){recordKills();
  if(game?.reform&&game.mode==='endless'&&!summaryDone)arenaBest=recordSurvival(v9RecordStorage(),whichPilot(),game.difficulty,game.time);
  if(summaryDone)return;lessonQueue=[];nextLessonAt=0;evolutionQueue=[];evolutionUntil=0;activeEvolution=null;summaryDone=true;credit();renderer.resetTransientEffects();game.particles.length=0;game.rings.length=0;game.chainLinks.length=0;const key=`${game.mode}:${game.difficulty}`,old=Number(data.records[key])||0,newRecord=game.score>old;data.records[key]=Math.max(old,game.score);if(game.mode==='campaign'&&game.missionFailure!=='transmission'&&(victory||!(game.coreMission||game.ruptureMission)))data.checkpoint=null;if(victory)achievement('Sinal cortado');save();
  const newAwards=data.achievements.slice(-3);
 const e=game.earthPassage,defense=e?`<div class="stat"><span>PROTEÇÃO DA TERRA</span><strong>${Math.max(0,EARTH_PROTECTION-e.breaches)} / ${EARTH_PROTECTION}</strong></div><div class="stat"><span>INTERCEPTAÇÕES / PILOTO · ALA</span><strong>${e.pilotInterceptions} · ${e.wingInterceptions}</strong></div>`:'';
  showModal('result',victory?'SINAL ENCERRADO':'MISSÃO ENCERRADA',`<h2 id="modal-title">${victory?(game.mode==='duel'?'Duelo vencido.':game.escalation?'Nêmesis abatida.<br>A ruptura perdeu o sinal.':game.coreMission?'Terra a salvo.<br>Sinal recebido.':'O Núcleo caiu.<br>Você ainda está aqui.'):game.missionFailure==='transmission'?'O mensageiro escapou.<br>Ele alcançou o Vespeiro.':game.missionFailure==='dock'?'Cargueiro perdido.<br>A defesa orbital caiu.':game.missionFailure==='earth'?'Terra atingida.<br>A defesa caiu após três brechas.':'Nave abatida.<br>Prepare a próxima saída.'}</h2><div class="result-label">${newRecord?'NOVO RECORDE / ':''}${game.mode==='campaign'?'CAMPANHA':game.mode==='duel'?'DUELO':'INFINITO'} · ${{cadet:'CADETE',pilot:'PILOTO',ace:'ÁS'}[game.difficulty]}</div><div class="stats">${defense}<div class="stat"><span>PONTUAÇÃO</span><strong>${pad(game.score)}</strong></div><div class="stat"><span>ELIMINADOS / RECORDE ${data.killRecords.total}</span><strong>${game.kills}</strong></div>${game.reform?HOSTILE_RANKS.map((rank,i)=>`<div class="stat"><span>${rank.name}</span><strong>${game.reformKills[i]}</strong></div>`).join(''):[1,2,3].map(tier=>`<div class="stat"><span>NÍVEL ${tier} / RECORDE ${data.killRecords[tier]}</span><strong>${game.killsByTier[tier]}</strong></div>`).join('')}<div class="stat"><span>DESVIOS POR POUCO</span><strong>${game.nearMisses}</strong></div><div class="stat"><span>TEMPO DE VOO</span><strong>${clock(game.time)}</strong></div><div class="stat"><span>MAIOR CADEIA</span><strong>×${game.maxChain}</strong></div><div class="stat"><span>DESCARGAS CAPACITIVAS</span><strong>${game.overloadsUsed}</strong></div><div class="stat"><span>CRISTAIS GANHOS</span><strong>+${game.cores}</strong></div><div class="stat"><span>CRISTAIS NO HANGAR</span><strong>${data.cores}</strong></div></div>${!victory?showFlightRecap(game.flightRecap.view()):''}${upgradeProgressHTML()}${newAwards.map(a=>`<div class="achievement">↗ ${a}</div>`).join('')}<button id="retry" class="primary"><span>${victory?'VOAR DE NOVO':'TENTAR DE NOVO'}</span><span>↗</span></button><button id="result-hangar" class="outline">MELHORAR A NAVE</button><button id="result-home" class="outline">VOLTAR AO INÍCIO</button>`);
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
const BAYS={
 vanguard:'M34 16 48 7 54 11 45 25 25 27 15 18 8 13 12 7 28 11 32 18Z',
 lancer:'M55 17 27 9 19 3 21 13 8 17 21 21 19 31 27 25Z',
 cyclone:'M53 17 32 7 22 1 11 7 16 15 5 17 16 19 11 27 22 33 32 27Z',
 bastion:'M52 8 43 3 18 3 8 8 5 17 8 26 18 31 43 31 52 26 55 17Z'
};
const bayIcon=o=>`<svg viewBox="0 0 60 34" aria-hidden="true" focusable="false"><path fill="currentColor" fill-opacity=".34" stroke="currentColor" stroke-width="1.5" d="${BAYS[o.id]}"/><path fill="none" stroke="currentColor" stroke-width="2" d="M15 13v8m6-8v8m10-4h13"/></svg>`;
function restoreV9Controls(){
 try{
  const control=getReformStorage()?.getItem('arena-v9:controles:'+memory.current.id);
  data.controls=control==='joystick'?'joystick':'sides';
 }catch{data.controls='sides';}
}
function bindV9Controls(){
 const select=$('v9-control-mode');if(!select)return;
 select.value=data.controls;
 select.onchange=()=>{
  const control=select.value==='joystick'?'joystick':'sides';
  let persisted=false;try{const store=getReformStorage(),key='arena-v9:controles:'+memory.current.id;store?.setItem(key,control);persisted=store?.getItem(key)===control;}catch{}
  data.controls=control;save();hudText($('v9-control-confirm'),persisted?'Controle salvo.':'Controle alterado nesta sessão.');
 };
}
function restoreV9Equip(){
 const choice=readEquip(getReformStorage(),memory.current.id);
 if(choice){data.selectedShip=choice;data.upgrades={...data.fleet[choice]};}
}
let v9Curtain=false,v9IgnoreClick=0,v9AssetReady=false,v9HangarRequest=0;
const v9HangarImage=reformPreview?new Image():null;
if(v9HangarImage){
 v9HangarImage.src=new URL('./hangar-v9.webp',import.meta.url).href;
 v9HangarImage.decode().then(()=>{v9AssetReady=true;}).catch(()=>{});
}
function hangarV9(feedback='',id=data.selectedShip,open=false,focus=null){
 const access=v9Access(), equipped=access?v9Ship():data.selectedShip;
 const current=FLEET.some(o=>o.id===id)||id===SHOWCASE?id:equipped;
 v9Curtain=open;
 const stock=FLEET.find(o=>o.id===current), ship=stock||(current===SHOWCASE&&access?.tier==='premium'?V9_PREMIUM_SHIP:null);
 showModal('hangar-v9','HANGAR XF',v9HangarPresentation({id:current,selected:equipped,open,feedback,cores:data.cores,installed:data.fleet[current],upgrades,access}));
 const panel=$('modal-content'),dock=$('hv9-carousel');
 function browse(next,action){menuTone('uiBrowse');hangarV9('',next,open,action);}
 $('hv9-prev').onclick=()=>browse(carousel(current,-1),'hv9-prev');
 $('hv9-next').onclick=()=>browse(carousel(current,1),'hv9-next');
 for(const b of dock.querySelectorAll('[data-offset]'))b.onclick=()=>browse(carousel(current,Number(b.dataset.offset)),'active-ship');
 dock.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();browse(carousel(current,e.key==='ArrowLeft'?-1:1),e.key==='ArrowLeft'?'hv9-prev':'hv9-next');}};
 let start=null;
 dock.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')start=[e.clientX,e.clientY];},{passive:true});
 dock.addEventListener('pointerup',e=>{if(!start)return;const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;if(Math.abs(dx)>34&&Math.abs(dx)>Math.abs(dy)*1.35){v9IgnoreClick=Date.now()+280;browse(carousel(current,dx>0?-1:1),'active-ship');}},{passive:true});
 dock.addEventListener('pointercancel',()=>{start=null;},{passive:true});
 dock.addEventListener('click',e=>{if(Date.now()<v9IgnoreClick){e.preventDefault();e.stopImmediatePropagation();}},true);
 const toggle=$('hv9-access'),module=$('hv9-module');
 if(toggle)toggle.onclick=()=>{
  const tier=access.tier==='premium'?'free':'premium';
  const ok=updateAccess(getReformStorage(),whichPilot(),{tier});
  hangarV9(ok?(tier==='premium'?'Acesso completo simulado · sem cobrança.':'Prévia grátis · trecho de '+DEMO_SECONDS+' segundos.'):'Não foi possível salvar a opção de teste.',current,open,'hv9-access');
 };
 if(module)module.onclick=()=>{
  if(v9Access()?.tier!=='premium')return;
  const ok=updateAccess(getReformStorage(),whichPilot(),{module:!access.module});
  hangarV9(ok?(!access.module?'Defletor equipado · +30 de escudo no próximo voo.':'Defletor removido.'):'Não foi possível salvar o defletor.',current,true,'hv9-module');
 };
 $('hv9-improve').onclick=()=>hangarV9('',current,!open,open?'hv9-improve':'hv9-curtain-close');
 $('hv9-curtain-close').onclick=()=>hangarV9('',current,false,'hv9-improve');
 const choice=$('hv9-upgrade-choice'), apply=$('hv9-upgrade-apply');
 if(choice&&apply&&ship)choice.onchange=()=>{
  const k=choice.value,m=upgrades[k],cost=m.cost[data.fleet[ship.id][k]],ready=cost!=null&&cost<=data.cores;
  apply.dataset.hv9Upgrade=k;apply.disabled=!ready;apply.textContent=cost==null?'Máximo':ready?'Instalar · '+cost+' cristais':'Faltam '+(cost-data.cores)+' cristais';
  $('hv9-upgrade-help').textContent=m.description;
 };
 function equip(launchAfter){
  if(!ship)return;
  const same=ship.id===equipped;
  if(!same){
   if(ship.id===SHOWCASE&&v9Access()?.tier!=='premium')return;
   let persisted=ship.id===SHOWCASE?updateAccess(getReformStorage(),whichPilot(),{hull:SHOWCASE}):storeEquip(getReformStorage(),whichPilot(),ship.id);
   if(access?.tier==='premium'&&ship.id!==SHOWCASE&&persisted)persisted=updateAccess(getReformStorage(),whichPilot(),{hull:null});
   if(ship.id!==SHOWCASE){data.selectedShip=ship.id;data.upgrades={...data.fleet[ship.id]};save();}
   updateMenu();menuTone('uiConfirm');
   if(!launchAfter){hangarV9(persisted?'Nave equipada e salva.':'Nave equipada nesta sessão. Não foi possível salvar.',ship.id,open,'hv9-launch');return;}
   if(!persisted){hangarV9('Nave equipada nesta sessão. Não foi possível salvar.',ship.id,open,'hv9-launch');return;}
  }
  if(launchAfter){hideModal();launch();}
 }
 $('hv9-equip').onclick=()=>equip(false);
 $('hv9-launch').onclick=()=>equip(true);
 for(const b of panel.querySelectorAll('[data-hv9-upgrade]'))b.onclick=async()=>{
  if(!stock)return;const k=b.dataset.hv9Upgrade,entry=upgrades[k],loadout=data.fleet[ship.id];
  const l=loadout[k],cost=entry?.cost[l];if(cost==null||data.cores<cost)return;
  if(access){
   b.disabled=true;const pilot=whichPilot();
   try{const r=await transactReward(await v9DB(),pilot,{type:'wallet:upgrade',ship:ship.id,key:k,expectedLevel:l});useV9Rewards(pilot,r);
    if(pilot===whichPilot()&&modalKind==='hangar-v9')hangarV9(r.changed?entry.name+' instalada na '+ship.name+'.':'O saldo ou nível mudou. Confira e tente novamente.',ship.id,true,'hv9-curtain-close');
   }catch{if(pilot===whichPilot()&&modalKind==='hangar-v9')hangarV9('O ajuste não foi gravado.',ship.id,true,'hv9-curtain-close');}
   return;
  }
  data.cores-=cost;loadout[k]=l+1;data.upgrades={...data.fleet[data.selectedShip]};save();updateMenu();
  hangarV9(entry.name+' instalada na '+ship.name+'.',ship.id,true,'hv9-curtain-close');
 };
 if(focus==='active-ship')dock.querySelector('[aria-current=true]')?.focus({preventScroll:true});
 else if(focus)$(focus)?.focus({preventScroll:true});
}
function hangar(feedback='',shipId=v9AccessEnabled?v9Ship():data.selectedShip,loaded=false){
  if(reformPreview){
   const id=++v9HangarRequest,kind=modalKind;
   if(v9AssetReady){hangarV9(feedback,shipId??v9Ship());return;}
   v9HangarImage.decode().then(()=>{v9AssetReady=true;if(id===v9HangarRequest&&modalKind===kind&&!$('menu').classList.contains('hidden'))hangarV9(feedback,shipId??v9Ship());}).catch(()=>banner('Naves ainda indisponíveis. Recarregue e tente novamente.'));
   return;
  }
  if(!loaded&&canStoreRewards()){const profile=whichPilot();getRewardState().then(async()=>{let pending;try{pending=JSON.parse(profileStorage.getItem(outboxKey(profile))||'null');}catch{}if(pending)await captureBlackBox(profile,pending);}).then(()=>{if(modalKind==='hangar'&&whichPilot()===profile&&hangarPreview?.id===shipId)hangar(feedback,shipId,true);}).catch(()=>{});}
  const demo=simulatedBundleParts();
  const showcase='<section class="premium-preview" aria-label="Vitrine premium"><header><h3>Vitrine premium</h3><small>DEMONSTRAÇÃO / SEM COBRANÇA</small></header><p>Teste o visual na nave. Nenhuma opção muda dano, alcance ou cadência.</p>'+Object.entries(PREMIUM_CATALOG).map(([id,look])=>'<article><div class="premium-dot" style="--swatch:'+(look.hull||look.bolt||'#a5b7df')+'" aria-hidden="true"></div><div><b>'+look.name+'</b><p>'+look.description+'</p><div class="premium-actions"><button type="button" data-premium="'+id+'" aria-pressed="'+(premiumTrial===id)+'">'+(premiumTrial===id?'Em teste':'Experimentar')+'</button>'+'</div></div></article>').join('')+'<aside class="premium-simulation"><b>Simulação de pacote · '+demo.percent+'%</b><span><strong>'+brMoney(demo.price)+'</strong> · economia de '+brMoney(demo.saving)+'</span><small>Avulsos na simulação: '+brMoney(demo.base)+'. Exemplo; não é uma oferta.</small></aside></section>';
  const arsenal=canStoreRewards()?'<div class="engineering-label">ARSENAL / EQUIPAMENTO ESPECIAL</div>'+Object.entries(ARSENAL).map(([id,kit])=>{
   const owned=rewardState?.weapons?.includes(id),active=rewardState?.arsenal===id;
   return '<div class="upgrade"><div class="upgrade-info"><h3>'+kit.name+'</h3><p>'+kit.description+'</p></div><button class="buy" data-arsenal="'+id+'" '+(active||(!owned&&data.cores<kit.price)?'disabled':'')+'>'+(active?'EQUIPADO':owned?'EQUIPAR':kit.price+' ◇')+'</button></div>';
  }).join('')+(rewardState?.arsenal&&rewardState.arsenal!=='none'?'<button class="outline" data-arsenal="none">RETIRAR EQUIPAMENTO ESPECIAL</button>':''):'';
  const configurations=rewardState?.blackBox?'<div class="engineering-label">CAIXA-PRETA / CONFIGURAÇÃO DE VOO</div><p class="body-copy">Interceptor: mais velocidade, menos escudo. Bastião: mais escudo, menos velocidade. Uma configuração por vez. Troca grátis.</p><div class="fleet-tabs" role="group" aria-label="Configuração de voo">'+[['original','Original'],['interceptor','Interceptor'],['bastiao','Bastião']].map(([id,name])=>'<button data-flight-config="'+id+'" aria-pressed="'+(rewardState.config===id)+'">'+name+'</button>').join('')+'</div>':'';
  const ship=shipSpec(shipId),index=FLEET.indexOf(ship),installed=data.fleet[ship.id];hangarPreview=ship;
  showModal('hangar','HANGAR / FROTA XF',`<header class="hangar-bridge"><div><p>COMANDO DE LANÇAMENTO</p><h2 id="modal-title">Hangar XF</h2></div><span>◈ FROTA OPERACIONAL</span></header><section class="hangar-inspection" aria-label="Inspeção da nave">${feedback?`<div class="installed-upgrade">${feedback}</div>`:''}<div class="balance">${data.cores} <small>CRISTAIS DE PLASMA</small></div><div class="fleet-view"><canvas id="hangar-deck" aria-hidden="true"></canvas><canvas id="hangar-preview" aria-label="Nave ${ship.name}, nível base 1"></canvas><button id="ship-prev" class="fleet-arrow prev" aria-label="Nave anterior">‹</button><button id="ship-next" class="fleet-arrow next" aria-label="Próxima nave">›</button></div>${ship.kind==='player'?'<label class="setting-row">Casco da Vanguarda<select id="hull-shape"><option value="arco">Arco</option><option value="delta">Delta</option></select></label>':''}<div class="fleet-tabs" role="group" aria-label="Selecionar modelo">${FLEET.map((o,i)=>`<button data-ship="${o.id}" aria-pressed="${o.id===ship.id}" class="${o.id===ship.id?'selected':''}">${bayIcon(o)}<span>${o.name}</span></button>`).join('')}</div><div class="ship-heading"><div><small>${ship.code} · NÍVEL BASE 1</small><h3>${ship.name}</h3></div><span>${data.selectedShip===ship.id?'EM USO':'DISPONÍVEL'}</span></div><p class="ship-copy">${ship.copy}</p><p class="ship-handling"><span>PILOTAGEM</span> ${hullHandling(ship.id).style}</p><div class="ship-stats">${['ATAQUE','MOBILIDADE','ESCUDO'].map((label,i)=>`<div><span>${label}</span><i><b style="width:${ship.stats[i]}%;background:${ship.color}"></b></i></div>`).join('')}</div><button id="use-ship" class="outline" ${data.selectedShip===ship.id?'disabled':''}>${data.selectedShip===ship.id?'NAVE SELECIONADA':'USAR '+ship.name.toUpperCase()}</button></section><details class="hangar-engineering"><summary class="hangar-section-title"><span aria-hidden="true">⚒</span> Oficina <small>EQUIPAMENTOS E VISUAIS</small></summary>${configurations}${arsenal}${showcase}<div class="engineering-label">MELHORIAS PERMANENTES / ${ship.name.toUpperCase()}</div>${Object.entries(upgrades).map(([key,o])=>{
    const level=installed[key],max=level>=3,cost=o.cost[level],gap=max?0:Math.max(0,cost-data.cores);
    return `<div class="upgrade"><div class="upgrade-info"><h3>${o.name}</h3><p>${o.description}</p><div class="pips">${[0,1,2].map(i=>`<i class="${i<level?'on':''}"></i>`).join('')}</div>${max?'':`<small class="upgrade-gap">${gap?`Faltam ${gap} cristais`:'Pronta para instalar'}</small>`}</div><button class="buy" data-buy="${key}" ${max||gap>0?'disabled':''}>${max?'MÁXIMO':`${cost} ◇ ↗`}</button></div>`;
  }).join('')}<p class="credits">Cada nave conserva suas próprias melhorias neste aparelho. As quatro começam no nível base 1. Evoluções durante o voo são conquistadas a cada missão.</p></details><div class="hangar-launchbar"><button id="hangar-go" class="primary"><span>VOAR COM ${shipSpec(data.selectedShip).name.toUpperCase()}</span><span>↗</span></button></div>`);
  if(ship.kind==='player'){
   const selector=$('hull-shape');selector.value=renderer.hullShape;
   selector.onchange=()=>{hangarBackdropDirty=true;renderer.hullShape=selector.value;try{profileStorage.setItem('defcon1-hull-'+memory.current.id,selector.value);}catch{}};
  }
  renderer.hangar($('hangar-preview'),ship,0,$('hangar-deck'));$('ship-prev').onclick=()=>{menuTone('uiBrowse');hangar('',FLEET[(index+3)%4].id);};$('ship-next').onclick=()=>{menuTone('uiBrowse');hangar('',FLEET[(index+1)%4].id);};for(const b of $('modal-content').querySelectorAll('[data-ship]'))b.onclick=()=>{if(b.dataset.ship!==ship.id)menuTone('uiBrowse');hangar('',b.dataset.ship);};
  for(const b of $('modal-content').querySelectorAll('[data-premium]'))if(b.dataset.premium)b.onclick=()=>{premiumTrial=b.dataset.premium;renderer.premiumVisual=premiumPreview(premiumTrial);renderer.hangar($('hangar-preview'),ship,0,$('hangar-deck'));for(const other of $('modal-content').querySelectorAll('[data-premium]')){const on=other.dataset.premium===premiumTrial;other.setAttribute('aria-pressed',String(on));other.textContent=on?'Em teste':'Experimentar';}};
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
function settings(){showModal('settings','AJUSTES DE VOO',`<h2 id="modal-title">Seu cockpit.</h2>${reformPreview?'<label class="setting-row" for="v9-control-mode"><span>Pilotagem no toque</span><select id="v9-control-mode"><option value="sides">Toque nos lados</option><option value="joystick">Joystick</option></select></label><p id="v9-control-confirm" role="status"></p>':''}${visualCards(mode,data.visual)}${cockpitMix()}<div class="setting-row"><span>Piloto: ${escapeText(memory.current.name)}</span><button id="pilot-history" class="toggle">HISTÓRICO</button></div><label class="profile-label" for="new-pilot-name">NOVO PILOTO NESTE APARELHO</label><div class="profile-create"><input id="new-pilot-name" maxlength="24" placeholder="Nome do piloto"><button id="create-pilot" class="toggle" ${memory.profiles.length>=8?'disabled':''}>CRIAR</button></div><div class="setting-row"><span>Forma de pilotar</span><button id="toggle-control" class="toggle">${data.controls==='joystick'?'JOYSTICK':'LADOS DA TELA'}</button></div><p class="control-description body-copy">${mobileBriefing(data.controls,0).description}</p><div class="setting-row"><span>Som e trilha sintetizada</span><button id="toggle-sound" class="toggle">${data.sound?'LIGADO':'DESLIGADO'}</button></div><div class="setting-row"><span>Partículas e efeitos</span><button id="toggle-effects" class="toggle">${data.effects?'COMPLETOS':'LEVE'}</button></div><div class="setting-row"><span>Explicações iniciais</span><button id="reset-lessons" class="toggle">REVER</button></div><div class="setting-row"><label for="flight-kit">Módulo solo</label><select class="toggle" id="flight-kit">${Object.entries(FLIGHT_MODULES).map(([key,item])=>`<option value="${key}" ${key===data.flightModule?'selected':''}>${item.name}</option>`).join('')}</select></div><p class="body-copy">${moduleSpec(data.flightModule).detail} Vale na próxima missão nova.</p><div class="setting-row"><span>Anomalias no mapa</span><button id="solo-anomaly" class="toggle" aria-pressed="${data.mapAnomalies}">${data.mapAnomalies?'LIGADO':'DESLIGADO'}</button></div><p class="body-copy">Nos quatro modos: encontre distorções, lentes e buracos negros ao explorar. Use o impulso para escapar do núcleo. Vale na próxima partida.</p><div class="setting-row"><span>Diagnóstico de quadros (local)</span><button id="toggle-frame-probe" class="toggle" aria-pressed="${frameProbe.enabled}">${frameProbe.enabled?'LIGADO':'DESLIGADO'}</button></div><div class="setting-row"><span>Tela cheia</span><button id="fullscreen" class="toggle">ABRIR ↗</button></div><p class="body-copy">Cada modo e dificuldade tem seu próprio recorde. O progresso é salvo localmente e, quando disponível, no backup privado da VPS.</p>${cloudSave&&!game?`<div class="setting-row"><span>Backup do piloto</span><button id="cloud-sync" class="toggle">SINCRONIZAR</button></div><div class="setting-row"><button id="cloud-code" class="toggle">CÓDIGO DE RECUPERAÇÃO</button><button id="cloud-restore" class="toggle">RECUPERAR</button></div><p id="cloud-status" class="body-copy">${escapeText(cloudSave.status)}</p>`:''}<p class="credits">${storageOK?'Armazenamento local ativo.':'O navegador bloqueou o armazenamento: o progresso atual dura apenas esta sessão.'}<br>DEFCON-1 / Edição 2016 · Daniel Xavier<br>Voo contínuo / Canhões frontais</p>`);$('create-pilot').onclick=()=>{const name=$('new-pilot-name').value.trim();if(!name)return;save();if(memory.create(name)){Object.assign(data,memory.inventory());rewardState=null;normalizeFleet(data);save();updateMenu();settings();}};bindV9Controls();bindVisualCards();bindCockpitMix();bindCloudSave();$('toggle-frame-probe').onclick=toggleFrameProbe;$('pilot-history').onclick=pilotHistory;$('toggle-control').onclick=()=>{data.controls=data.controls==='joystick'?'sides':'joystick';save();settings();};$('toggle-sound').onclick=()=>{data.sound=!data.sound;audio.init();save();updateMenu();settings();};$('toggle-effects').onclick=()=>{data.effects=!data.effects;renderer.effects=data.effects;save();settings();};$('reset-lessons').onclick=()=>{data.seenLessons=[];try{profileStorage.setItem('defcon1-mobile-brief-'+memory.current.id,'0');}catch{}data.tutorial=false;save();$('reset-lessons').textContent='REATIVADAS';};$('flight-kit').onchange=e=>{if(Object.hasOwn(FLIGHT_MODULES,e.target.value)){data.flightModule=e.target.value;save();settings();}};$('solo-anomaly').onclick=()=>{data.mapAnomalies=!data.mapAnomalies;save();settings();};$('fullscreen').onclick=()=>{if(document.fullscreenElement){document.exitFullscreen?.().catch(()=>{});}else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{banner('Tela cheia indisponível neste navegador');});else $('fullscreen').textContent='INDISPONÍVEL';};}
function pilotHistory(){const p=memory.current;showModal('history','REGISTRO LOCAL',`<h2 id="modal-title">${escapeText(p.name)}</h2><p class="body-copy">${p.rewards.missions} partidas · ${p.rewards.coresEarned} cristais de plasma conquistados</p><div class="pilot-history">${p.history.slice(-8).reverse().map(h=>`<div><strong>${clock(h.time)} · ${h.kills} abates</strong><span>${h.result==='victory'?'VITÓRIA':h.result==='dead'?'NAVE ABATIDA':'MISSÃO ENCERRADA'} · ${pad(h.score)} pontos</span></div>`).join('')||'<p class="body-copy">Seu histórico começa após a primeira missão.</p>'}</div><button id="history-back" class="outline">VOLTAR AOS AJUSTES</button>`);$('history-back').onclick=settings;}
let wingMapTick=-Infinity,wingMapGame=null;
function updateWingConsole(g){
 const panel=$('wing-console'),mini=$('orbital-minimap'),range=$('wing-balance'),recall=$('wing-recall'),count=$('wing-count'),map=$('wing-map'),dock=g.orbitalDock;
 if(!panel||!mini||!range||!recall||!count||!map)return;
 if(g.reform){
  hudProperty(mini,'hidden',!['campaign','endless','duel'].includes(g.mode));
  syncOrbitButton();
  if(wingMapGame!==g||g.time-wingMapTick>=.10){
   wingMapGame=g;wingMapTick=g.time;
   const ctx=map.getContext?.('2d');if(ctx)drawArenaRadar(ctx,map.width,map.height,g);
  }
 }

 if(!g.reform)hudProperty(mini,'hidden',!dock);hudProperty(panel,'hidden',g.mode!=='campaign'||!dock);
 if(!mini.hidden)syncOrbitButton();
 if(!dock)return;
 const state=wingAllocation(dock.wings.filter(w=>!w.dead).length,dock.wingAttack,dock.wingRecall);
 const status=dock.hp<=0?'BAIA INATIVA':dock.wingRecall?'REAGRUPANDO':`${state.guard} D · ${state.strike} A`;
 hudText(count,status);
 if(String(range.value)!==String(dock.wingAttack))range.value=String(dock.wingAttack);
 const split=range.value+'%';
 if(range.style.getPropertyValue?.('--split')!==split)range.style.setProperty?.('--split',split);
 const readout=$('wing-split-readout'),splitText=`${100-dock.wingAttack} / ${dock.wingAttack}`;
 hudText(readout,splitText);
 hudProperty($('wing-guard'),'disabled',dock.hp<=0||dock.wingAttack<=0);
 hudProperty($('wing-strike'),'disabled',dock.hp<=0||dock.wingAttack>=100);
 const valueLabel=`${100-dock.wingAttack}% defesa, ${dock.wingAttack}% ataque`;
 if(range.getAttribute?.('aria-valuetext')!==valueLabel)range.setAttribute('aria-valuetext',valueLabel);
 const disabled=dock.hp<=0;hudProperty(range,'disabled',disabled);hudProperty(recall,'disabled',disabled);
 const pressed=String(dock.wingRecall);if(recall.getAttribute?.('aria-pressed')!==pressed)recall.setAttribute('aria-pressed',pressed);
 if(g.reform)return;
 if(wingMapGame===g&&g.time-wingMapTick<.10)return;
 wingMapTick=g.time;wingMapGame=g;
 const c=map.getContext?.('2d');if(!c)return;
 const w=map.width,h=map.height,host=g.hostileCarrier,pilot=g.player,tracked=trackAnomaly(g.playerAnomalies,pilot),signal=$('radar-anomaly');
 if(signal){
  hudProperty(signal,'hidden',!tracked);
  const brief=tracked?ANOMALY_SIGNAL[tracked.field.kind]:null;
  const text=tracked?brief.name+' · '+(tracked.inside?'NO CAMPO':Math.ceil(tracked.distance/50)*50+' u'):'';
  hudText(signal,text);
  if(brief)hudStyle(signal,'color',brief.color);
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
 const courier=activeObjectiveCourier(g.interceptMission);
 const atlasName=g.mode==='flight'?surveyRoute(pilot.x,pilot.y,surveyed,g.time).next?.name:null;
 const atlasTarget=atlasName?surveyOrbitSites(g.time).find(s=>s.name===atlasName):null;
 const objective=atlasTarget||contactThreat(g)||siegeGate(g) || ruptureTarget(g) || (courier&&!courier.dead&&courier.hp>0?courier:null)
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
// The HUD shows the current action; radio only announces information not already shown here.
let objectiveGame=null, objectiveAction='', objectiveHighlightUntil=0;
function presentObjective(status){
 const action=$('objective'), detail=$('objective-detail'), panel=$('flight-mission');
 const focus=contactFocus(game),contact=!!focus;
 const primary=focus?.title??status,secondary=focus?.detail??'',key=focus?.key??'';
 if(objectiveGame!==game){objectiveGame=game;objectiveAction='';objectiveHighlightUntil=0;}
 if(key!==objectiveAction){if(key&&objectiveAction)objectiveHighlightUntil=performance.now()+900;else objectiveHighlightUntil=0;objectiveAction=key;}
 hudText(action,primary);
 hudText(detail,secondary);
 hudProperty(detail,'hidden',!contact||!secondary);
 hudClass(panel,'contact-objective',contact);
 hudClass(panel,'objective-changed',contact&&performance.now()<objectiveHighlightUntil);
}
function updateKeyboardReadout(g){
 const desktop=!touchLayout(),p=g.player,count=powerCount(g);
 hudProperty($('desktop-flight-cue'),'hidden',!desktop||!g.flightAwaiting||g.state!=='playing');
 if(g.flightAwaiting)hudText($('desktop-flight-label'),g.flightAwaiting==='launch'?'INICIAR VOO':'RETOMAR VOO');
 if(!desktop)return;
 const cd=v=>v>0?v.toFixed(1)+'s':'Pronto';
 hudText($('key-pulse'),cd(p.pulseCd));hudText($('key-dash'),cd(p.dashCd));
 hudProperty($('key-cable'),'hidden',g.arsenal!=='cable');
 if(g.arsenal==='cable')hudText($('key-cable-status'),g.cable.active?.phase==='hold'?'Lançar':g.cable.ready>g.time?'Recarga':'Engatar');
 hudProperty($('key-power'),'hidden',!count);hudProperty($('key-power-cycle'),'hidden',count<2);
 if(count)hudText($('key-power-status'),powers[g.powerSlot%count][1]+' · '+cd(Math.max(0,g.powerReady-g.time)));
}
function updateBattleReadout(g){
 const b=battleReadout(g),panel=$('battle-readout');
 if(!panel)return;
 hudProperty(panel,'hidden',!b);
 hudProperty($('mobile-wave-indicator'),'hidden',!b||!touchLayout()||!!g.escalation);
 if(!b)return;
 hudText($('mobile-wave-phase'),b.phase);
 hudText($('mobile-wave-value'),b.wave);
 hudText($('battle-phase'),b.phase);hudText($('battle-wave'),b.wave);
 hudText($('battle-hostiles'),b.hostiles);hudText($('battle-allies'),b.guard+' / '+b.strike);
 hudText($('battle-kills'),b.kills);
 hudProperty($('battle-capital'),'hidden',b.capital===null);hudClass(panel,'capital-visible',b.capital!==null);
 if(b.capital!==null){
  hudText($('battle-capital-number'),b.capital+'%');
  hudStyle($('battle-capital-bar'),'width',b.capital+'%');
 }
 hudProperty($('battle-prize'),'hidden',!b.reward);
 if(b.reward){
  hudText($('battle-prize-name'),b.reward.name);
  hudText($('battle-prize-time'),b.reward.remaining+'s');
  hudStyle($('battle-prize-bar'),'width',b.reward.remaining/b.reward.seconds*100+'%');
 }
}
// Measure actual visible HUD rectangles on the existing throttled HUD cycle,
 // not per draw; canvas objective markers must never cover controls or instruments.
let objectiveHudAt=-Infinity;
function refreshObjectiveHud(){
 const active=game&&(activeEarthRaider(game)||activeObjectiveCourier(game.interceptMission)||game.hostileCarrier?.hp>0||game.boss?.hp>0);
 if(!active){renderer.objectiveHudRects=[];objectiveHudAt=-Infinity;return;}
 const now=performance.now();if(now-objectiveHudAt<150)return;objectiveHudAt=now;
 const ids=['flight-telemetry','flight-mission','evolution-hud','battle-readout','orbital-minimap','wing-console','mission-card','mobile-wave-indicator','pulse','dash','cable-kit','power','power-next','pause','field-manual','flight-engage','desktop-commands','shield-alert','tactical-toggle','boss-hud','reform-rank'];
 renderer.objectiveHudRects=ids.map(id=>$(id)?.getBoundingClientRect?.()).filter(r=>r&&r.width>0&&r.height>0)
  .map(r=>({left:r.left-4,right:r.right+4,top:r.top-4,bottom:r.bottom+4}));
}
let arenaRecordGame=null,arenaBest=0;
function updateHUD(){if(!game)return;
 document.documentElement.dataset.v9Arena=game.reform?'yes':'no';
 if(game.reform){
  const a=arenaTelemetry(game);hudDataset($('hud'),'v9Mode',game.mode);
  hudText($('arena-mode-name-v9'),a.mode);
  if(arenaRecordGame!==game){arenaRecordGame=game;arenaBest=game.mode==='endless'?recordSurvival(v9RecordStorage(),whichPilot(),game.difficulty):0;}
  hudProperty($('arena-survival-best-v9'),'hidden',game.mode!=='endless');
  if(game.mode==='endless')hudText($('arena-survival-best-v9'),'RECORDE '+clock(arenaBest));
  hudText($('arena-mode-value-v9'),game.mode==='endless'?clock(a.seconds):game.mode==='duel'?'1 × 1':'ONDA '+a.wave);
  hudProperty($('arena-earth-wrap-v9'),'hidden',a.earth===null);
  if(a.earth!==null){hudText($('arena-earth-v9'),a.earth+' / 3');hudStyle($('arena-earth-bar-v9'),'width',(a.earth/3*100)+'%');}
  hudText($('arena-reserve-v9'),a.reserve?'1':'0');
  hudText($('arena-boost-v9'),a.boost+'%');hudStyle($('arena-boost-bar-v9'),'width',a.boost+'%');
 }
updateKeyboardReadout(game);updateBattleReadout(game);const engage=$('flight-engage');hudProperty(engage,'hidden',!game.flightAwaiting||game.state!=='playing');if(game.flightAwaiting)hudText(engage,game.flightAwaiting==='launch'?'↑ INICIAR VOO':'↑ RETOMAR VOO');const kit=$('cable-kit');if(kit){hudProperty(kit,'hidden',game.arsenal!=='cable');hudProperty(kit,'disabled',game.cable.ready>game.time||game.cable.active?.phase==='launch');hudText(kit.querySelector('small'),game.cable.active?.phase==='hold'?'Lançar':game.cable.ready>game.time?'Recarga':'Engatar');}updateWingConsole(game);if(game.mode==="flight")updateSurvey();const count=powerCount(game);hudProperty($('power-box'),'hidden',!count);if(count){const power=powers[game.powerSlot%count];hudText($('power'),power[1]+(game.powerReady>game.time?' · '+Math.ceil(game.powerReady-game.time)+'s':touchLayout()?'':' · F'));hudText($('power-next'),touchLayout()?'Trocar':'Trocar · Q');hudProperty($('power'),'disabled',game.powerReady>game.time);hudProperty($('power-next'),'hidden',count<2);}const p=game.player;hudStyle($('hp-bar'),'width',`${p.hp/p.maxHp*100}%`);hudStyle($('hp-bar'),'background',p.hp/p.maxHp<.3?'linear-gradient(90deg,#ff557c,#ffd0d9)':'linear-gradient(90deg,#986dec,#e4d5ff)');hudStyle($('shield-bar'),'width',`${p.shield/p.maxShield*100}%`);hudText($('shield-num'),`${Math.ceil(p.shield)} / ${p.maxShield}`);hudClass($('shield-field'),'low',p.shield/p.maxShield<.28);hudText($('hp-num'),`${Math.ceil(p.hp)} / ${p.maxHp}`);hudText($('score'),pad(game.score));hudText($('combo'),game.multiplier>1?`×${game.multiplier} / ${game.combo} EM SEQUÊNCIA`:'');const level=game.mode==='endless'?5-Math.min(4,Math.floor(game.time/38)):5-game.stage;hudText($('defcon'),game.mode==='flight'?'VOO LIVRE':game.mode==='duel'?'DUELO':`DEFCON ${level}`);hudText($('sector-name'),game.mode==='flight'?'ESPAÇO ABERTO':game.mode==='duel'?'COMBATE OFFLINE':game.mode==='endless'?'ESPAÇO SEM FIM':game.sector.name);presentObjective(game.mode==='flight'?'':game.mode==='duel'?(game.duelRival?`Oponente: ${game.duelRival.pilot}`:'Oponente a caminho.'):game.campaignScreen?.ready===false?game.campaignScreen.title+' · '+(game.campaignScreen.guards.filter(e=>!e.dead&&e.hp>0).length||'a caminho'):game.contactMission?'':game.interceptMission?interceptStatus(game):game.siegeMission?siegeStatus(game):game.ruptureMission?ruptureStatus(game):game.coreMission?coreStatus(game):game.boss?'Torres travam a mira antes do laser. Desvie.':game.mode==='endless'?`${game.nearMisses} desvios por pouco`:`${game.stageKills} / ${game.sector.goal} alvos neutralizados`);hudText($('timer'),clock(game.time));hudText($('kills'),`${game.nearMisses} DESVIOS / ${game.cores} ◇ PLASMA`);hudText($('kill-total'),game.kills);hudText($('kill-record'),`RECORDE ${Math.max(game.kills,data.killRecords.total)}`);for(const tier of [1,2,3])hudText($('kill-tier-'+tier),`N${tier} · ${game.killsByTier[tier]}`);hudText($('speed'),p.dashTime>0?'IMPULSO ATIVO':game.braking?(p.vx*Math.cos(p.angle)+p.vy*Math.sin(p.angle)<0?'RECUO ATIVO':'RETROPROPULSORES ATIVOS'):Math.abs(p.trimLevel)>.50?'DERIVA':p.targetId?'ALVO À FRENTE':p.invul>0?'PROTEÇÃO ATIVA':'VOO CONTÍNUO');hudClass($('boss-hud'),'hidden',!game.boss);hudClass($('hud'),'boss-active',!!game.boss);if(game.boss){hudStyle($('boss-bar'),'width',`${game.boss.hp/game.boss.maxHp*100}%`);hudText($('boss-name'),game.boss.name);hudText($('boss-phase'),game.boss.phase);hudText($('boss-percent'),`${Math.ceil(game.boss.hp/game.boss.maxHp*100)}%`);}
  for(const [id,cd,max]of[['pulse',p.pulseCd,game.pulseMax],['dash',p.dashCd,game.dashMax]]){const button=$(id);hudProperty(button,'disabled',cd>0||game.state!=='playing');hudText(button.querySelector('small'),cd>0?`${cd.toFixed(1)}s`:'Pronto');hudStyle(button.querySelector('.cooldown'),'height',`${cd/max*100}%`);}
  hudDataset($('combat-strip'),'phase','field');
  hudText($('reserve-status'),!game.reserveEnabled?'SEM RESERVA':p.reserveUsed?'RESERVA CONSUMIDA':'RESERVA PRONTA');hudClass($('reserve-status'),'spent',!game.reserveEnabled||p.reserveUsed);
  hudClass($('shield-status'),'hidden',false);hudText($('shield-status'),p.shield<=0?'SEM ESCUDO · BUSQUE ⬡':p.shield/p.maxShield<.28?'ESCUDO BAIXO':'CAMPO DE ESCUDO ATIVO');
  hudClass($('overload-hud'),'hidden',p.overloadTime<=0);hudText($('overload-time'),`${p.overloadTime.toFixed(1)}s`);hudStyle($('overload-bar'),'width',`${p.overloadTime/6*100}%`);
  const next=game.progression.next;hudText($('evolution-name'),next?`NÍVEL ${game.progression.index+2} · ${next.name.toUpperCase()}`:'TODOS OS SISTEMAS EVOLUÍDOS');hudStyle($('evolution-bar'),'width',`${game.progression.fraction*100}%`);hudText($('evolution-xp'),next?`${game.progression.xp} / ${next.xp} XP · ${Math.max(0,Math.ceil(Math.max(next.flightTime,game.progression.nextEligible)-game.progression.flightTime))}s DE VOO RESTANTE`:`${game.progression.xp} XP · MÁXIMO`);hudText($('escort-status'),game.escorts.length?game.escorts.map(e=>`${ESCORT_NAMES[e.role].toUpperCase()} ${e.level}${e.role==='guardian'?` · ${e.charges}/${e.chargeMax}`:e.role==='assault'?e.hp>0?` · ${Math.ceil(e.hp)} INTEGRIDADE`:` · RECONSTRUÇÃO ${Math.ceil(e.rebuild)}s`:' · ACOPLADO'}`).join(' / '):'SISTEMAS / A CONQUISTAR');hudStyle($('capacitor-bar'),'width',`${game.capacitorCharge}%`);hudText($('capacitor-value'),`CARGA ${game.capacitorCharge}%`);
  if(game.time>game.controlBriefUntil){hudStyle($('hint'),'opacity','0');hudClass($('hud'),'control-brief-live',false);}
  const r=$('reform-rank');if(r){hudProperty(r,'hidden',!game.escalation);if(game.escalation){const e=game.escalation,h=HOSTILE_RANKS[e.rank];hudText(r,e.mother?'NAVE-MÃE / NÊMESIS':(e.rank+1)+'/6 '+h.name.toUpperCase()+' · '+e.kills+'/'+h.quota);}}
  refreshObjectiveHud();
}
function processEvents(){
  const events=game.drain(),fatal=events.some(e=>e.type==='dead');
  if(game.escalation&&events.length){
   if(fatal||events.some(e=>e.type==='victory'||e.type==='earthDefeat'))if(!v9AccessEnabled||game.v9AccessTier==='premium')clearReformCampaign(v9CampaignStorage());
   else if(events.some(e=>['reformAdvance','reformRank','boss','kill','earthImpact'].includes(e.type)))checkpoint();
  }
  if(fatal)audio.effect('implosion');
  for(const e of events){
    audio.combatCue(e.type);
    if(shouldPlayCombatEffect(e.type,fatal))audio.effect(e.type,e);
    if(e.type==='kill'||e.type==='hiveDown')renderer.shipDestruction.accept(e);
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
    else if(e.type==='earthDive')renderer.floating(e.x,e.y-18,'INTRUSO EM DESCIDA','#a9edf2');
    else if(e.type==='earthTransit')renderer.floating(e.x,e.y-18,'INTERCEPTE ANTES DA TERRA','#dbf9f2');
    else if(e.type==='earthImpact'){renderer.floating(e.x,e.y-18,'TERRA ATINGIDA','#ffba91');audio.effect('hurt');}
    else if(e.type==='earthDefeat')results(false);
    else if(e.type==='earthIntercept'){renderer.floating(e.x,e.y-18,'INTERCEPTADO','#c8ffff');audio.effect('shieldBlock');}
    else if(e.type==='reformAdvance')missionNotices.enqueue({id:'reform:'+e.rank,source:'COMANDO ORBITAL',title:e.mother?'Nave-mãe a caminho':'Eles perceberam nossa defesa',copy:e.mother?'Assinatura Nêmesis confirmada. Prepare-se.':e.next+' está a caminho.',tone:'alert'});
    else if(e.type==='reformDuel')banner('PRÓXIMO DUELO / '+e.name.toUpperCase(),2.4);
    else if(e.type==='reformRank')banner('NÍVEL '+(e.rank+1)+' / '+e.name.toUpperCase());
    else if(e.type==='ruptureEntry'){
      const a=Math.atan2(e.y-game.player.y,e.x-game.player.x),d=(Math.round(a/(Math.PI/4))+8)%8;
      const labels=['LESTE','SUDESTE','SUL','SUDOESTE','OESTE','NOROESTE','NORTE','NORDESTE'];
      const alert=$('rupture-alert');if(alert){alert.textContent='RUPTURA DETECTADA / '+labels[d];alert.hidden=false;}
      game.ruptureDisplayUntil=game.time+1.65;
    }
    else if(e.type==='enemyDiscovered'){queueLesson(e.enemyType);if(e.tier>1)queueLesson('superior');if(e.weapon)queueLesson(e.weapon+'Pattern',{priority:true});if(e.carrier)queueLesson('capacitor');}else if(e.type==='merit')notifyEvolution(e);else if(e.type==='escortLost')notifyEvolution({key:'assault',name:'Vórtex abatida',copy:'Reconstrução em 22 segundos. Confira o indicador.'});else if(e.type==='escortRestored')notifyEvolution({key:'assault',name:'Vórtex reconstruída',copy:'Sua escolta voltou ao combate.'});else if(e.type==='guardianReady'&&!e.charges)queueLesson('guardian');
    else if(e.type==='superReward'){audio.effect('sector');notifyEvolution({key:'superReward',name:e.name,copy:e.detail+' · '+e.seconds+'s'});}
    else if(e.type==='superRewardExpired')contactRadio('Bônus especial encerrado');
    else if(e.type==='hiveArmored')renderer.floating(e.x,e.y,'MATRIZ BLINDADA · ABRA A ROTA','#f3defe');
    else if(e.type==='commandWave')contactRadio('ONDA '+e.number+' · '+e.label+' / '+e.count+' HOSTIS');
    else if(e.type==='hiveAlarm')banner('ALARME HOSTIL / CAÇAS DO VESPEIRO A CAMINHO');
    else if(e.type==='hiveWing')renderer.floating(e.x,e.y,'VESPEIRO / '+e.count+' EM VOO','#ffbe9a');
    else if(e.type==='hiveDown'){
      banner('VESPEIRO NEUTRALIZADO / CAÇAS AINDA NO SETOR');
      const run=game,profile=run.rewardPilot??whichPilot();
      captureBlackBox(profile,e.reward).then(acquired=>{if(acquired&&profile===whichPilot()){audio.effect('pickup');if(game===run&&game.state==='playing')showMissionCard('RECOMPENSA CONFIRMADA','Caixa-Preta do Vespeiro','Interceptor e Bastião liberados. Equipe no hangar.','info');}});
    }
    else if(e.type==='contactLaunch')missionNotices.enqueue({...openingNotice,id:'contact:sortie:0'});
    else if(e.type==='courierBrief')missionNotices.enqueue({...courierNotice,id:'intercept:courier'});
    else if(e.type==='contactLost')results(false);
    else if(e.type==='interceptLaunch')showMissionCard('CENTRAL DE INTELIGÊNCIA','Mensageiro em voo','Siga o sinal âmbar. Intercepte antes que ele chegue à baia do Vespeiro.','intel');
    else if(e.type==='interceptClear')contactRadio('Transmissão interrompida');
    else if(e.type==='interceptEscaped')results(false);
    else if(e.type==='siegeStart'&&!game.extendedCampaign)showMissionCard('COMANDO ORBITAL','Atravesse o bloqueio','Limpe cada patrulha e atravesse os sinais verdes na ordem do radar.','intel');
    else if(e.type==='siegeCrossed')contactRadio('Sinal '+e.crossed+'/'+e.total+' · Próximo bloqueio no radar');
    else if(e.type==='campaignScreen'&&!game.extendedCampaign)contactRadio(e.title);
    else if(e.type==='siegeClear')contactRadio('Rota aberta · A Terra está atrás de nós');
    else if(e.type==='dockOffline')banner('CARGUEIRO AVARIADO / LANÇAMENTOS INTERROMPIDOS');
    else if(e.type==='dockLaunch'&&!game.contactMission&&game.mode!=='flight')banner('BASE ORBITAL / ALA ALIADA EM FORMAÇÃO');
    else if(e.type==='rendezvousOpen')banner('CORREDOR DE CHEGADA / AFASTE OS HOSTIS');
    else if(e.type==='rendezvousClear')banner('CORREDOR LIVRE / CRUZE O SINAL VERDE');
    else if(e.type==='rendezvousArrival')banner('TRANSPORTADOR DE ASSALTO / CHEGANDO');
    else if(e.type==='rendezvousDone')banner('VÓRTEX EM FORMAÇÃO');
    else if(e.type==='reinforcementCall')renderer.floating(e.x,e.y,'PEDINDO REFORÇOS','#ffb18e');
    else if(e.type==='enemyReinforcements')banner('REFORÇOS HOSTIS / '+e.count);
    else if(e.type==='guardianBlock')renderer.floating(game.player.x,game.player.y-40,'ÉGIDE / ACERTO BLOQUEADO','#81ffd8');
    else if(e.type==='kill'){renderer.floating(e.x,e.y,e.distanceBonus?`+${e.points} · TIRO LONGO`:`+${e.points}`,e.chain||e.distanceBonus?'#ffd087':'#1F98FF');if(game.kills>=20)achievement('Primeira reação');}
    else if(e.type==='pickup'){queueLesson(({guard:'shield',repair:'repair',energy:'energy',core:'core',capacitor:'capacitor'})[e.pickupType]);
      const p=game.player,kind=e.pickupType;if(kind==='guard'&&p.shield/p.maxShield>.4){$('shield-alert').classList.remove('show');shieldAlertUntil=0;}const label=kind==='repair'?`+${e.value} REPARO`:kind==='energy'?'ENERGIA':kind==='guard'?`ESCUDO +${Math.round(e.value)}`:kind==='capacitor'?`CARGA +${e.value}%`:kind==='coolant'?'RECARGA TÁTICA':kind==='tech'?('+'+e.value+' XP · TECNOLOGIA'):kind==='ore'?('+'+e.value+' MINÉRIO'):('+'+e.value+' PLASMA');
      renderer.floating(p.x,p.y-30,label,kind==='repair'?'#83e8a4':kind==='capacitor'||kind==='ore'?'#ffd087':kind==='core'?'#d5aaff':'#95e7f4');
    }else if(e.type==='reserve'){queueLesson('reserve');
      if(game.mode==='campaign'&&data.checkpoint){data.checkpoint.reserveUsed=true;data.checkpoint.dock=game.dockCheckpoint();save();}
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

    else if(e.type==='sectorReward')sectorReward(e);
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
function frame(now){const elapsed=Math.max(0,now-last),dt=Math.min(.12,elapsed/1000),probing=frameProbe.enabled&&!document.hidden,simStart=probing?performance.now():0;last=now;if(deathPresentation){if(deathPresentation.game!==game)deathPresentation=null;else{deathPresentation.age+=dt;game.implosionAge=deathPresentation.age;if(deathPresentation.age>=deathPresentation.end){deathPresentation=null;results(false);}}}if(game&&game.state==='playing'){input();accumulator=Math.min(accumulator+dt,.15);while(accumulator>=1/60&&game.state==='playing'){game.update(1/60);if(demoEnded(game.v9AccessTier,game.time)){toMenu();showModal('v9-preview-ended','ACESSO DE TESTE','<h2 id="modal-title">Prévia concluída</h2><p class="body-copy">O trecho gratuito terminou. Use o Hangar para simular o acesso completo, sem cobrança.</p><button class="primary" id="v9-go-hangar" type="button">ABRIR HANGAR</button>');$('v9-go-hangar').onclick=()=>hangar();requestAnimationFrame(frame);return;}renderer.capturePlayerWake(game);accumulator-=1/60;}processEvents();audio.music(game);}else{accumulator=0;audio.music(game,document.hidden?'':modalKind==='hangar'?'hangar':'menu');}const simCost=probing?performance.now()-simStart:0;if(shieldAlertUntil&&now>shieldAlertUntil){$('shield-alert').classList.remove('show');shieldAlertUntil=0;}if(game&&game.cores>paidCores&&now-walletSaveAt>=1500){credit();walletSaveAt=now;}updateMissionNotice(dt);renderer.observeFrame?.(elapsed,game?.state==='playing'&&!document.hidden);const drawStart=probing?performance.now():0;if((modalKind!=='hangar'||hangarBackdropDirty)&&retainedFrame.shouldDraw(game,renderer)){
 renderer.draw(game,modalKind==='hangar'||game?.state==='paused'?0:dt);
 retainedFrame.painted(game,renderer);hangarBackdropDirty=false;
}{const r=$('rupture-alert');if(r&&(!game||game.state!=='playing'||game.time>=(game.ruptureDisplayUntil||0)))r.hidden=true;}if(guideDemo)guideDemo.draw(dt);if(modalKind==='hangar'&&hangarPreview)renderer.hangar($('hangar-preview'),hangarPreview,dt,$('hangar-deck'));if(probing&&framePanel&&game?.state!=='paused'){const scene=modalKind==='hangar'?'Hangar':game?.state==='playing'?({flight:'Voo Livre',campaign:'Campanha',duel:'Duelo',endless:'Infinito'})[game.mode]:'Menu';frameProbe.observe(scene,elapsed,simCost,performance.now()-drawStart);const stats=frameProbe.text(now,{w:innerWidth,h:innerHeight,sky:renderer.skyBackend||'2D'});if(stats)framePanel.textContent=stats;}if(evolutionUntil&&game&&game.time>=evolutionUntil){$('evolution-toast').classList.add('hidden');evolutionUntil=0;activeEvolution=null;}showEvolution();if(game&&now-hudTime>75){updateHUD();hudTime=now;}if(bannerUntil&&now>bannerUntil){$('banner').classList.remove('show');bannerUntil=0;}requestAnimationFrame(frame);}
function resize(){
 const layoutBefore=document.documentElement?.dataset?.layout;
 syncLayout();
 const changed=renderer.resize(innerWidth,innerHeight,devicePixelRatio||1),layoutChanged=layoutBefore!==document.documentElement?.dataset?.layout;
 if(changed||layoutChanged){
  objectiveHudAt=-Infinity;refreshObjectiveHud();
  hangarBackdropDirty=true;retainedFrame.reset();
  if(game)game.resize(innerWidth,innerHeight);clearInput();
 }
 spotlight.layout();
}
function toggleOrbitalView(){if(!game)return;game.orbitPinned=!game.orbitPinned;syncOrbitButton();}
function setTactical(open){
 const h=$('hud'),b=$('tactical-toggle');h.classList.toggle('tactical-open',open);
 b.setAttribute('aria-pressed',String(open));
 b.setAttribute('aria-label',open?'Fechar instrumentos':'Abrir instrumentos da missão');
}
$('tactical-toggle').onclick=()=>setTactical(!$('hud').classList.contains('tactical-open'));
function syncOrbitButton(){for(const id of ['orbital-view','minimap-expand']){const el=$(id);const pressed=String(!!game?.orbitPinned);if(el?.getAttribute?.('aria-pressed')!==pressed)el?.setAttribute?.('aria-pressed',pressed);}}
for(const id of ['orbital-view','minimap-expand'])$(id)?.addEventListener('click',toggleOrbitalView);
function cyclePower(){if(game?.state==='playing'&&powerCount(game)){game.powerSlot=(game.powerSlot+1)%powerCount(game);updateHUD();}}
$('power').onclick=()=>{if(game&&game.flightAwaiting!=='launch')activatePower(game);};$('power-next').onclick=cyclePower;
$('pilot-profile').onchange=e=>{save();if(memory.select(e.target.value)){Object.assign(data,memory.inventory());rewardState=null;normalizeFleet(data);if(reformPreview){restoreV9Equip();restoreV9Controls();}save();updateMenu();if(v9AccessEnabled)prepareV9Wallet().catch(()=>{});if(canStoreRewards())getRewardState().catch(()=>{});}};$('campaign-mode').onclick=()=>chooseMode('campaign');$('endless-mode').onclick=()=>chooseMode('endless');$('flight-mode').onclick=()=>chooseMode('flight');$('duel-mode').onclick=()=>chooseMode('duel');$('difficulty').onchange=e=>{data.difficulty=e.target.value;save();updateMenu();};$('survival-mode').onchange=e=>{data.reserveEnabled=e.target.value==='reserve';save();updateMenu();};$('start').onclick=launch;$('hangar').onclick=()=>{menuTone('hangarOpen');hangar();};$('help').onclick=()=>tutorial(false);$('settings').onclick=()=>{menuTone('uiBrowse');settings();};$('sound').onclick=()=>{data.sound=!data.sound;audio.init();save();updateMenu();if(data.sound)audio.effect('uiConfirm');};$('pause').onclick=pause;$('field-manual').onclick=()=>openManual();$('pulse').onclick=()=>{audio.init();game?.pulse();};$('dash').onclick=()=>{audio.init();game?.dash();};$('modal-close').onclick=()=>{if(!game)menuTone('uiBack');if(['manual','manual-detail'].includes(modalKind))closeManual();else if(modalKind==='pause'){resume();showNextLesson();}else if(modalKind==='result')toMenu();else hideModal();};
function engageFlight(){
 if(game?.startFlight()){audio.init();audio.effect('launchCue');updateHUD();}
}
$('flight-engage').onclick=engageFlight;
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
window.addEventListener('pagehide',()=>{if(game?.escalation)checkpoint();});
window.addEventListener('keydown',e=>{if(spotlight.key(e))return;const k=e.key.toLowerCase();if(modalKind){if(e.key==='Tab'){const elements=[...$('modal').querySelectorAll('button:not(:disabled):not(.hidden),select')].filter(el=>!el.closest('[hidden]')),first=elements[0],lastEl=elements[elements.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();lastEl?.focus();}else if(!e.shiftKey&&document.activeElement===lastEl){e.preventDefault();first?.focus();}}if(e.key==='Escape'){if(modalKind==='hangar-v9'&&v9Curtain){$('hv9-curtain-close').click();e.preventDefault();return;}if(['manual','manual-detail'].includes(modalKind))closeManual();else if(modalKind==='pause'){resume();showNextLesson();}else if(!['intermission','result','onboarding','lesson'].includes(modalKind))hideModal();}return;}if(!game)return;if(e.target?.id==='wing-balance'&&['arrowup','arrowdown','arrowleft','arrowright','home','end','pageup','pagedown',' '].includes(k))return;if(e.target?.id==='wing-recall'&&[' ','enter'].includes(k))return;if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys.add(k);if(e.repeat)return;if(k==='arrowup')engageFlight();if(k==='f'&&game.flightAwaiting!=='launch')activatePower(game);if(k==='q')cyclePower();if(k==='p'||k==='escape')pause();if(k===' ')game.dash();if(k==='e')game.pulse();if(k==='g'&&game.flightAwaiting!=='launch')game.cable.press(game);if(k==='o')toggleOrbitalView();if(k==='r')recallWing();if(k==='j')nudgeWing(-10);if(k==='k')nudgeWing(10);});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{clearInput();if(game?.state==='playing')pause();});document.addEventListener('visibilitychange',()=>{retainedFrame.reset();last=performance.now();if(document.hidden){clearInput();if(game?.state==='playing')pause();}});window.addEventListener('resize',resize);window.addEventListener('pagehide',()=>{credit();if(game&&!game.maestro.finished)game.maestro.memoria.update(game,game.maestro.observador.update(game),game.maestro.inventor.snapshot(),game.maestro.estrategista.snapshot());});
if(globalThis.location?.hostname!=='defcon.invalid'&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
updateMenu();if(v9AccessEnabled)prepareV9Wallet().catch(()=>{});resize();document.documentElement.dataset.v9Engine='ready';document.dispatchEvent(new Event('defcon:v9-engine-ready'));if(globalThis.location?.hash==='#combate'){if(document.documentElement.classList.contains('v9-preparing'))document.addEventListener('defcon:v9-opening-ready',launch,{once:true});else launch();}requestAnimationFrame(frame);
if(globalThis.location?.hostname!=='defcon.invalid')watchWebRevision({revision: document.querySelector?.('meta[name=defcon-revision]')?.content || '', canReload: () => game === null && !modalKind});

const cableControl=$('cable-kit');if(cableControl)cableControl.onclick=()=>{if(game&&game.flightAwaiting!=='launch')game.cable.press(game);};

if(canStoreRewards())getRewardState().catch(()=>{});

// Persistence must never block rendering, navigation, or local gameplay.
function bindCloudSave(){
 if(!cloudSave||game)return;
 const sync=$('cloud-sync'),code=$('cloud-code'),restore=$('cloud-restore');
 if(sync)sync.onclick=()=>{void cloudSave.sync();};
 if(code)code.onclick=()=>{try{window.prompt('Guarde este código em segurança. Ele dá acesso ao seu backup.',cloudSave.token());}catch{}};
 if(restore)restore.onclick=async()=>{
  const token=window.prompt('Código privado do backup:',cloudSave.token());if(!token)return;
  if(!window.confirm('Recuperar o backup da VPS? A cópia local anterior será preservada.'))return;
  restore.disabled=true;const menu=$('menu'),modal=$('modal');if(menu)menu.inert=true;if(modal)modal.inert=true;
  try{await cloudSave.restore(token.trim());location.reload();}catch(e){const status=$('cloud-status');if(status)status.textContent=e.message;restore.disabled=false;if(menu)menu.inert=false;if(modal)modal.inert=false;}
 };
}
if(globalThis.location?.hostname==='defcon-1.hzsys.tech'&&canStoreRewards())try{
 cloudSave=createCloudSave({storage:globalThis.localStorage,
  async readReward(id){const db=await ledger();return new Promise((resolve,reject)=>{const req=db.transaction('profiles','readonly').objectStore('profiles').get(id);req.onsuccess=()=>resolve(req.result??null);req.onerror=()=>reject(req.error);});},
  async writeRewards(rewards){return replaceRewards(await ledger(),rewards);},
  notify(message){const el=$('cloud-status');if(el)el.textContent=message;}
 });
 setTimeout(()=>void cloudSave.sync(),1500);
 setInterval(()=>void cloudSave.sync(),20000);
 window.addEventListener('online',()=>void cloudSave.sync());
}catch{/* blocked local storage must never stop the game */}

window.addEventListener("storage",()=>{if(!profileStorage.current()){clearInput();if(game?.state==="playing")pause();banner("Backup recuperado em outra aba. Reabra o jogo para continuar.");}});
