import {CombatDirector,RewardController} from './director.mjs';
import {Progression} from './progression.mjs';
import {Escort} from './escorts.mjs';
import {Maestro} from './agents/maestro/index.mjs';
import {refreshAsteroids,separate} from './navigation.mjs';
import {evolveEnemy,moveEnemy,attackEnemy,primeGrenade,detonateGrenade} from './weaponry.mjs';
export const TAU=Math.PI*2;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const SECTORS=[
  {name:'CONTATO',subtitle:'A borda está viva.',goal:20,spawn:1.45,types:['scout'],reward:12},
  {name:'INTERCEPTAÇÃO',subtitle:'Eles aprenderam a perseguir.',goal:30,spawn:1.18,types:['scout','hunter'],reward:18},
  {name:'CERCO',subtitle:'O espaço começa a fechar.',goal:42,spawn:.98,types:['scout','hunter','gunner'],reward:24},
  {name:'RUPTURA',subtitle:'Toda direção tem um preço.',goal:56,spawn:.86,types:['hunter','gunner','tank'],reward:30},
  {name:'O NÚCLEO',subtitle:'Corte o sinal. Encerre a caçada.',goal:1,spawn:2.5,types:['hunter','gunner'],reward:60}
];
export const DIFFICULTIES={cadet:{speed:.83,damage:.68,spawn:1.2,score:.75,boss:.75},pilot:{speed:1,damage:1,spawn:1,score:1,boss:1},ace:{speed:1.18,damage:1.32,spawn:.85,score:1.5,boss:1.15}};
const FOES={scout:{r:13,hp:45,speed:84,value:100,damage:15},hunter:{r:14,hp:70,speed:115,value:180,damage:20},gunner:{r:16,hp:95,speed:62,value:240,damage:18},tank:{r:19,hp:175,speed:49,value:400,damage:26}};
function segmentDistance(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1):0;return Math.hypot(px-ax-t*dx,py-ay-t*dy);}
export class Game{
  constructor({mode='campaign',difficulty='pilot',upgrades={},stage=0,random=Math.random,reserveUsed=false,progression=null,memory=null,runId=null}={}){
    this.runId=runId;this.random=random;this.mode=mode;this.difficulty=difficulty in DIFFICULTIES?difficulty:'pilot';this.rules=DIFFICULTIES[this.difficulty];this.upgrades=upgrades;this.stage=clamp(stage|0,0,4);this.time=0;this.state='playing';this.events=[];this.score=0;this.kills=0;this.stageKills=0;this.cores=0;this.combo=0;this.comboTimer=0;this.multiplier=1;this.enemies=[];this.bullets=[];this.hostile=[];this.pickups=[];this.particles=[];this.rings=[];this.spawnTimer=2.5;this.id=0;this.view={w:430,h:820};this.fireTimer=0;this.trailTimer=0;this.shake=0;this.flash=0;this.boss=null;this.perks={fire:0,damage:0,speed:0,pulse:0};
    this.stageTime=0;this.asteroids=[];this.asteroidTimer=0;this.capacitorCharge=0;this.bombs=[];this.nearMisses=0;this.director=new CombatDirector();this.rewards=new RewardController();this.spawnTimer=.65;this.chainQueue=[];this.chainLinks=[];this.overloadsUsed=0;this.maxChain=0;this.chainCount=0;
    const max=180+25*(upgrades.hull||0);
    this.player={x:0,y:0,vx:0,vy:-215,speed:215,r:12,hp:max,maxHp:max,angle:-Math.PI/2,turnRate:0,targetId:null,muzzle:0,trail:[],invul:2,dashTime:0,dashCd:0,pulseCd:0,dashX:0,dashY:-1,reserveUsed:!!reserveUsed,reserveFlash:0,overloadTime:0,shieldTime:0,shieldFlash:0};this.progression=new Progression(progression);this.escorts=[];this.syncEscorts();this.input={x:0,y:0};this.steering=0;this.maestro=new Maestro(this,{memory});refreshAsteroids(this);this.emit('sector',{stage:this.stage});if(this.stage===4&&mode==='campaign')this.spawnBoss();
  }
  emit(type,data={}){const event={...data,type};this.events.push(event);this.maestro?.receive(event);}
  drain(){return this.events.splice(0);}
  resize(w,h){this.view={w,h};}
  get pulseMax(){return Math.max(6,13-(this.upgrades.pulse||0)*1.5-this.perks.pulse-(this.progression.levels.pulse-1)*.8);}
  get pulseRadius(){return 230+(this.progression.levels.pulse-1)*50;}
  get pulseDamage(){return 130+(this.progression.levels.pulse-1)*35+this.perks.damage*12;}
  syncEscorts(){if(!this.escorts)return;for(const role of ['assault','interceptor','guardian']){const level=this.progression.levels[role],existing=this.escorts.find(e=>e.role===role);if(existing)existing.upgrade(level);else if(level>0)this.escorts.push(new Escort(role,level,this.player));}}
  get dashMax(){return Math.max(2.1,4.4-this.perks.speed*.25);}
  get sector(){return SECTORS[Math.min(this.stage,4)];}
  setInput(x,y){const n=Math.hypot(x,y);this.input={x:n>1?x/n:x,y:n>1?y/n:y};this.steering=0;}
  setSteer(turn){this.steering=clamp(turn,-1,1);this.input={x:0,y:0};}
  forwardTarget(){
    const p=this.player,fx=Math.cos(p.angle),fy=Math.sin(p.angle);let target=null,best=720;
    for(const e of [...this.enemies,...(this.boss?[this.boss]:[]),...this.bombs.filter(b=>!b.primed).map(b=>({...b,r:b.bodyR||9,hp:1,warning:0,id:'grenade'}))]){
      if(e.dead||e.hp<=0||e.warning>0)continue;
      const dx=e.x-p.x,dy=e.y-p.y,along=dx*fx+dy*fy;
      const across=Math.abs(dx*fy-dy*fx);
      if(along>p.r&&along<best&&across<=e.r+9+along*.035){target=e;best=along;}
    }
    return target;
  }
  pause(){if(this.state==='playing'){this.state='paused';this.setInput(0,0);return true;}return false;}
  resume(){if(this.state==='paused'){this.state='playing';return true;}return false;}
  dash(){const p=this.player;if(this.state!=='playing'||p.dashCd>0)return false;p.dashX=Math.cos(p.angle);p.dashY=Math.sin(p.angle);p.dashTime=.22;p.dashCd=this.dashMax;p.invul=Math.max(p.invul,.45);this.emit('dash');return true;}
  pulse(){const p=this.player;if(this.state!=='playing'||p.pulseCd>0)return false;p.pulseCd=this.pulseMax;const radius=this.pulseRadius;this.rings.push({x:p.x,y:p.y,r:0,max:radius,life:.65,total:.65,color:'#95e7f4'});for(const e of this.enemies){if(e.dead||e.warning>0||dist(p,e)>radius+e.r)continue;this.damageEnemy(e,this.pulseDamage);if(this.progression.levels.pulse>=2)e.slow=2;const a=Math.atan2(e.y-p.y,e.x-p.x);e.x+=Math.cos(a)*55;e.y+=Math.sin(a)*55;}if(this.boss&&dist(p,this.boss)<radius+this.boss.r)this.damageBoss(95+(this.progression.levels.pulse-1)*25);if(this.progression.levels.pulse>=2)this.bombs=this.bombs.filter(b=>dist(p,b)>radius);this.hostile=this.hostile.filter(b=>dist(p,b)>radius);p.invul=Math.max(p.invul,.55);this.shake=5;this.emit('pulse');return true;}
  spawnEnemy(type,x,y){const spec=FOES[type]||FOES.scout,p=this.player;if(x===undefined){const ahead=this.random()<.78,a=p.angle+(ahead?(this.random()-.5)*Math.PI: this.random()*TAU);const radius=clamp(Math.min(this.view.w,this.view.h)*.62,225,390)+this.random()*100;x=p.x+Math.cos(a)*radius;y=p.y+Math.sin(a)*radius;}const e={id:++this.id,type,...spec,x,y,vx:0,vy:0,angle:0,warning:.65,fire:.42+this.random()*.38,hp:spec.hp,maxHp:spec.hp,trail:[],age:0,dead:false,hit:0};evolveEnemy(this,e,this.maestro?.variant(type));this.enemies.push(e);this.emit('enemyDiscovered',{enemyType:e.type,id:e.id,weapon:e.weapon,carrier:e.carrier});return e;}
  spawnBoss(){this.enemies=[];this.hostile=[];const maxHp=4000*this.rules.boss*(this.agentPolicy?.healthScale||1);this.boss={variant:this.maestro?.variant('gunner'),x:this.player.x,y:this.player.y-330,r:43,hp:maxHp,maxHp,phase:1,t:0,fire:1.8,summon:7,warning:2,angle:0,hit:0,trail:[]};this.emit('boss');}
  fireHostile(x,y,a,speed=165,r=5,kind='bullet',damage=kind==='missile'?22:14){this.hostile.push({x,y,px:x,py:y,vx:Math.cos(a)*speed*this.rules.speed,vy:Math.sin(a)*speed*this.rules.speed,r,life:kind==='missile'?5:7,kind,angle:a,speed:speed*this.rules.speed,grazed:false,damage});}
  damageEnemy(e,damage,chain=false){if(this.state!=='playing'||e.dead||e.warning>0)return;e.hp-=damage;e.hit=.1;if(e.hp<=0)this.killEnemy(e,chain);}
  killEnemy(e,chain=false){
    if(e.dead)return;e.dead=true;this.kills++;this.stageKills++;this.combo++;this.comboTimer=4;this.multiplier=1+Math.min(4,Math.floor(this.combo/5));
    const points=Math.round(e.value*this.multiplier*this.rules.score);this.score+=points;this.explode(e.x,e.y,e.type==='tank'?34:20,this.player.overloadTime>0?'#ffd087':'#ff6757');
    this.progression.earn(e.type==='tank'?6:4,this);this.emit('kill',{enemyType:e.type,points,x:e.x,y:e.y,chain});this.director.noteKill();this.rewards.onKill(this,e);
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
  spawnFormation(stage,limit){
    const p=this.player,config=SECTORS[stage],count=Math.min(limit,this.director.formationSize+(stage>=2&&this.director.phase==='siege'?1:0));if(count<=0)return;
    const policy=this.agentPolicy,wave=this.director.waves++,flank=policy.formation==='pincer',heading=p.angle+(wave===0?0:policy.flank+(this.random()-.5)*.5),radius=clamp(Math.min(this.view.w,this.view.h)*.7,270,400)+this.random()*50;
    for(let i=0;i<count;i++){const across=(i-(count-1)/2)*(policy.formation==='arc'?85:wave===0?40:60),along=radius+(policy.formation==='wedge'?Math.abs(i-(count-1)/2)*25:flank?(i%2)*65:0),a=heading+(flank?(i%2?1:-1)*.65:0),x=p.x+Math.cos(a)*along-Math.sin(a)*across,y=p.y+Math.sin(a)*along+Math.cos(a)*across;const e=this.spawnEnemy(config.types[Math.floor(this.random()*config.types.length)],x,y);e.warning=Math.max(e.warning,.9);e.fire=1.1+this.random()*.5;}
    this.emit('formation',{count,flank});
  }
  damageBoss(damage){const b=this.boss;if(this.state!=='playing'||!b||b.warning>0||b.hp<=0)return;b.hp-=damage;b.hit=.12;if(b.hp<=0){b.hp=0;this.explode(b.x,b.y,90,'#ffba78');this.rings.push({x:b.x,y:b.y,r:10,max:800,life:2,total:2,color:'#ff5545'});this.shake=15;this.score+=Math.round(10000*this.rules.score);this.cores+=60;this.kills++;this.emit('kill',{enemyType:'boss',points:Math.round(10000*this.rules.score),x:b.x,y:b.y});this.state='victory';this.emit('victory');}else{const phase=b.hp/b.maxHp>.66?1:b.hp/b.maxHp>.33?2:3;if(phase!==b.phase){b.phase=phase;this.emit('bossPhase',{phase});this.explode(b.x,b.y,26,'#ff5545');}}}
  hurt(damage,source='bullet'){
    const p=this.player;if(this.state!=='playing'||p.invul>0)return false;
    if(p.shieldTime>0){if(p.shieldFlash<=0)this.emit('shieldBlock');p.shieldFlash=.18;return false;}
    const guard=this.escorts.find(e=>e.role==='guardian');if(guard?.absorb(this))return false;const ally=this.escorts.find(e=>e.role==='assault');if(ally?.protect(this,damage))return false;
    p.hp=Math.max(0,p.hp-Math.round(damage*this.rules.damage));p.invul=1.15;this.combo=0;this.multiplier=1;this.comboTimer=0;this.shake=9;this.flash=.3;this.explode(p.x,p.y,12,'#95e7f4');this.director.noteHurt();this.emit('hurt',{damage:Math.round(damage*this.rules.damage),source});
    if(p.hp<=0&&!p.reserveUsed){p.reserveUsed=true;p.hp=Math.max(1,Math.round(p.maxHp*.1));p.invul=2;p.reserveFlash=1.8;this.hostile=this.hostile.filter(s=>dist(p,s)>240);this.bombs=this.bombs.filter(b=>dist(p,b)>b.r+100);this.director.recover(this,4.2);this.rewards.emergency(this);this.rings.push({x:p.x,y:p.y,r:0,max:260,life:.7,total:.7,color:'#a9efff'});this.emit('reserve');}
    else if(p.hp<=0){this.state='dead';this.explode(p.x,p.y,50,'#95e7f4');this.emit('dead');}return true;
  }
  explode(x,y,count,color){for(let i=0;i<count;i++){const a=this.random()*TAU,v=45+this.random()*220,life=.3+this.random()*.75;this.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life,total:life,r:1+this.random()*3,color,kind:i%5===0?'debris':i%3===0?'smoke':'spark',angle:a});}if(count>=20)this.rings.push({x,y,r:0,max:count>=50?150:70,life:.38,total:.38,color});if(this.particles.length>420)this.particles.splice(0,this.particles.length-420);}
  choosePerk(key){if(this.state!=='intermission')return false;if(key==='repair')this.player.hp=Math.min(this.player.maxHp,this.player.hp+65);else if(key in this.perks)this.perks[key]++;else return false;this.stage++;this.stageKills=0;this.stageTime=0;this.spawnTimer=.8;this.enemies=[];this.hostile=[];this.bullets=[];this.bombs=[];this.chainQueue=[];this.chainLinks=[];this.chainCount=0;this.player.invul=3;this.player.hp=Math.min(this.player.maxHp,this.player.hp+20);this.player.pulseCd=0;this.player.dashCd=0;this.state='playing';this.director.reset(this);refreshAsteroids(this);this.emit('sector',{stage:this.stage});if(this.stage===4)this.spawnBoss();return true;}
  update(dt){if(this.state!=='playing')return;dt=clamp(dt,0,.04);this.time+=dt;this.stageTime+=dt;this.maestro.update(dt);this.asteroidTimer-=dt;if(this.asteroidTimer<=0){refreshAsteroids(this);this.asteroidTimer=.5;}this.progression.tick(dt,this);const p=this.player;
    const powered=p.overloadTime>0;p.overloadTime=Math.max(0,p.overloadTime-dt);if(p.overloadTime<1e-9)p.overloadTime=0;p.shieldTime=Math.max(0,p.shieldTime-dt);p.shieldFlash=Math.max(0,p.shieldFlash-dt);p.reserveFlash=Math.max(0,p.reserveFlash-dt);p.guardianFlash=Math.max(0,(p.guardianFlash||0)-dt);
    if(powered&&p.overloadTime===0){this.director.recover(this,2.8);this.emit('overloadEnd');if(this.capacitorCharge>=100)this.activateOverload();}
    p.invul=Math.max(0,p.invul-dt);p.dashCd=Math.max(0,p.dashCd-dt);p.pulseCd=Math.max(0,p.pulseCd-dt);p.dashTime=Math.max(0,p.dashTime-dt);this.shake*=Math.exp(-dt*13);this.flash=Math.max(0,this.flash-dt);this.comboTimer-=dt;if(this.comboTimer<=0){this.combo=0;this.multiplier=1;}
    const maxTurn=5.8,control=Math.hypot(this.input.x,this.input.y);let turn=this.steering*maxTurn;
    if(control>.03){const wanted=Math.atan2(this.input.y,this.input.x),delta=Math.atan2(Math.sin(wanted-p.angle),Math.cos(wanted-p.angle));turn=clamp(delta*15,-maxTurn,maxTurn)*Math.min(1,control*2.5);}
    p.angle=Math.atan2(Math.sin(p.angle+turn*dt),Math.cos(p.angle+turn*dt));p.turnRate+=(turn-p.turnRate)*(1-Math.exp(-dt*12));p.muzzle=Math.max(0,p.muzzle-dt);
    const wantedSpeed=p.dashTime>0?920:215+this.perks.speed*20;p.speed+=(wantedSpeed-p.speed)*(1-Math.exp(-dt*18));p.vx=Math.cos(p.angle)*p.speed;p.vy=Math.sin(p.angle)*p.speed;p.x+=p.vx*dt;p.y+=p.vy*dt;
    for(const rock of this.asteroids){const d=dist(p,rock),safe=p.r+rock.r+2;if(d<safe){const a=Math.atan2(p.y-rock.y,p.x-rock.x);p.x=rock.x+Math.cos(a)*safe;p.y=rock.y+Math.sin(a)*safe;}}this.director.update(dt,this);
    const target=this.forwardTarget();p.targetId=target?(target.id??'boss'):null;
    this.trailTimer+=dt;if(this.trailTimer>.026){this.trailTimer=0;p.trail.unshift({x:p.x,y:p.y});if(p.trail.length>35)p.trail.pop();for(const e of this.enemies){e.trail.unshift({x:e.x,y:e.y});if(e.trail.length>22)e.trail.pop();}}
    this.fireTimer-=dt;if(target&&this.fireTimer<=0){const fx=Math.cos(p.angle),fy=Math.sin(p.angle),overload=p.overloadTime>0,velocity=(overload?940:760)+p.speed*.35;const weapon=this.progression.levels.weapon,offsets=overload?(weapon>=3?[-16,-8,0,8,16]:[-12,0,12]):weapon>=3?[-14,-5,5,14]:weapon>=2?[-11,0,11]:[-7,7];for(const offset of offsets){const x=p.x+fx*26-fy*offset,y=p.y+fy*26+fx*offset;this.bullets.push({x,y,px:x,py:y,vx:fx*velocity,vy:fy*velocity,r:overload?4:3,life:1.1,damage:overload?38+this.perks.damage*6:17+this.perks.damage*5+(weapon-1)*2,overload});}p.muzzle=.08;this.fireTimer=overload?Math.max(.075,.1-(this.upgrades.cannon||0)*.003-this.perks.fire*.003):Math.max(.11,.28-(this.upgrades.cannon||0)*.02-this.perks.fire*.03-(weapon-1)*.018);this.emit('shot',{overload,count:offsets.length});}
    this.spawnTimer-=dt;
    if(this.spawnTimer<=0&&!(this.mode==='campaign'&&this.stage===4)){const stage=this.mode==='endless'?Math.min(3,Math.floor(this.time/38)):this.stage;const config=SECTORS[stage];const alive=this.enemies.filter(e=>!e.dead).length,cap=this.director.cap(stage,this.time);this.spawnFormation(stage,cap-alive);this.spawnTimer=Math.max(.48,config.spawn*this.rules.spawn*this.director.spawnScale*this.agentPolicy.spawnScale-(this.mode==='endless'?Math.min(.12,this.time*.0003):0));if(this.mode==='endless'&&stage!==Math.min(this.stage,3)){this.stage=stage;this.emit('sector',{stage});}}
    for(const e of this.enemies){if(e.dead)continue;e.age+=dt;e.hit=Math.max(0,e.hit-dt);e.warning-=dt;if(e.warning>0)continue;e.slow=Math.max(0,(e.slow||0)-dt);e.fire-=dt;moveEnemy(this,e,dt);attackEnemy(this,e);}
    const b=this.boss;if(b&&b.hp>0){b.t+=dt;b.hit=Math.max(0,b.hit-dt);b.warning-=dt;if(b.warning<=0){const orbit=270+30*Math.sin(b.t*(b.variant?.movement==='sine'?.9:.4)),a=b.t*(b.variant?.movement==='flank'?.24:.18);b.vx=(p.x+Math.cos(a)*orbit-b.x)*.65;b.vy=(p.y+Math.sin(a)*orbit-b.y)*.65;b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=dt*.3;b.fire-=dt;b.summon-=dt;
      if(b.fire<=0){const aim=Math.atan2(p.y-b.y,p.x-b.x);if(b.phase===1){for(let k=-1;k<=1;k++)this.fireHostile(b.x,b.y,aim+k*.22,160,6);b.fire=1.5;}else if(b.phase===2){for(let k=0;k<10;k++)this.fireHostile(b.x,b.y,k*TAU/10+b.t*.25,145,6);b.fire=1.9;}else{for(let k=-2;k<=2;k++)this.fireHostile(b.x,b.y,aim+k*.19,180,6);for(let k=0;k<8;k++)this.fireHostile(b.x,b.y,k*TAU/8+b.t*.3,130,5);b.fire=1.6;}if(b.phase>=2&&b.variant?.weapon==='grenade'&&this.bombs.length<20){const ga=aim+.35;this.bombs.push({x:b.x,y:b.y,vx:Math.cos(ga)*75,vy:Math.sin(ga)*75,r:92,bodyR:9,fuse:8,total:8,primed:false,damage:28});}this.emit('enemyShot');}
      if(b.summon<=0){if(this.enemies.filter(e=>!e.dead).length<5){this.spawnEnemy('hunter',b.x+85,b.y);if(b.phase>=2)this.spawnEnemy('scout',b.x-85,b.y);}b.summon=b.phase===3?8:11;}
      separate(b,this);
    }}
    for(const shot of this.bullets){shot.px=shot.x;shot.py=shot.y;shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;shot.life-=dt;for(const e of this.enemies){if(e.dead||e.warning>0)continue;if(segmentDistance(e.x,e.y,shot.px,shot.py,shot.x,shot.y)<e.r+shot.r){this.damageEnemy(e,shot.damage);if(!shot.escort)this.emit('attackHit');shot.life=0;break;}}if(shot.life>0&&b&&b.warning<=0&&b.hp>0&&segmentDistance(b.x,b.y,shot.px,shot.py,shot.x,shot.y)<b.r+shot.r){this.damageBoss(shot.damage);if(!shot.escort)this.emit('attackHit');shot.life=0;}}
    for(const shot of this.bullets){if(shot.life<=0)continue;for(const bomb of this.bombs){if(!bomb.primed&&segmentDistance(bomb.x,bomb.y,shot.px,shot.py,shot.x,shot.y)<(bomb.bodyR||9)+shot.r){primeGrenade(this,bomb);if(!shot.escort)this.emit('attackHit');shot.life=0;break;}}}
    this.processChains();
    if(this.state==='playing')for(const escort of this.escorts)escort.update(dt,this);
    for(const shot of this.hostile){if(shot.life<=0)continue;if(shot.kind==='missile'&&shot.life>1.2){const aim=Math.atan2(p.y-shot.y,p.x-shot.x),turn=Math.atan2(Math.sin(aim-shot.angle),Math.cos(aim-shot.angle));shot.angle+=clamp(turn,-dt*.8,dt*.8);shot.vx=Math.cos(shot.angle)*shot.speed;shot.vy=Math.sin(shot.angle)*shot.speed;}shot.px=shot.x;shot.py=shot.y;shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;shot.life-=dt;const gap=segmentDistance(p.x,p.y,shot.px,shot.py,shot.x,shot.y);if(gap<p.r+shot.r){this.hurt(shot.damage||(shot.kind==='missile'?22:14),shot.kind);shot.life=0;}else if(gap<42&&!shot.grazed&&p.invul<=0){shot.grazed=true;this.nearMisses++;this.progression.earn(2,this);this.score+=25;this.player.pulseCd=Math.max(0,this.player.pulseCd-.3);this.emit('graze');}}
    for(const bomb of this.bombs){bomb.x+=(bomb.vx||0)*dt;bomb.y+=(bomb.vy||0)*dt;bomb.fuse-=dt;if(bomb.fuse<=0)detonateGrenade(this,bomb);}
    for(const loot of this.pickups){
      loot.life-=dt;if(loot.life<=0||this.state!=='playing')continue;const d=dist(p,loot),magnet=(p.overloadTime>0?340:loot.type==='capacitor'||loot.type==='guard'?260:145)+30*(this.upgrades.magnet||0);
      if(d<magnet){const a=Math.atan2(p.y-loot.y,p.x-loot.x),pull=Math.min(d,Math.min(p.overloadTime>0?680:450,Math.max(p.speed+80,d*8))*dt);loot.x+=Math.cos(a)*pull;loot.y+=Math.sin(a)*pull;}
      if(dist(p,loot)<p.r+loot.r+5){loot.life=0;
        if(loot.type==='core'){this.cores+=loot.value;this.score+=loot.value*25;}
        else if(loot.type==='repair')p.hp=Math.min(p.maxHp,p.hp+loot.value);
        else if(loot.type==='capacitor'){this.capacitorCharge=clamp(this.capacitorCharge+loot.value,0,100);if(this.capacitorCharge>=100)this.activateOverload();}
        else if(loot.type==='guard'){p.shieldTime=3;p.shieldFlash=.3;}
        else{p.pulseCd=Math.max(0,p.pulseCd-5);p.dashCd=0;}
        this.emit('pickup',{pickupType:loot.type,value:loot.value});
      }
    }
    if(this.state==='playing')this.rewards.update(dt,this);
    for(const fx of this.particles){fx.x+=fx.vx*dt;fx.y+=fx.vy*dt;fx.vx*=1-dt*1.7;fx.vy*=1-dt*1.7;fx.life-=dt;}for(const ring of this.rings){ring.life-=dt;ring.r=ring.max*(1-ring.life/ring.total);}
    for(const link of this.chainLinks)link.life-=dt;
    this.enemies=this.enemies.filter(e=>!e.dead&&dist(p,e)<2000);this.bullets=this.bullets.filter(s=>s.life>0).slice(-120);this.hostile=this.hostile.filter(s=>s.life>0).slice(-160);this.pickups=this.pickups.filter(s=>s.life>0).slice(-128);this.particles=this.particles.filter(s=>s.life>0);this.rings=this.rings.filter(s=>s.life>0).slice(-48);this.bombs=this.bombs.filter(b=>b.fuse>0&&dist(p,b)<1500).slice(-20);this.chainLinks=this.chainLinks.filter(l=>l.life>0).slice(-64);
    if(this.mode==='campaign'&&this.stage<4&&this.stageKills>=this.sector.goal&&this.stageTime>=[65,80,95,110][this.stage]&&this.state==='playing'){this.state='intermission';this.setInput(0,0);this.cores+=this.sector.reward;this.score+=1000*(this.stage+1);this.emit('intermission',{stage:this.stage,reward:this.sector.reward});}
  }
}
