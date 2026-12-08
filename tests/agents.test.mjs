import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {Game} from '../dist/engine.mjs';
import {Memoria,MEMORY_KEY} from '../agents/memoria/index.mjs';
import {validVariant,LIMITS,seeded} from '../agents/shared/index.mjs';
import {primeGrenade} from '../dist/weaponry.mjs';
const storage=()=>{const values=new Map();return {getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),values};};
const step=(g,t)=>{for(let i=0;i<Math.ceil(t*60);i++){g.update(1/60);g.drain();}};
const safe=g=>{g.player.invul=9999;g.spawnTimer=999;g.asteroids=[];g.asteroidTimer=999;};
test('cada agente tem código real, a cópia publicada é idêntica e todos são ligados ao Maestro',()=>{
 for(const role of ['maestro','observador','inventor','estrategista','diretor','memoria','shared'])assert.equal(readFileSync(new URL(`../agents/${role}/index.mjs`,import.meta.url),'utf8'),readFileSync(new URL(`../dist/agents/${role}/index.mjs`,import.meta.url),'utf8'));
 const g=new Game();for(const role of ['observador','inventor','estrategista','diretor','memoria'])assert.ok(g.maestro[role]);assert.ok(g.maestro instanceof Object);
});
test('Observador mede tiros, precisão, esquiva, dano por origem, movimento e habilidades',()=>{
 const g=new Game();safe(g);g.emit('shot',{count:4});g.emit('attackHit');g.emit('graze');g.emit('hurt',{damage:22,source:'missile'});g.emit('kill',{enemyType:'scout'});g.dash();g.pulse();step(g,1);g.setSteer(1);step(g,1);const a=g.maestro.snapshot().analysis;
 assert.equal(a.shots,4);assert.equal(a.accuracy,.25);assert.equal(a.dodges,1);assert.equal(a.damage,22);assert.equal(a.kills,1);assert.ok(a.distance>200);assert.ok(a.skillFrequency.dash>0&&a.skillFrequency.pulse>0);assert.ok(a.turnBias>0);assert.ok(a.missileDifficulty);
});
test('análises são periódicas e congelam com a partida; decisões inválidas não chegam ao motor',()=>{
 const g=new Game();safe(g);step(g,10);const u=g.maestro.snapshot().updates;assert.equal(u.observador,20);assert.equal(u.estrategista,5);assert.equal(u.diretor,10);assert.equal(u.inventor,2);assert.ok(g.maestro.trace.length<=64);const before=JSON.stringify(g.maestro.snapshot());g.pause();step(g,10);assert.equal(JSON.stringify(g.maestro.snapshot()),before);assert.equal(g.maestro.apply({...g.agentPolicy,damageScale:99}),false);assert.ok(g.agentPolicy.damageScale<=1.5);
});
test('hábitos diferentes produzem formações e armas diferentes no combate seguinte',()=>{
 const g=new Game({random:seeded(15)});safe(g);g.time=30;const strategist=g.maestro.estrategista;
 strategist.receive({type:'analysis',value:{confidence:1,straightRatio:.9,projectileDifficulty:0,turnBias:0,skill:.4}});const crossing=strategist.update(g);assert.equal(crossing.formation,'pincer');g.maestro.inventor.receive({type:'tactic',...crossing});g.maestro.apply(g.maestro.diretor.update(g,crossing));g.spawnFormation(0,2);assert.ok(g.enemies.every(e=>e.variant&&e.warning>=.8&&e.weapon==='grenade'&&e.movement==='flank'));
 strategist.receive({type:'analysis',value:{confidence:1,straightRatio:.2,projectileDifficulty:.8,turnBias:-.7,skill:.2}});const relief=strategist.update(g);assert.equal(relief.id,'spaced-training');assert.equal(relief.formation,'arc');g.maestro.diretor.receive({type:'analysis',value:{confidence:1,projectileDifficulty:.8}});g.maestro.apply(g.maestro.diretor.update(g,relief));assert.equal(g.agentPolicy.formation,'arc');assert.ok(g.agentPolicy.spawnScale>1);g.enemies=[];g.spawnFormation(0,2);assert.ok(g.enemies.every(e=>e.weapon==='bolt'&&e.movement==='orbit'));
});
test('Inventor cria combinações válidas e diferenças funcionais de armas e movimentação',()=>{
 const g=new Game({stage:3});g.resize(1000,700);safe(g);for(let i=0;i<30;i++)g.maestro.inventor.update(g,g.maestro.observador.analysis,g.maestro.memoria.current);const variants=g.maestro.inventor.catalog;assert.ok(variants.length<=LIMITS.catalog);assert.ok(variants.every(validVariant));assert.ok(new Set(variants.map(v=>v.weapon)).size>=3);assert.ok(new Set(variants.map(v=>v.movement)).size>=3);
 for(const weapon of ['bolt','fan','missile','grenade']){const e=g.spawnEnemy('scout',g.player.x+250,g.player.y);Object.assign(e,{weapon,warning:0,fire:0,speed:0,variant:{...e.variant,weapon,cooldown:3,burst:1}});g.hostile=[];g.bombs=[];g.update(1/60);if(weapon==='grenade')assert.ok(g.bombs.some(b=>b.vx!==0||b.vy!==0));else assert.ok(g.hostile.some(b=>b.kind===(weapon==='missile'?'missile':'bullet')));g.enemies=[];}
 const a=g.spawnEnemy('scout',220,-50),b=g.spawnEnemy('scout',220,50);Object.assign(a,{movement:'pursuit',warning:0,fire:999});Object.assign(b,{movement:'orbit',warning:0,fire:999});g.update(1/60);assert.notEqual(a.vy,b.vy);
});
test('Memória persiste por piloto, considera o histórico e registra resultado uma única vez',()=>{
 const disk=storage(),mem=new Memoria({storage:disk,legacy:{cores:30,upgrades:{hull:1}}});const g=new Game({memory:mem,random:seeded(3)});safe(g);for(let i=0;i<40;i++){const e=g.spawnEnemy('scout',300+i,0);e.warning=0;g.damageEnemy(e,10000);}g.cores=40;g.player.invul=0;g.player.reserveUsed=true;g.hurt(999);assert.equal(mem.current.history.length,1);assert.equal(g.maestro.finish('dead'),false);assert.equal(mem.current.rewards.coresEarned,40);assert.equal(mem.current.enemyEvolution.scout.level,1);mem.inventory({cores:40,upgrades:{hull:2}});mem.flush();
 const reloaded=new Memoria({storage:disk});assert.equal(reloaded.current.history[0].kills,40);assert.equal(reloaded.inventory().cores,40);assert.equal(reloaded.inventory().upgrades.hull,2);const next=new Game({memory:reloaded});assert.ok(next.maestro.observador.history);const veteran=next.spawnEnemy('scout',0,-300);assert.equal(veteran.lineage,1);assert.equal(veteran.variant.rank,1);
 const oldId=reloaded.current.id,newId=reloaded.create('Dani');assert.notEqual(newId,oldId);assert.equal(reloaded.current.history.length,0);assert.equal(reloaded.inventory().cores,0);reloaded.select(oldId);assert.equal(reloaded.current.history.length,1);assert.ok(disk.values.has(MEMORY_KEY));
});
test('dados locais inválidos e armazenamento bloqueado não interrompem o jogo',()=>{
 const disk=storage();disk.setItem(MEMORY_KEY,JSON.stringify({version:1,active:'pilot-1',serial:'oops',profiles:{'pilot-1':'broken'}}));const m=new Memoria({storage:disk});assert.equal(m.current.name,'Piloto 1');const blocked=new Memoria({storage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}}});const g=new Game({memory:blocked});safe(g);step(g,5);assert.equal(g.state,'playing');assert.equal(blocked.available,false);const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');Object.defineProperty(globalThis,'localStorage',{get(){throw Error('access blocked');},configurable:true});try{const fallback=new Game();assert.equal(fallback.state,'playing');assert.equal(fallback.maestro.memoria.available,false);}finally{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;}
});
test('energia amarela precisa ser coletada, enche incrementalmente e só então ativa seis segundos',()=>{
 const g=new Game();safe(g);assert.equal(g.activateOverload(),false);for(let i=0;i<4;i++){g.pickups.push({x:g.player.x,y:g.player.y,type:'capacitor',value:25,r:8,life:10});g.update(1/60);assert.equal(g.capacitorCharge,i<3?(i+1)*25:0);assert.equal(g.player.overloadTime,i<3?0:6);}assert.equal(g.overloadsUsed,1);step(g,6);assert.equal(g.player.overloadTime,0);assert.equal(g.activateOverload(),false);
});
test('granadas flutuam, um tiro inicia aviso, o intervalo permite escapar e a explosão afeta inimigos',()=>{
 const g=new Game();safe(g);g.fireTimer=999;const bomb={x:0,y:-70,vx:20,vy:0,r:92,bodyR:9,fuse:8,total:8,primed:false,damage:28};g.bombs.push(bomb);g.update(.04);assert.ok(bomb.x>0);assert.equal(bomb.primed,false);g.bullets.push({x:bomb.x,y:bomb.y+20,vx:0,vy:-1000,r:2,life:1,damage:17});g.update(.04);assert.equal(bomb.primed,true);assert.ok(bomb.fuse>.75);assert.equal(primeGrenade(g,bomb),false);g.player.x=250;const e=g.spawnEnemy('scout',bomb.x+20,bomb.y);e.warning=0;e.speed=0;e.hp=50;g.player.invul=0;step(g,1);assert.equal(g.player.hp,78);assert.ok(e.dead);assert.equal(g.bombs.length,0);
});
test('inimigos e Vórtex se afastam de cascos e asteroides; contato não causa dano de colisão',()=>{
 const g=new Game({progression:{xp:42,flightTime:110}});safe(g);const e=g.spawnEnemy('scout',3,-8);e.warning=0;e.fire=999;const ally=g.escorts[0];g.asteroids=[{x:30,y:-20,r:25}];g.player.invul=0;g.update(1/60);assert.equal(g.player.hp,78);assert.ok(Math.hypot(e.x-g.player.x,e.y-g.player.y)>e.r+g.player.r);assert.ok(Math.hypot(ally.x-e.x,ally.y-e.y)>ally.r+e.r);assert.ok(ally.hp>0);
});
test('Vórtex sofre dano, sacrifica integridade, retorna à nave e reconstrói de forma explicada',()=>{
 const g=new Game({progression:{xp:42,flightTime:110}});safe(g);const ally=g.escorts[0];ally.x=g.player.x+200;ally.update(.04,g);assert.equal(ally.status,'RETORNANDO');ally.x=g.player.x+35;ally.y=g.player.y;ally.cooldown=0;ally.invul=0;assert.equal(ally.protect(g,30),true);assert.equal(ally.hp,50);ally.invul=0;ally.hurt(999,g);assert.equal(ally.hp,0);assert.equal(ally.rebuild,22);assert.ok(g.drain().some(e=>e.type==='escortLost'));step(g,22.1);assert.equal(ally.hp,ally.maxHp);
});
test('setores avançam ao cumprir a meta; não há avanço só por tempo; encontro antecipado com comandante sem encerrar a campanha',()=>{
 const g=new Game();safe(g);g.stageKills=g.sector.goal-1;step(g,2);assert.equal(g.state,'playing');g.stageKills++;step(g,.02);assert.equal(g.state,'playing');assert.equal(g.stage,1);const maestro=g.maestro;assert.equal(g.perks.fire,0);assert.equal(g.maestro,maestro);g.stageKills=0;g.spawnTimer=999;g.fireTimer=999;g.player.invul=9999;step(g,100);assert.equal(g.state,'playing');assert.equal(g.stage,1);assert.ok(g.boss&&!g.boss.final);
});
test('simulação de combate mantém orçamento de agentes e entidades limitado por seis minutos',()=>{
 const g=new Game({mode:'endless',random:seeded(891),progression:{xp:1000,flightTime:1200}});g.player.invul=9999;const start=performance.now();for(let i=0;i<360*60;i++){g.setSteer(Math.sin(i/300)*.7);if(i%400===0)g.pulse();g.update(1/60);g.drain();}const elapsed=performance.now()-start;const snap=g.maestro.snapshot();assert.ok(g.enemies.length<=24);assert.ok(g.bombs.length<=20);assert.ok(g.hostile.length<=160);assert.ok(snap.variants.length<=24);assert.ok(snap.trace.length<=64);assert.equal(snap.updates.observador,720);assert.equal(snap.updates.estrategista,180);assert.ok(g.maestro.memoria.writes<=80);assert.ok(Number.isFinite(g.player.x));console.log(`Simulation: 21600 frames in ${Math.round(elapsed)} ms (${(elapsed/21600).toFixed(3)} ms/frame), no rendering; mobile hardware still requires field testing.`);
});
