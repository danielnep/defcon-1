import {createEarthPassage,earthPassageGate,selectPassageRaid,advancePassageRaider,enterEarthPassage,advanceEarthTransit,recordEarthInterception} from './earth-passage.mjs';
import {HOSTILE_RANKS,rankForKills,createEscalation,countRankKill,advanceRank} from './reform-escalation.mjs';
import {RUPTURE_ALERT_GAP} from './rupture-entry.mjs';
import {beforeMissionEvent} from './mission-notices.mjs';
import {CableLauncher} from './hangar-arsenal.mjs';
import {createSiege,stepSiege,decodeSiegeRoute} from './siege-mission.mjs';
import {createIntercept,updateIntercept,moveCourier,moveCourierRelay,settleIntercept,stepInterceptCommand} from './intercept-mission.mjs';
import {createContactMission,updateContactSorties,settleContactMission} from './contact-mission.mjs';
import {AnomalyMap,mapBendShot} from './anomaly-map.mjs';
import {updateHostileCarrier,hitHostileCarrier,hiveFleet,snapshotHostileCarrier,restoreHostileCarrier} from './hostile-carrier.mjs';
import {createOrbitalDock,damageDock,updateDock,initializeDockRepair,snapshotDock,restoreDock,damageWing} from './orbital-defense.mjs';
import {dockLaunchPoint} from './capital-mesh.mjs';
import {RockLaser} from './rock-laser.mjs';
import {playerRockContacts,damageRock,isBrokenRock} from './asteroid-impact.mjs';
import {updateAsteroidShowers} from './asteroid-showers.mjs';
import {noteImpact,projectileContact,surfaceContact} from './impact-visual.mjs';
import {createPlayerAnomalies,beforePlayerGravity,afterPlayerGravity} from './gravity-player.mjs';
import {endlessWave} from './endless-composer.mjs';
import {Encounters} from './encounters.mjs';
import {FlightRecap} from './solo-recap.mjs';
import {moduleSpec,bendProjectile} from './solo-variant.mjs';
import {flightThrust,contact} from './navigation.mjs';
import {CombatDirector,RewardController} from './director.mjs';
import {Progression} from './progression.mjs';
import {restoreSuperReward,updateSuperReward} from './super-reward.mjs';
import {shipSpec,shotPattern,hullHandling,V9_PREMIUM_SHIP} from './fleet.mjs';
import {absorbShield,restoreShield,updateShield} from './shield.mjs';
import {createRupture,stepRupture} from './rupture-mission.mjs';
import {createCoreMission,beginEscape,transmit,finishTransmission} from './core-mission.mjs';
import {createBoss,updateBoss,updateBeams} from './boss.mjs';
import {Escort} from './escorts.mjs';
import {Maestro} from './agents/maestro/index.mjs';
import {refreshAsteroids,separate} from './navigation.mjs';
import {evolveEnemy,moveEnemy,attackEnemy,primeGrenade,detonateGrenade} from './weaponry.mjs';
export const TAU=Math.PI*2;
export const PILOT_SHOT_SPEED=Object.freeze({standard:835,rail:1150,overload:965});
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const SECTORS=[
  {name:'CONTATO',subtitle:'O Vespeiro avariou o cargueiro da Terra. Mantenha suas baias operando até repelir o ataque.',goal:20,spawn:1.45,types:['scout'],reward:12},
  {name:'INTERCEPTAÇÃO',subtitle:'Central de Inteligência: captamos os preparativos de partida do Mensageiro. Intercepte antes que ele alcance o Vespeiro.',goal:30,spawn:1.18,types:['scout','hunter'],reward:18},
  {name:'CERCO',subtitle:'A Terra está atrás de você. Atravesse o bloqueio pelos sinais da rota.',goal:42,spawn:.98,types:['scout','hunter','gunner'],reward:24},
  {name:'RUPTURA',subtitle:'Abata o Vespeiro e abra acesso ao Núcleo. A baia fica vulnerável quando os caças decolam.',goal:56,spawn:.86,types:['hunter','gunner','tank'],reward:30},
  {name:'O NÚCLEO',subtitle:'Neutralize o comando dos invasores para encerrar o ataque.',goal:1,spawn:2.5,types:['hunter','gunner'],reward:60}
];
export const DIFFICULTIES={cadet:{speed:.83,damage:.68,spawn:1.2,score:.75,boss:.75},pilot:{speed:1,damage:1,spawn:1,score:1,boss:1},ace:{speed:1.18,damage:1.32,spawn:.85,score:1.5,boss:1.15}};
const DUEL_PILOTS=['Lira-7','Vega','Noma','Rook-12','Mira','Orion'];
const FOES={scout:{r:17,hp:45,speed:84,value:100,damage:15},hunter:{r:19,hp:70,speed:115,value:180,damage:20},gunner:{r:20,hp:95,speed:62,value:240,damage:18},tank:{r:23,hp:175,speed:49,value:400,damage:26}};
function segmentDistance(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1):0;return Math.hypot(px-ax-t*dx,py-ay-t*dy);}
export function longShotBonus(points,distance){
  if(!Number.isFinite(distance))return 0;
  return Math.round(points*.15*clamp((distance-140)/310,0,1));
}
function shotHitDistance(shot,target,stepLength){
  if(shot.escort||!Number.isFinite(shot.travel))return 0;
  if(!stepLength)return shot.travel;
  const ux=(shot.x-shot.px)/stepLength,uy=(shot.y-shot.py)/stepLength;
  const dx=target.x-shot.px,dy=target.y-shot.py,along=dx*ux+dy*uy;
  const sideways=dx*uy-dy*ux, radius=target.r+shot.r;
  const contact=along-Math.sqrt(Math.max(0,radius*radius-sideways*sideways));
  return shot.travel+clamp(contact,0,stepLength);
}
export class Game{
  constructor({mode='campaign',difficulty='pilot',upgrades={},stage=0,random=Math.random,reserveUsed=false,reserveEnabled=false,progression=null,memory=null,runId=null,ship='vanguard',flightModule='standard',flightConfig='original',arsenal='none',anomaly=false,playerAnomalies=anomaly,hazardMap=false,worldSeed=null,orbitalIntro=false,campaignObjectives=false,extendedCampaign=false,coreEscape=false,manualFlight=false,superReward=null,reform=false,v9PremiumHull=false,v9Module=false}={}){
    this.reform=reform===true;this.reformKills=new Array(HOSTILE_RANKS.length).fill(0);this.duelRank=0;this.duelRankAt=null;this.escalation=this.reform&&mode==='campaign'?createEscalation():null;
    this.earthPassage=this.escalation?createEarthPassage():null;if(this.escalation){stage=0;campaignObjectives=false;extendedCampaign=false;orbitalIntro=false;}
    this.anomalyMap=hazardMap===true?new AnomalyMap(worldSeed??runId??('defcon:'+mode+':'+Math.floor(random()*2**32).toString(36))):null;
    this.playerAnomalies=this.anomalyMap?.near(0,0)??(playerAnomalies===true&&mode!=='flight'?createPlayerAnomalies():[]);
    this.reserveEnabled=reserveEnabled===true;this.runId=runId;this.rockShowerSeed=worldSeed??runId??('defcon:'+mode);this.flightRecap=new FlightRecap();this.ship=reform&&v9PremiumHull===true&&ship===V9_PREMIUM_SHIP.id?V9_PREMIUM_SHIP:shipSpec(ship);this.flightModule=flightModule;this.flightConfig=flightConfig;const baseFlight=moduleSpec(flightModule),handling=hullHandling(this.ship.id),tuning=flightConfig==='interceptor'?{pace:1.10,shield:.87}:flightConfig==='bastiao'?{pace:.90,shield:1.18}:{pace:1,shield:1};this.flight={...baseFlight,pace:baseFlight.pace*tuning.pace,grip:baseFlight.grip*handling.grip,turn:handling.turn};this.duelSpawned=false;this.duelRival=null;this.gravityField=anomaly===true?{x:55,y:-405,r:160,force:750}:null;this.killsByTier={1:0,2:0,3:0};this.beams=[];this.nextBossAt=this.escalation?Infinity:70;this.random=random;this.mode=mode;this.difficulty=difficulty in DIFFICULTIES?difficulty:'pilot';this.rules=DIFFICULTIES[this.difficulty];this.upgrades=Object.fromEntries(['hull','cannon','pulse','magnet'].map(k=>[k,clamp(Number(upgrades?.[k])||0,0,3)|0]));this.stage=clamp(stage|0,0,4);this.time=0;this.state='playing';this.events=[];this.score=0;this.finalMotherShipDestroyed=false;this.superReward=restoreSuperReward(superReward);this.kills=0;this.stageKills=0;this.cores=0;this.combo=0;this.comboTimer=0;this.multiplier=1;this.enemies=[];this.bullets=[];this.hostile=[];this.pickups=[];this.particles=[];this.rings=[];this.spawnTimer=.12;this.id=0;this.view={w:430,h:820};this.fireTimer=0;this.trailTimer=0;this.shake=0;this.flash=0;this.boss=null;this.perks={fire:0,damage:0,speed:0,pulse:0};
    this.stageTime=0;this.campaignObjectives=campaignObjectives;this.extendedCampaign=extendedCampaign&&campaignObjectives&&mode==='campaign';this.campaignScreen=this.createCampaignScreen(coreEscape);this.interceptMission=campaignObjectives&&mode==='campaign'&&this.stage===1?createIntercept():null;this.ruptureMission=createRupture(this);this.contactMission=orbitalIntro&&mode==='campaign'&&this.stage===0?createContactMission(this.extendedCampaign):null;this.orbitalDock=this.reform&&mode!=='campaign'?null:createOrbitalDock(this.mode,this.stage);if(this.contactMission)this.orbitalDock.hp=126;if(this.extendedCampaign&&this.stage<=1){this.orbitalDock.r=148;initializeDockRepair(this.orbitalDock);}this.asteroids=[];this.rockLaser=new RockLaser();this.arsenal=arsenal;this.cable=new CableLauncher();if(arsenal==='laser')this.rockLaser.acquired=true;this.asteroidTimer=0;this.capacitorCharge=0;this.bombs=[];this.nearMisses=0;this.encounters=new Encounters();this.powerSlot=0;this.unlockedPowers=0;this.nextPowerTime=Infinity;this.powerReady=0;this.powerEnd=0;this.director=new CombatDirector();this.rewards=new RewardController();this.chainQueue=[];this.chainLinks=[];this.overloadsUsed=0;this.maxChain=0;this.chainCount=0;
    const max=78+15*(this.upgrades.hull||0),maxShield=Math.round(this.ship.shield*tuning.shield)+20*(this.upgrades.hull||0)+(reform&&v9Module===true?30:0);
    this.player={x:0,y:0,vx:0,vy:-this.ship.speed,speed:this.ship.speed,r:12,hp:max,maxHp:max,shield:maxShield,maxShield,shieldQuiet:0,shieldWarning:0,angle:-Math.PI/2,turnRate:0,targetId:null,muzzle:0,trail:[],invul:2,dashTime:0,dashCd:0,pulseCd:0,dashX:0,dashY:-1,reserveUsed:!!reserveUsed,reserveFlash:0,overloadTime:0,shieldFlash:0};if((orbitalIntro||this.escalation)&&this.orbitalDock){Object.assign(this.player,dockLaunchPoint(this.orbitalDock));this.playerLaunch=true;}this.siegeMission=this.campaignObjectives&&mode==='campaign'&&this.stage===2?createSiege(this.player,this.extendedCampaign):null;this.manualFlight=manualFlight===true;this.flightAwaiting=this.manualFlight?'launch':null;this.flightImpact=0;this.flightImpactAt=-Infinity;if(this.flightAwaiting){this.player.vx=0;this.player.vy=0;this.player.speed=0;}this.progression=new Progression(progression);this.unlockedPowers=Math.min(7,progression?.powers??this.progression.index);this.nextPowerTime=this.unlockedPowers<this.progression.index?this.time+15:Infinity;this.escorts=[];this.syncEscorts();this.input={x:0,y:0};this.steering=0;this.braking=false;this.maestro=new Maestro(this,{memory});refreshAsteroids(this);this.coreMission=createCoreMission(this);this.emit('sector',{stage:this.stage});if(this.contactMission)this.emit('contactDistress');if(coreEscape&&this.coreMission){this.finalMotherShipDestroyed=true;beginEscape(this);}else if(this.stage===4&&mode==='campaign'&&!this.campaignScreen)this.spawnBoss();
  }
  emit(type,data={}){if(type==='evolution'&&this.unlockedPowers<7)this.nextPowerTime=Math.min(this.nextPowerTime,this.time+15);
    const duel=this.encounters?.active;
    if(duel&&type==='attackHit')duel.hits++;
    if(duel&&type==='shot')duel.shots+=data.count||1;
    const event={...data,type};this.events.push(event);this.maestro?.receive(event);}
  drain(){return this.events.splice(0);}
  resize(w,h){this.view={w,h};}
  get pulseMax(){return Math.max(6,13-(this.upgrades.pulse||0)*1.5-this.perks.pulse-(this.progression.levels.pulse-1)*.8);}
  get pulseRadius(){return 230+(this.progression.levels.pulse-1)*50;}
  get pulseDamage(){return 130+(this.progression.levels.pulse-1)*35+this.perks.damage*12+(this.superReward?.id==='forja'?60:0);}
  updateRendezvous(){
    const index=this.escorts.findIndex(e=>e.supportUntil && this.time>=e.supportUntil && !this.progression.levels.assault);
    if(index>=0)this.escorts.splice(index,1);
    if(this.mode!=='campaign'&&this.mode!=='endless')return;
    const p=this.player;
    if(this.assaultArrival){
      const arrival=this.assaultArrival,u=this.time-arrival.at;
      arrival.x=arrival.startX+Math.cos(arrival.angle)*u*190;
      arrival.y=arrival.startY+Math.sin(arrival.angle)*u*190;
      if(!arrival.launched&&u>=1.05){
        arrival.launched=true;
        let ally=this.escorts.find(e=>e.role==='assault');
        if(!ally){ally=new Escort('assault',1,p);Object.assign(ally,{x:arrival.x,y:arrival.y,angle:arrival.angle});this.escorts.push(ally);}
        ally.rebuild=0;ally.hp=ally.maxHp;ally.invul=2;
        if(!this.progression.levels.assault)ally.supportUntil=this.time+18;
        this.emit('rendezvousDone');
      }
      if(u>=2.1)this.assaultArrival=null;
      return;
    }
    const gate=this.rendezvous;
    if(!gate){
      if(this.time<(this.corridorReady??6)||this.boss||this.escorts.some(e=>e.role==='assault'&&e.supportUntil>this.time))return;
      const foe=this.enemies.find(e=>!e.dead&&e.hp>0&&e.warning<=0&&dist(e,p)>195&&dist(e,p)<525);
      if(!foe)return;
      const angle=Math.atan2(foe.y-p.y,foe.x-p.x),range=Math.min(dist(foe,p),345);
      this.rendezvous={x:p.x+Math.cos(angle)*range,y:p.y+Math.sin(angle)*range,angle,clearSince:null,ready:false,until:this.time+22};
      this.emit('rendezvousOpen');
      return;
    }
    if(this.time>=gate.until||dist(p,gate)>1050){this.rendezvous=null;this.corridorReady=this.time+9;return;}
    const ax=Math.cos(gate.angle),ay=Math.sin(gate.angle);
    const blocked=this.enemies.some(e=>!e.dead&&e.hp>0&&e.warning<=0&&segmentDistance(e.x,e.y,gate.x-ax*85,gate.y-ay*85,gate.x+ax*105,gate.y+ay*105)<110+e.r);
    if(blocked){gate.ready=false;gate.clearSince=null;return;}
    gate.clearSince??=this.time;
    if(this.time-gate.clearSince<.95)return;
    if(!gate.ready){gate.ready=true;this.emit('rendezvousClear');}
    if(dist(p,gate)>=48||Math.hypot(p.vx,p.vy)<80)return;
    this.rendezvous=null;this.corridorReady=this.time+36;
    const startX=gate.x-ax*198,startY=gate.y-ay*198;
    this.assaultArrival={at:this.time,angle:gate.angle,startX,startY,x:startX,y:startY,launched:false};
    this.emit('rendezvousArrival');
  }
  syncEscorts(){if(!this.escorts)return;for(const role of ['assault','interceptor','guardian']){const level=this.progression.levels[role],existing=this.escorts.find(e=>e.role===role);if(existing)existing.upgrade(level);else if(level>0)this.escorts.push(new Escort(role,level,this.player));}}
  get dashMax(){return Math.max(2.1,4.4-this.perks.speed*.25);}
  get sector(){return SECTORS[Math.min(this.stage,4)];}
  setInput(x,y){const n=Math.hypot(x,y);this.input={x:n>1?x/n:x,y:n>1?y/n:y};this.steering=0;}
  setBrake(on){this.braking=on===true;}
  startFlight(){
    if(this.state!=='playing'||!this.flightAwaiting)return false;
    this.flightAwaiting=null;this.flightImpact=0;this.flightImpactAt=-Infinity;return true;
  }
  noteFlightCollision(impulse){
    if(this.reform||!this.manualFlight||this.flightAwaiting||this.state!=='playing'||!Number.isFinite(impulse))return false;
    const cruise=this.ship.speed*this.flight.pace;
    if(impulse<cruise*.12)return false;
    if(this.time-this.flightImpactAt>.5)this.flightImpact=0;
    this.flightImpactAt=this.time;this.flightImpact+=impulse;
    if(this.flightImpact<cruise*.65)return false;
    this.flightAwaiting='impact';this.player.dashTime=0;this.player.retroLevel=0;this.player.rcsLevel=0;this.emit('flightInterrupted');return true;
  }
  setSteer(turn){this.steering=clamp(turn,-1,1);this.input={x:0,y:0};}
  forwardTarget(){
    const p=this.player,fx=Math.cos(p.angle),fy=Math.sin(p.angle);let target=null,best=720;
    for(const e of [...this.enemies,...(this.boss?[this.boss]:[]),...hiveFleet(this),...this.bombs.filter(b=>!b.primed).map(b=>({...b,r:b.bodyR||9,hp:1,warning:0,id:'grenade'}))]){
      if(e.dead||e.hp<=0||e.warning>0)continue;
      const dx=e.x-p.x,dy=e.y-p.y,along=dx*fx+dy*fy;
      const across=Math.abs(dx*fy-dy*fx);
      if(along>p.r&&along<best&&across<=e.r+9+along*.035){target=e;best=along;}
    }
    return target;
  }
  pause(){if(this.state==='playing'){this.state='paused';this.setInput(0,0);return true;}return false;}
  resume(){if(this.state==='paused'){this.state='playing';return true;}return false;}
  dash(){const p=this.player;if(this.state!=='playing'||this.flightAwaiting||p.dashCd>0)return false;p.dashX=Math.cos(p.angle);p.dashY=Math.sin(p.angle);p.dashTime=.22;p.dashCd=this.dashMax;p.invul=Math.max(p.invul,.45);this.emit('dash');return true;}
  pulse(){const p=this.player;if(this.state!=='playing'||this.flightAwaiting==='launch'||p.pulseCd>0)return false;if(transmit(this))return true;p.pulseCd=this.pulseMax;const radius=this.pulseRadius;this.rings.push({x:p.x,y:p.y,r:0,max:radius,life:.65,total:.65,color:'#95e7f4'});for(const e of this.enemies){if(e.dead||e.warning>0||dist(p,e)>radius+e.r)continue;this.damageEnemy(e,this.pulseDamage);if(this.progression.levels.pulse>=2)e.slow=2;const a=Math.atan2(e.y-p.y,e.x-p.x);e.x+=Math.cos(a)*55;e.y+=Math.sin(a)*55;}for(const hive of hiveFleet(this))if(!hive.dead&&dist(p,hive)<radius+hive.r)hitHostileCarrier(this,this.pulseDamage,'pulse',hive);if(this.boss&&dist(p,this.boss)<radius+this.boss.r)this.damageBoss(95+(this.progression.levels.pulse-1)*25);if(this.progression.levels.pulse>=2)this.bombs=this.bombs.filter(b=>dist(p,b)>radius);this.hostile=this.hostile.filter(b=>dist(p,b)>radius);p.invul=Math.max(p.invul,.55);this.shake=5;this.emit('pulse');return true;}
  entryPoint(angle,margin=170){const p=this.player,dx=Math.cos(angle),dy=Math.sin(angle),rx=this.view.w*.5/Math.max(.01,Math.abs(dx)),ry=this.view.h*(dy<0?.56:.44)/Math.max(.01,Math.abs(dy)),distance=Math.min(rx,ry)+margin;return {x:p.x+dx*distance,y:p.y+dy*distance};}
  hostileEntry(angle,roll=this.random()){
    const margin=roll<.87?130:roll<.97?4:-72;
    return {...this.entryPoint(angle,margin),arrival:margin>=100?'outside':margin>=0?'edge':'visible'};
  }
  createCampaignScreen(escape=false){
    // Stage 1 starts the courier pursuit immediately after the rescued opening.
    // The old intermediate guard screen postponed the messenger until another fight.
    if(!this.extendedCampaign||escape||this.stage===1)return null;
    const plans={
      1:{title:'Escolta avançada do Mensageiro',types:['scout','hunter','hunter'],loot:'capacitor',value:25},
      3:{title:'Quebre a escolta do Vespeiro',types:['hunter','gunner','scout','hunter'],loot:'coolant',value:1},
      4:{title:'Derrube a guarda da Nêmesis',types:['gunner','hunter','gunner','hunter','scout'],loot:'repair',value:38}
    };
    return plans[this.stage]?{...plans[this.stage],guards:[],launched:false,ready:false}:null;
  }
  advanceCampaignScreen(){
    const s=this.campaignScreen;if(!s||s.ready||this.state!=='playing'||this.stageTime<1.1)return;
    if(!s.launched){
      if(!beforeMissionEvent(this,'screen:'+this.stage,{title:s.title,copy:'Intercepte a escolta antes de avançar.',tone:'intel'}))return;
      s.launched=true;
      for(const [i,type] of s.types.entries()){
        const a=this.player.angle+(i-(s.types.length-1)/2)*.68+(this.stage===4?Math.PI*.7:0);
        const pt=this.entryPoint(a,55+i*9),e=this.spawnEnemy(type,pt.x,pt.y);
        e.screenGuard=true;e.fire=1.7+i*.28;s.guards.push(e);
      }
      this.emit('campaignScreen',{title:s.title});
      return;
    }
    if(s.guards.some(e=>!e.dead&&e.hp>0))return;
    if(this.stage===4&&!beforeMissionEvent(this,'core:boss',{title:'Nêmesis se aproxima',copy:'Destrua o comando invasor para cortar o ataque à Terra.',tone:'alert'}))return;
    s.ready=true;
    const p=this.player;
    this.rewards.drop(this,p.x+Math.cos(p.angle)*44,p.y+Math.sin(p.angle)*44,s.loot,s.value);
    if(this.stage===4)this.spawnBoss();
  }
  spawnEnemy(type,x,y){const rank=this.reform?(this.escalation?.rank??(this.mode==='duel'?this.duelRank:rankForKills(this.kills))):null;
    const variant=rank===null?null:HOSTILE_RANKS[rank];if(variant)type=variant.body;
    const spec=FOES[type]||FOES.scout,p=this.player;if(x===undefined){const a=this.random()*TAU;const position=this.hostileEntry(a);x=position.x;y=position.y;}const e={id:++this.id,type,...spec,x,y,vx:0,vy:0,angle:0,warning:.65,fire:.42+this.random()*.38,hp:spec.hp,maxHp:spec.hp,trail:[],age:0,dead:false,hit:0};evolveEnemy(this,e,this.maestro?.variant(type));
    if(variant){e.reformRank=rank;e.reformName=variant.name;e.geometry=variant.shape;e.movement=variant.motion;e.weapon=variant.weapon;
     e.hp=e.maxHp=variant.hp;e.speed=variant.speed;e.projectileDamage=variant.damage;e.variant={shotSpeed:170,cooldown:variant.cooldown,burst:variant.weapon==='dual'?2:1};}
    e.warning=Math.max(1.2,e.warning);e.entryDuration=e.warning;e.angle=Math.atan2(p.y-y,p.x-x);this.enemies.push(e);if(this.time>=(this.ruptureAlertAt??-Infinity)){this.ruptureAlertAt=this.time+RUPTURE_ALERT_GAP;this.emit('ruptureEntry',{x:e.x,y:e.y});}this.emit('enemyDiscovered',{enemyType:e.type,id:e.id,weapon:e.weapon,carrier:e.carrier,tier:e.tier});return e;}
  advanceReform(){
    if(!this.escalation||this.escalation.nextAt===null||this.time+1e-9<this.escalation.nextAt||this.reformNoticeDone&&!this.reformNoticeDone(this.escalation.rank)||!advanceRank(this.escalation,this.time))return false;
    if(this.escalation.mother)this.spawnBoss();
    else this.emit('reformRank',{rank:this.escalation.rank,name:HOSTILE_RANKS[this.escalation.rank].name});
    return true;
  }
  spawnBoss(final=true){if(final){this.enemies=[];this.hostile=[];}this.beams=[];this.boss=createBoss(this,final);this.emit('boss',{name:this.boss.name,final});}
  fireHostile(x,y,a,speed=165,r=5,kind='bullet',damage=kind==='missile'?22:14){const shot={x,y,px:x,py:y,vx:Math.cos(a)*speed*this.rules.speed,vy:Math.sin(a)*speed*this.rules.speed,r,life:kind==='missile'?3.2:2.6,kind,angle:a,speed:speed*this.rules.speed,grazed:false,damage};this.hostile.push(shot);return shot;}
  damageEnemy(e,damage,chain=false,shotDistance=0,source='pilot'){if(this.state!=='playing'||e.dead||e.warning>0)return;e.hp-=damage;e.hit=.1;if(e.hp<=0)this.killEnemy(e,chain,shotDistance,source);}
  killEnemy(e,chain=false,shotDistance=0,source='pilot'){
    if(e.dead)return;e.dead=true;recordEarthInterception(this,e,source);this.kills++;this.killsByTier[e.tier||1]++;this.stageKills++;
    if(this.reform&&Number.isInteger(e.reformRank))this.reformKills[e.reformRank]++;
    const order=this.escalation?countRankKill(this.escalation,e.reformRank,this.time):null;
    if(order)this.emit('reformAdvance',{...order,rank:this.escalation.rank});
    this.combo++;this.comboTimer=4;this.multiplier=1+Math.min(4,Math.floor(this.combo/5));
    const basePoints=Math.round(e.value*this.multiplier*this.rules.score),distanceBonus=longShotBonus(basePoints,shotDistance),points=basePoints+distanceBonus;this.score+=points;this.explode(e.x,e.y,e.type==='tank'?34:20,this.player.overloadTime>0?'#ffd087':'#ff6757',e,'ship');
    this.progression.earn(e.type==='tank'?6:4,this);this.emit('kill',{enemyType:e.type,tier:e.tier||1,points,x:e.x,y:e.y,chain,distanceBonus,blast:{r:e.r,angle:e.angle,vx:e.vx,vy:e.vy}});this.director.noteKill();this.rewards.onKill(this,e);
    if(this.mode==='duel'&&e===this.duelRival){
      if(this.reform&&this.duelRank<HOSTILE_RANKS.length-1){
        this.duelRankAt=this.time+4.2;this.emit('reformDuel',{rank:this.duelRank+1,name:HOSTILE_RANKS[this.duelRank+1].name});
      }else{this.state='victory';this.emit('victory');}
      return;
    }
    if(this.player.overloadTime>0&&this.chainQueue.length<48){this.chainQueue.push({x:e.x,y:e.y,r:145,damage:76});this.chainCount++;}
  }
  processChains(){
    let processed=0,bossDamage=0;
    while(this.chainQueue.length&&processed++<8&&this.state==='playing'){
      const blast=this.chainQueue.shift();this.rings.push({x:blast.x,y:blast.y,r:0,max:blast.r,life:.32,total:.32,color:'#ffd087'});
      for(const e of this.enemies){if(e.dead||e.warning>0||dist(e,blast)>blast.r+e.r)continue;this.chainLinks.push({x:blast.x,y:blast.y,tx:e.x,ty:e.y,life:.22,total:.22});this.damageEnemy(e,blast.damage,true);}
      this.hostile=this.hostile.filter(s=>dist(s,blast)>blast.r);
      if(this.boss&&bossDamage<80&&dist(this.boss,blast)<blast.r+this.boss.r){this.damageBoss(20);bossDamage+=20;}
    }
    if(!this.chainQueue.length&&this.chainCount){this.maxChain=Math.max(this.maxChain,this.chainCount);if(this.chainCount>1)this.emit('chain',{count:this.chainCount});this.chainCount=0;}
  }
  activateOverload(){
    if(this.state!=='playing'||this.capacitorCharge<100||this.player.overloadTime>0)return false;this.capacitorCharge=0;const p=this.player;p.overloadTime=6;this.fireTimer=0;this.overloadsUsed++;this.director.setPhase('overload',6,this);
    this.rings.push({x:p.x,y:p.y,r:0,max:48,life:.35,total:.35,color:'#ffd087'});this.shake=2;this.emit('overload',{reason:'charge-full'});return true;
  }
  spawnFormation(stage,limit,requested=null){
    const p=this.player,config=SECTORS[stage],count=Math.min(limit,requested??(this.director.formationSize+(stage>=2&&this.director.phase==='siege'?1:0)));if(count<=0)return;
    const policy=this.agentPolicy,wave=this.director.waves++,flank=policy.formation==='pincer',heading=this.random()*TAU+(wave===0?0:policy.flank);
    const opening=wave===0&&stage===0&&count===1&&this.time<1;
    const roll=this.random();
    const composition=this.mode==='endless'&&wave>0?endlessWave({stage,wave,count,pressure:this.director.pressure,skill:this.director.momentum}):null;
    for(let i=0;i<count;i++){
      const slot=i-(count-1)/2;
      const angle=heading+slot*(flank?.48:policy.formation==='arc'?.32:.24);
      const edge=this.hostileEntry(angle,i>0?Math.min(.86,roll):roll);
      const e=this.spawnEnemy(composition?.[i]??config.types[Math.floor(this.random()*config.types.length)],edge.x,edge.y);
      if(opening){e.warning=.42;e.entryDuration=.42;}
      e.arrival=edge.arrival;
      if(count>1)e.squad={id:wave,heading,slot,count,pattern:policy.formation,started:this.time,fireAt:this.time+2.4+i*.21};
      e.fire=1.1+this.random()*.5;
    }
    this.emit('formation',{count,flank});
  }
  damageBoss(damage,shotDistance=0,driver='pilot'){
    const b=this.boss;if(this.state!=='playing'||!b||b.warning>0||b.hp<=0||!Number.isFinite(damage)||damage<=0)return;
    // The allied fleet can expose the final command hull, but the pilot must
    // supply the last significant damage; no scripted allied auto-victory.
    const allyFloor=b.final&&(this.escalation?.mother||this.extendedCampaign&&this.coreMission)&&driver==='ally'?Math.ceil(b.maxHp*.12):0;
    const before=b.hp;b.hp=Math.min(before,Math.max(allyFloor,b.hp-damage));b.hit=.12;
    if(driver!=='ally')b.pilotDamage=(b.pilotDamage||0)+(before-b.hp);
    if(b.hp<=0){b.hp=0;this.explode(b.x,b.y,90,'#ffba78',null,'ship');this.rings.push({x:b.x,y:b.y,r:10,max:480,life:1.4,total:1.4,color:'#ff5545',presentation:'ship'});this.shake=12;
      const basePoints=Math.round((b.final?10000:2400)*this.rules.score),distanceBonus=longShotBonus(basePoints,shotDistance),points=basePoints+distanceBonus;this.score+=points;this.kills++;this.killsByTier[3]++;this.stageKills++;this.beams=[];this.emit('kill',{enemyType:'boss',tier:3,points,x:b.x,y:b.y,distanceBonus,blast:{r:66,angle:b.angle,vx:b.vx,vy:b.vy}});this.progression.earn(b.final?30:15,this);
      if(b.final&&this.coreMission){this.finalMotherShipDestroyed=true;beginEscape(this);this.emit('coreEscape');}else if(b.final){this.cores+=60;this.state='victory';this.emit('victory');}else{this.rewards.drop(this,b.x,b.y,'core',12);this.rewards.drop(this,b.x+30,b.y,'guard',this.player.maxShield);this.boss=null;this.nextBossAt=this.time+100;this.director.recover(this,4.5);this.emit('commanderDefeated');}
    }else{const phase=b.hp/b.maxHp>.66?1:b.hp/b.maxHp>.33?2:3;if(phase!==b.phase){b.phase=phase;this.emit('bossPhase',{phase});this.explode(b.x,b.y,26,'#ff5545');}}
  }
  hurt(damage,source='bullet',origin=null){
    const p=this.player;if(this.state!=='playing'||p.invul>0)return false;
    const incoming=Math.round(damage*this.rules.damage),shieldBefore=p.shield;if(p.shield>0){const dx=(origin?.x??p.x)-p.x,dy=(origin?.y??p.y)-p.y;p.shieldHitAngle=Math.hypot(dx,dy)>.1?Math.atan2(dy,dx):p.angle;}const remaining=absorbShield(this,incoming,source);this.damageImpact=noteImpact(this.damageImpact,'shield',this.time,shieldBefore-p.shield);if(shieldBefore>p.shield&&source!=='asteroid')this.emit('visualContact',{material:'shield',...surfaceContact(p,origin?.x,origin?.y,Math.cos(p.angle),Math.sin(p.angle))});if(remaining<=0)return false;
    const guard=this.escorts.find(e=>e.role==='guardian');if(guard?.absorb(this))return false;const ally=this.escorts.find(e=>e.role==='assault');if(ally?.protect(this,damage))return false;
    const hullDamage=Math.round(remaining*1.65),hpBefore=p.hp;p.hp=Math.max(0,p.hp-hullDamage);this.damageImpact=noteImpact(this.damageImpact,'hull',this.time,hpBefore-p.hp);if(hpBefore>p.hp&&source!=='asteroid')this.emit('visualContact',{material:'hull',...surfaceContact(p,origin?.x,origin?.y,Math.cos(p.angle),Math.sin(p.angle))});p.invul=.7;this.combo=0;this.multiplier=1;this.comboTimer=0;this.shake=9;this.flash=.3;const hit=surfaceContact(p,origin?.x,origin?.y,Math.cos(p.angle),Math.sin(p.angle));this.explode(hit.x,hit.y,12,'#ff956c');this.director.noteHurt();this.emit('hurt',{damage:hullDamage,source});
    this.resolvePlayerDefeat(source);return true;
  }
  dockCheckpoint(){
    const dock=snapshotDock(this.orbitalDock,this.time);
    return dock?{...dock,hostile:snapshotHostileCarrier(this.hostileCarrier,this.time),...(this.siegeMission?{siegeRoute:this.siegeMission.gates.map(({x,y,angle,r})=>({x,y,angle,r}))}:{})}:null;
  }
  restoreDockCheckpoint(snapshot){
    let d=this.orbitalDock;
    const route=snapshot?.siegeRoute===undefined?null:decodeSiegeRoute(snapshot.siegeRoute,this.siegeMission);
    if(snapshot?.siegeRoute!==undefined&&!route)return false;
    if(this.extendedCampaign&&d&&!d.repair&&snapshot?.version===1){
      d=createOrbitalDock(this.mode,this.stage);d.r=148;initializeDockRepair(d);
    }
    const hostile=snapshot?.hostile?restoreHostileCarrier(this,snapshot.hostile):null;
    if(snapshot?.hostile&&!hostile||!restoreDock(d,snapshot,this.time))return false;
    this.orbitalDock=d;if('hostile' in snapshot)this.hostileCarrier=hostile;this.launchFromDock();
    // Checkpoints restart sector progress, but saved objectives retain their world coordinates.
    if(this.siegeMission){
      this.siegeMission=createSiege(this.player,this.extendedCampaign);
      if(route)this.siegeMission.gates=route;
    }
    refreshAsteroids(this);return true;
  }
  launchFromDock(){
    const d=this.orbitalDock,p=this.player;
    if(!d?.hp)return false;
    Object.assign(p,dockLaunchPoint(d),{vx:d.vx||0,vy:(d.vy||0)-this.ship.speed,angle:-Math.PI/2,turnRate:0,dashTime:0,dashX:0,dashY:-1,trail:[],targetId:null,muzzle:0});
    this.setInput(0,0);if(this.flightAwaiting==='launch'){p.vx=0;p.vy=0;p.speed=0;}else{this.flightAwaiting=null;this.flightImpact=0;this.flightImpactAt=-Infinity;}this.dockLaunchAt=this.time;return true;
  }
  resolvePlayerDefeat(source){
    const p=this.player;if(this.state!=='playing'||p.hp>0)return;
    if(p.hp<=0&&this.reserveEnabled&&!p.reserveUsed&&(!this.extendedCampaign||this.orbitalDock?.hp>0)){if(this.extendedCampaign)this.launchFromDock();p.reserveUsed=true;p.hp=Math.max(1,Math.round(p.maxHp*.1));p.invul=2;p.reserveFlash=1.8;this.hostile=this.hostile.filter(s=>dist(p,s)>240);this.bombs=this.bombs.filter(b=>dist(p,b)>b.r+100);this.director.recover(this,4.2);this.rewards.emergency(this);this.rings.push({x:p.x,y:p.y,r:0,max:260,life:.7,total:.7,color:'#a9efff'});this.emit('reserve');}
    else if(p.hp<=0){this.state='dead';this.flightRecap.end(this.time,p,source);this.emit('dead');}
  }
  resolveGravityCore(){
    if(this.state!=='playing')return;
    this.player.hp=0;this.resolvePlayerDefeat('gravity-core');
  }
  explode(x,y,count,color,source=null,presentation=null){for(let i=0;i<count;i++){const a=this.random()*TAU,v=45+this.random()*220,life=.3+this.random()*.75;this.particles.push({x,y,vx:(source?.vx||0)+Math.cos(a)*v,vy:(source?.vy||0)+Math.sin(a)*v,life,total:life,r:1+this.random()*3,color,kind:i%5===0?'debris':'spark',angle:a,presentation});}if(count>=20&&!source)this.rings.push({x,y,r:0,max:count>=50?150:70,life:.38,total:.38,color,kind:'destruction',presentation});if(this.particles.length>420)this.particles.splice(0,this.particles.length-420);}
  // Preserve the existing sector transition contract; no intermission is exposed to the player.
  completeSector(){
    if(this.mode!=='campaign'||this.state!=='playing'||this.stage>=4)return false;
    const stage=this.stage,reward=this.sector.reward;
    this.cores+=reward;this.score+=1000*(stage+1);
    this.state='intermission';this.choosePerk('none');
    this.emit('sectorReward',{stage,reward,nextStage:this.stage});
    return true;
  }
  choosePerk(key){if(this.state!=='intermission')return false;if(key==='repair')this.player.hp=Math.min(this.player.maxHp,this.player.hp+65);else if(key in this.perks)this.perks[key]++;else if(key!=='none')return false;this.stage++;this.campaignScreen=this.createCampaignScreen();this.ruptureMission=createRupture(this);this.contactMission=null;this.interceptMission=this.campaignObjectives&&this.stage===1?createIntercept():null;this.siegeMission=this.campaignObjectives&&this.stage===2?createSiege(this.player,this.extendedCampaign):null;this.missionFailure=null;
    // Contact and interception share the same world entities in the extended campaign.
    // Preserve their identity, hull, coordinates, velocity and surviving wing across objectives.
    if(this.extendedCampaign){
      // Keep the terrestrial carrier through all campaign objectives, even when it is off-screen.
      this.orbitalDock.stage=this.stage;
      if(this.stage===1){
        if(this.hostileCarrier){this.hostileCarrier.retreatAt=null;this.hostileCarrier.retreatFromY=null;}
      }else this.hostileCarrier=null;
    }else{this.hostileCarrier=null;this.orbitalDock=createOrbitalDock(this.mode,this.stage,this.player);}
    this.rendezvous=null;this.assaultArrival=null;this.corridorReady=this.time+6;this.stageKills=0;this.stageTime=0;this.spawnTimer=.8;this.enemies=[];this.hostile=[];this.bullets=[];this.bombs=[];this.beams=[];this.chainQueue=[];this.chainLinks=[];this.chainCount=0;restoreShield(this,this.player.maxShield*.45);this.player.invul=3;this.player.hp=Math.min(this.player.maxHp,this.player.hp+20);this.player.pulseCd=0;this.player.dashCd=0;this.state='playing';this.director.reset(this);refreshAsteroids(this);this.coreMission=createCoreMission(this);this.emit('sector',{stage:this.stage});if(this.stage===4&&!this.campaignScreen)this.spawnBoss();return true;}
  stepPickups(dt){const p=this.player;
    for(const [lootIndex,loot] of this.pickups.entries()){
      loot.x+=(loot.vx||0)*dt;loot.y+=(loot.vy||0)*dt;
      for(const rock of this.asteroids)if(rock.collidable!==false)contact(loot,rock,true);
      for(const body of [...this.enemies,...this.escorts.filter(e=>e.role==='assault'),this.boss])
        if(body&&body.hp>0&&!body.dead&&!(body.warning>0))contact(loot,body,true);
      for(const bomb of this.bombs)if(bomb.fuse>0)contact(loot,bomb);
      for(let j=0;j<lootIndex;j++)if(this.pickups[j].life>0)contact(loot,this.pickups[j]);
      loot.life-=dt;if(loot.life<=0||this.state!=='playing')continue;const d=dist(p,loot),magnet=(this.powerMode==='campo'?620:p.overloadTime>0?340:loot.type==='capacitor'?260:loot.type==='guard'?180:loot.type==='tech'?210:145)+30*(this.upgrades.magnet||0);
      if(d<magnet){const a=Math.atan2(p.y-loot.y,p.x-loot.x),pull=Math.min(d,Math.min(p.overloadTime>0?680:450,Math.max(p.speed+80,d*8))*dt);loot.x+=Math.cos(a)*pull;loot.y+=Math.sin(a)*pull;}
      if(dist(p,loot)<p.r+loot.r+5){loot.life=0;
        if(loot.type==='core'||loot.type==='ore'){this.cores+=loot.value;if(this.mode!=='flight')this.score+=loot.value*25;}
        else if(loot.type==='tech'){this.progression.earn(loot.value,this);}
        else if(loot.type==='repair')p.hp=Math.min(p.maxHp,p.hp+loot.value);
        else if(loot.type==='capacitor'){this.capacitorCharge=clamp(this.capacitorCharge+loot.value,0,100);if(this.capacitorCharge>=100)this.activateOverload();}
        else if(loot.type==='guard'){restoreShield(this,loot.value||p.maxShield*.65);}
        else if(loot.type==='coolant'){this.cable.ready=this.time;this.rockLaser.player.ready=this.time;p.pulseCd=Math.max(0,p.pulseCd-8);}
        else{p.pulseCd=Math.max(0,p.pulseCd-5);p.dashCd=0;}
        this.emit('pickup',{pickupType:loot.type,value:loot.value});
      }
    }
  }
  stepTransient(dt){
    for(const fx of this.particles){fx.x+=fx.vx*dt;fx.y+=fx.vy*dt;fx.life-=dt;}for(const ring of this.rings){ring.life-=dt;ring.r=ring.max*(1-ring.life/ring.total);}
    for(const link of this.chainLinks)link.life-=dt;
    let live=0;for(const fx of this.particles)if(Number.isFinite(fx.life)&&fx.life>0&&Number.isFinite(fx.x)&&Number.isFinite(fx.y)&&Math.hypot(fx.x-this.player.x,fx.y-this.player.y)<2600)this.particles[live++]=fx;this.particles.length=live;
    this.rings=this.rings.filter(r=>r.life>0).slice(-48);this.pickups=this.pickups.filter(r=>r.life>0).slice(-128);this.chainLinks=this.chainLinks.filter(r=>r.life>0).slice(-64);
  }
  update(dt){if(this.state!=='playing'||this.flightAwaiting==='launch')return;if(this.coreMission?.phase==='transmitting'){finishTransmission(this);return;}dt=clamp(dt,0,.04);this.time+=dt;this.stageTime+=dt;updateSuperReward(this,dt);if(this.mode!=='flight')this.maestro.update(dt);this.asteroidTimer-=dt;if(this.asteroidTimer<=0){refreshAsteroids(this);this.asteroidTimer=.5;}if(this.mode!=='flight')this.progression.tick(dt,this);
    if(this.time>=this.nextPowerTime&&this.unlockedPowers<Math.min(7,this.progression.index)){
      this.powerSlot=this.unlockedPowers++;this.nextPowerTime=this.unlockedPowers<this.progression.index?this.time+30:Infinity;
      this.emit('powerUnlocked',{slot:this.powerSlot});
    }
    if(this.time>=this.powerEnd){this.powerMode=null;this.decoy=null;}if(this.decoy){this.decoy.x+=this.decoy.vx*dt;this.decoy.y+=this.decoy.vy*dt;}const p=this.player;
    const powered=p.overloadTime>0;p.overloadTime=Math.max(0,p.overloadTime-dt);if(p.overloadTime<1e-9)p.overloadTime=0;updateShield(this,dt);p.shieldFlash=Math.max(0,p.shieldFlash-dt);p.reserveFlash=Math.max(0,p.reserveFlash-dt);p.guardianFlash=Math.max(0,(p.guardianFlash||0)-dt);
    if(powered&&p.overloadTime===0){this.director.recover(this,2.8);this.emit('overloadEnd');if(this.capacitorCharge>=100)this.activateOverload();}
    p.invul=Math.max(0,p.invul-dt);p.dashCd=Math.max(0,p.dashCd-dt);p.pulseCd=Math.max(0,p.pulseCd-dt);p.dashTime=Math.max(0,p.dashTime-dt);this.shake*=Math.exp(-dt*13);this.flash=Math.max(0,this.flash-dt);this.comboTimer-=dt;if(this.comboTimer<=0){this.combo=0;this.multiplier=1;}
    if(this.anomalyMap){this.playerAnomalies=this.anomalyMap.near(p.x,p.y);const signal=this.anomalyMap.discover(p.x,p.y);if(signal)this.emit('gravity:survey',{kind:signal.kind});}
    const gravity=this.playerAnomalies.length?beforePlayerGravity(this,dt):null;
    const maxTurn=5.8*this.flight.turn,control=Math.hypot(this.input.x,this.input.y);let turn=0;
    if(this.steering){
     const requested=this.steering*maxTurn;
     turn=(p.digitalTurn||0)+(requested-(p.digitalTurn||0))*(1-Math.exp(-dt*12));
    }
    p.digitalTurn=turn;
    if(control>.03){const wanted=Math.atan2(this.input.y,this.input.x),delta=Math.atan2(Math.sin(wanted-p.angle),Math.cos(wanted-p.angle));turn=clamp(delta*15*this.flight.turn,-maxTurn,maxTurn)*Math.min(1,control*2.5);}
    if(gravity)turn=turn*gravity.control+(gravity.torsion||0);
    p.angle=Math.atan2(Math.sin(p.angle+turn*dt),Math.cos(p.angle+turn*dt));p.turnRate+=(turn-p.turnRate)*(1-Math.exp(-dt*12));p.muzzle=Math.max(0,p.muzzle-dt);
    const wantedSpeed=p.dashTime>0?920:(this.ship.speed+this.perks.speed*20)*this.flight.pace;p.speed+=(wantedSpeed-p.speed)*(1-Math.exp(-dt*18));if(this.flightAwaiting==='impact'&&!this.braking){p.retroLevel=p.rcsLevel=0;p.x+=p.vx*dt;p.y+=p.vy*dt;}else flightThrust(p,p.angle,p.speed,p.dashTime>0,dt,this.flight.grip,this.braking,true,this.reform?1.4:1);
    if(gravity){afterPlayerGravity(this,gravity.previous);if(this.state!=='playing')return;}
    updateAsteroidShowers(this,dt);this.cable.step(this,dt);playerRockContacts(this);if(this.state!=='playing')return;this.rockLaser.updatePlayer(this);
    if(this.orbitalDock)updateDock(this,dt);
    if(this.mode==='flight'){p.targetId=null;this.trailTimer+=dt;if(this.trailTimer>.026){this.trailTimer=0;p.trail.unshift({x:p.x,y:p.y,angle:p.angle,turnRate:p.turnRate});if(p.trail.length>35)p.trail.pop();}this.stepPickups(dt);this.stepTransient(dt);return;}
    this.flightRecap.record(this.time,p);this.director.update(dt,this);
    const hostileTarget=this.forwardTarget(),target=hostileTarget||(!this.reform&&this.asteroids.find(r=>(r.shower||this.extendedCampaign)&&r.collidable!==false&&!isBrokenRock(this,r)&&((r.x-p.x)*Math.cos(p.angle)+(r.y-p.y)*Math.sin(p.angle))>25&&dist(p,r)<420&&Math.abs((r.x-p.x)*Math.sin(p.angle)-(r.y-p.y)*Math.cos(p.angle))<r.r));p.targetId=hostileTarget?(hostileTarget.id??'boss'):null;
    this.trailTimer+=dt;if(this.trailTimer>.026){this.trailTimer=0;p.trail.unshift({x:p.x,y:p.y,angle:p.angle,turnRate:p.turnRate});if(p.trail.length>35)p.trail.pop();for(const e of this.enemies){e.trail.unshift({x:e.x,y:e.y});if(e.trail.length>22)e.trail.pop();}}
    this.fireTimer-=dt;if(target&&this.fireTimer<=0){const fx=Math.cos(p.angle),fy=Math.sin(p.angle),overload=p.overloadTime>0,velocity=this.ship.weapon==='rail'?PILOT_SHOT_SPEED.rail:overload?PILOT_SHOT_SPEED.overload:PILOT_SHOT_SPEED.standard,weapon=this.progression.levels.weapon,pattern=shotPattern(this.ship,weapon,overload);
      for(const part of pattern){const angle=p.angle+part.angle,x=p.x+fx*26-fy*part.offset,y=p.y+fy*26+fx*part.offset;this.bullets.push({x,y,px:x,py:y,vx:Math.cos(angle)*velocity+p.vx*this.flight.inherit,vy:Math.sin(angle)*velocity+p.vy*this.flight.inherit,r:overload?4:3,life:1.1,travel:0,damage:overload?this.ship.damage*2.1+this.perks.damage*6:this.ship.damage+this.perks.damage*5+(weapon-1)*2,overload,pierces:part.pierces,hitIds:[],color:this.premiumVisual?.bolt??this.ship.color,weapon:this.ship.weapon});}
      p.muzzle=.08;this.fireTimer=overload?Math.max(.075,.1-(this.upgrades.cannon||0)*.003-this.perks.fire*.003):Math.max(.11,this.ship.rate-(this.upgrades.cannon||0)*.02-this.perks.fire*.03-(weapon-1)*.018)*this.flight.cooldown*(this.superReward?.id==='vespa'?.78:1);this.emit('shot',{overload,count:pattern.length});}
    this.advanceReform();
    if(this.reform&&this.mode==='duel'&&this.duelRankAt!==null&&this.time>=this.duelRankAt){
      this.duelRankAt=null;this.duelRank++;this.duelSpawned=false;this.hostile=[];
    }
    this.spawnTimer-=dt;
    if(this.mode==='duel'&&!this.duelSpawned&&this.time>=2){
      this.duelSpawned=true;const p=this.player,dx=Math.cos(p.angle),dy=Math.sin(p.angle);
      const rival=this.spawnEnemy('hunter',p.x+dx*365-dy*65,p.y+dy*365+dx*65);
      rival.duelist=true;rival.pilot=DUEL_PILOTS[rival.id%DUEL_PILOTS.length];this.duelRival=rival;
    }
    if((!this.escalation||this.escalation.nextAt===null&&!this.escalation.mother)&&this.mode!=='duel'&&this.spawnTimer<=0&&this.campaignScreen?.ready!==false&&this.ruptureMission?.clearAt==null&&!this.siegeMission&&(!this.interceptMission||!this.extendedCampaign&&this.stageTime>=6&&this.interceptMission.clearAt===null)&&!this.contactMission&&!(this.mode==='campaign'&&this.stage===4)){const stage=this.mode==='endless'?Math.min(3,Math.floor(this.time/38)):this.stage;this.encounters.update(this,stage);this.spawnTimer=.18;if(this.mode==='endless'&&stage!==Math.min(this.stage,3)){this.stage=stage;this.emit('sector',{stage});}}
    this.advanceCampaignScreen();updateHostileCarrier(this,dt);updateContactSorties(this);updateIntercept(this);
    const earthGate=earthPassageGate(this);selectPassageRaid(this,earthGate);
    for(const e of this.enemies){if(e.dead)continue;e.age+=dt;e.hit=Math.max(0,e.hit-dt);e.warning-=dt;if(e.warning>0)continue;if(e.interceptCourier){moveCourier(this,e,dt);continue;}if(e.courierRelay&&moveCourierRelay(this,e,dt))continue;e.slow=Math.max(0,(e.slow||0)-dt);e.fire-=dt;const x0=e.x,y0=e.y;if(e.earthTransit){advanceEarthTransit(this,e);if(this.state==='dead')break;continue;}if(e.earthDive&&earthGate)advancePassageRaider(e,earthGate,dt);else moveEnemy(this,e,dt);if(enterEarthPassage(this,e,earthGate,x0,y0))continue;if(!e.dead&&!e.earthDive)attackEnemy(this,e);}
    if(this.state==='dead'&&this.missionFailure==='earth')return;
    this.rockLaser.updateEnemies(this);
    if(!this.escalation&&this.mode!=='duel'&&!this.ruptureMission&&!this.boss&&!this.extendedCampaign&&this.time>=this.nextBossAt&&!(this.mode==='campaign'&&this.stage===4))this.spawnBoss(false);
    const b=this.boss;if(b&&b.hp>0)updateBoss(this,b,dt);updateBeams(this,dt);
    for(const shot of this.bullets){if(shot.life<=0)continue;bendProjectile(shot,this.gravityField,dt);if(this.anomalyMap)mapBendShot(shot,this.playerAnomalies,dt);shot.px=shot.x;shot.py=shot.y;shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;shot.life-=dt;const stepLength=Math.hypot(shot.x-shot.px,shot.y-shot.py),rock=this.asteroids.find(r=>r.collidable!==false&&!isBrokenRock(this,r)&&segmentDistance(r.x,r.y,shot.px,shot.py,shot.x,shot.y)<r.r+shot.r);
    if(rock){const point=projectileContact(rock,shot);const broken=damageRock(this,rock,shot.damage||1,{contactX:point.x,contactY:point.y,nx:point.nx,ny:point.ny,source:'shot',owner:shot.escort?'ally':'player'});if(broken)this.asteroids=this.asteroids.filter(r=>r!==rock);if(this.powerMode==='ricochete'&&!shot.bounced){const a=Math.atan2(shot.py-rock.y,shot.px-rock.x),nx=Math.cos(a),ny=Math.sin(a),dot=shot.vx*nx+shot.vy*ny;shot.vx-=2*dot*nx;shot.vy-=2*dot*ny;if(Number.isFinite(shot.travel))shot.travel=shotHitDistance(shot,rock,stepLength);shot.x=rock.x+nx*(rock.r+shot.r+1);shot.y=rock.y+ny*(rock.r+shot.r+1);shot.bounced=true;}else shot.life=0;continue;}for(const e of this.enemies){if(e.dead||e.warning>0||shot.hitIds?.includes(e.id))continue;if(segmentDistance(e.x,e.y,shot.px,shot.py,shot.x,shot.y)<e.r+shot.r){this.emit('visualContact',{material:'metal',...projectileContact(e,shot)});this.damageEnemy(e,shot.damage,false,shotHitDistance(shot,e,stepLength),shot.escort?'wing':'pilot');if(this.powerMode==='cadeia'){const other=this.enemies.find(o=>o!==e&&!o.dead&&o.warning<=0&&dist(e,o)<220);if(other){this.damageEnemy(other,shot.damage*.6);this.chainLinks.push({x:e.x,y:e.y,tx:other.x,ty:other.y,life:.2,total:.2});}}if(!shot.escort)this.emit('attackHit');shot.hitIds?.push(e.id);if(shot.pierces>0)shot.pierces--;else{shot.life=0;break;}}}const hive=shot.life>0&&(!shot.escort||this.interceptMission?.command?.phase==='capital')?hiveFleet(this).find(h=>!h.dead&&segmentDistance(h.x,h.y,shot.px,shot.py,shot.x,shot.y)<h.r+shot.r):null;if(hive){hitHostileCarrier(this,shot.damage,shot.escort?'ally':'pilot',hive);this.emit('visualContact',{material:'metal',...projectileContact(hive,shot)});if(!shot.escort)this.emit('attackHit');shot.life=0;}if(shot.life>0&&b&&b.warning<=0&&b.hp>0&&segmentDistance(b.x,b.y,shot.px,shot.py,shot.x,shot.y)<b.r+shot.r){this.emit('visualContact',{material:'metal',...projectileContact(b,shot)});this.damageBoss(shot.damage,shotHitDistance(shot,b,stepLength),shot.escort?'ally':'pilot');if(!shot.escort)this.emit('attackHit');shot.life=0;}if(Number.isFinite(shot.travel))shot.travel+=stepLength;}
    for(const shot of this.bullets){if(shot.life<=0)continue;for(const bomb of this.bombs){if(!bomb.primed&&segmentDistance(bomb.x,bomb.y,shot.px,shot.py,shot.x,shot.y)<(bomb.bodyR||9)+shot.r){primeGrenade(this,bomb);if(!shot.escort)this.emit('attackHit');shot.life=0;break;}}}
    this.processChains();
    if(this.state==='playing'&&!this.interceptMission&&!this.siegeMission&&!this.coreMission&&!this.ruptureMission)this.updateRendezvous();
    if(this.state==='playing')for(const escort of this.escorts)escort.update(dt,this);
    for(const shot of this.hostile){if(shot.life<=0)continue;if(shot.kind==='missile'&&shot.life>1.2){const aim=Math.atan2(p.y-shot.y,p.x-shot.x),turn=Math.atan2(Math.sin(aim-shot.angle),Math.cos(aim-shot.angle));shot.angle+=clamp(turn,-dt*.8,dt*.8);shot.vx=Math.cos(shot.angle)*shot.speed;shot.vy=Math.sin(shot.angle)*shot.speed;}bendProjectile(shot,this.gravityField,dt);if(this.anomalyMap)mapBendShot(shot,this.playerAnomalies,dt);shot.px=shot.x;shot.py=shot.y;shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;shot.life-=dt;const obstacle=this.asteroids.find(rock=>rock.collidable!==false&&!isBrokenRock(this,rock)&&segmentDistance(rock.x,rock.y,shot.px,shot.py,shot.x,shot.y)<rock.r+shot.r);if(obstacle){this.emit('visualContact',{material:'stone',...projectileContact(obstacle,shot)});shot.life=0;continue;}const dock=this.orbitalDock;const wing=Number.isInteger(shot.forWing)?dock?.wings.find(w=>w.slot===shot.forWing&&!w.dead&&w.hp>0):null;if(wing&&segmentDistance(wing.x,wing.y,shot.px,shot.py,shot.x,shot.y)<wing.r+shot.r){damageWing(this,wing,shot.damage);this.emit('visualContact',{material:'metal',...projectileContact(wing,shot)});shot.life=0;continue;}if(shot.forDock&&dock?.hp>0&&segmentDistance(dock.x,dock.y,shot.px,shot.py,shot.x,shot.y)<dock.r+shot.r){const point=projectileContact(dock,shot),hp=dock.hp,field=dock.field||0;damageDock(this,shot.damage,point);if((dock.field||0)<field)this.emit('visualContact',{material:'shield',...point});if(dock.hp<hp)this.emit('visualContact',{material:'metal',...point});shot.life=0;continue;}const gap=segmentDistance(p.x,p.y,shot.px,shot.py,shot.x,shot.y);if(gap<p.r+shot.r){if(!(this.powerMode==='escudo'&&shot.vx*Math.cos(p.angle)+shot.vy*Math.sin(p.angle)<0))this.hurt(shot.damage||(shot.kind==='missile'?22:14),shot.kind,{x:shot.px,y:shot.py});shot.life=0;}else if(gap<42&&!shot.grazed&&p.invul<=0){shot.grazed=true;this.nearMisses++;this.progression.earn(2,this);this.score+=25;this.player.pulseCd=Math.max(0,this.player.pulseCd-.3);this.emit('graze');}}
    for(const [index,bomb] of this.bombs.entries()){bomb.bodyR??=9;bomb.x+=(bomb.vx||0)*dt;bomb.y+=(bomb.vy||0)*dt;for(const rock of this.asteroids)if(contact(bomb,rock,true))primeGrenade(this,bomb);
      for(const hull of [p,...this.enemies,...this.escorts.filter(e=>e.role==='assault'),this.boss]){
        if(hull&&hull.hp>0&&!(hull.warning>0)&&contact(bomb,hull))primeGrenade(this,bomb);
      }
      for(let j=0;j<index;j++)contact(bomb,this.bombs[j]);
      bomb.fuse-=dt;if(bomb.fuse<=0)detonateGrenade(this,bomb);}
    this.stepPickups(dt);
    if(this.state==='playing')this.rewards.update(dt,this);
    this.stepTransient(dt);
    this.enemies=this.enemies.filter(e=>!e.dead&&(e.earthDive&&this.earthPassage||this.contactMission&&e.openingRaider||this.interceptMission&&(e.interceptCourier||this.extendedCampaign&&(e.courierEscort||e.phaseOneRaider))||e.screenGuard||this.siegeMission&&e.siegePatrol||dist(p,e)<2000));this.bullets=this.bullets.filter(s=>s.life>0).slice(-120);this.hostile=this.hostile.filter(s=>s.life>0).slice(-160);this.bombs=this.bombs.filter(b=>b.fuse>0&&dist(p,b)<1500).slice(-20);
    const ruptureClear=stepRupture(this);
    const siegeClear=stepSiege(this);
    const intercepted=settleIntercept(this);
    const commandClear=this.extendedCampaign&&this.interceptMission?stepInterceptCommand(this,intercepted):false;
    if(intercepted==='escaped'&&!this.extendedCampaign){this.state='dead';this.setInput(0,0);this.missionFailure='transmission';this.emit('interceptEscaped');return;}
    const openingResult=settleContactMission(this);
    if(openingResult==='lost'||this.extendedCampaign&&this.interceptMission&&this.orbitalDock.hp<=0){this.state='dead';this.setInput(0,0);this.missionFailure='dock';this.emit('contactLost');return;}
    if(!this.escalation&&this.mode==='campaign'&&this.stage<4&&(this.contactMission?openingResult==='clear':this.interceptMission?(this.extendedCampaign?commandClear:intercepted==='clear'):this.siegeMission?siegeClear:this.ruptureMission?ruptureClear:this.stageKills>=this.sector.goal)&&this.state==='playing'){this.completeSector();}
  }
}
