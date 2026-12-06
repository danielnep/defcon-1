import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {FLEET,normalizeFleet} from '../dist/fleet.mjs';
import {Memoria} from '../agents/memoria/index.mjs';
import {updateBeams} from '../dist/boss.mjs';
const step=(g,s)=>{for(let i=0;i<Math.ceil(s*60);i++)g.update(1/60);};
const quiet=options=>{const g=new Game({random:()=>.5,...options});g.spawnTimer=999;g.fireTimer=999;return g;};
const disk=()=>{const values=new Map();return {getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};};
test('todas as naves começam no nível 1 e têm armas e escudos diferentes',()=>{
 const volleys=[];for(const spec of FLEET){const g=quiet({ship:spec.id});assert.equal(g.progression.levels.weapon,1);assert.equal(g.player.maxShield,spec.shield);assert.equal(g.player.maxHp,78);g.fireTimer=0;const e=g.spawnEnemy('tank',0,-230);e.warning=0;e.speed=0;g.update(1/60);volleys.push(g.bullets.map(s=>[s.vx,s.damage,s.pierces]));assert.ok(g.bullets.length>0);}assert.equal(new Set(volleys.map(v=>JSON.stringify(v))).size,4);
});
test('a lança atravessa dois alvos, não repete dano no mesmo casco e exige mira frontal',()=>{
 const g=quiet({ship:'lancer'}),a=g.spawnEnemy('tank',0,-90),b=g.spawnEnemy('tank',0,-180);for(const e of [a,b]){e.warning=0;e.speed=0;e.fire=999;e.hp=e.maxHp=500;}g.bullets.push({x:0,y:0,vx:0,vy:-5000,r:3,life:1,damage:35,pierces:1,hitIds:[]});g.update(.04);assert.equal(a.hp,465);assert.equal(b.hp,465);assert.equal(g.bullets.length,0);g.fireTimer=0;a.x=300;a.y=g.player.y;b.x=-300;b.y=g.player.y;g.update(.04);assert.equal(g.bullets.length,0);
});
test('escudo baixo e vazio avisam uma vez e deixam uma célula física alcançável',()=>{
 const g=quiet();g.drain();g.player.invul=0;g.hurt(85);assert.equal(g.player.hp,78);assert.equal(g.player.shield,25);let events=g.drain();assert.equal(events.filter(e=>e.type==='shieldLow').length,1);const cell=g.pickups.find(p=>p.type==='guard');assert.ok(cell);assert.ok(Math.hypot(cell.x-g.player.x,cell.y-g.player.y)<=430);g.player.invul=0;g.hurt(25);assert.equal(g.player.shield,0);assert.equal(g.player.hp,78);assert.equal(g.drain().filter(e=>e.type==='shieldEmpty').length,1);g.rewards.update(.01,g);assert.equal(g.drain().filter(e=>e.type==='shieldEmpty').length,0);
 g.pickups=[];g.player.invul=99;g.rewards.nextShieldAt=999;step(g,6);assert.equal(g.player.shield,0);g.pickups.push({x:g.player.x,y:g.player.y,type:'guard',value:88,r:10,life:10});g.update(1/60);assert.equal(g.player.shield,88);assert.equal(g.player.shieldWarning,0);
});
test('campo parcial estabiliza após silêncio e pausa congela a estabilização',()=>{
 const g=quiet();g.player.invul=0;g.hurt(50);g.player.invul=999;g.rewards.nextSalvageAt=999;g.pickups=[];g.rewards.nextShieldAt=999;step(g,4);assert.equal(g.player.shield,60);step(g,1);assert.ok(g.player.shield>62);g.pause();const shield=g.player.shield;step(g,10);assert.equal(g.player.shield,shield);
});
test('sem escudo um tiro tira integridade significativa e ainda deixa chance de fugir',()=>{
 const g=quiet();g.player.shield=0;g.player.invul=0;g.hurt(14);assert.equal(g.player.hp,55);assert.equal(g.state,'playing');assert.equal(g.dash(),true);const hp=g.player.hp;g.hurt(30);assert.equal(g.player.hp,hp);
});
test('plasma surge sem abates, pode ser coletado e não é creditado duas vezes',()=>{
 const g=quiet();g.player.invul=999;step(g,9);assert.equal(g.kills,0);assert.ok(g.cores>0);const wallet=g.cores;g.pickups=[];g.rewards.nextSalvageAt=999;step(g,1);assert.equal(g.cores,wallet);
});
test('portais surgem na tela e salvamento além da borda em retrato e paisagem',()=>{
 for(const [w,h]of [[360,740],[430,820],[820,430]]){const g=quiet();g.resize(w,h);for(let i=0;i<16;i++){g.player.angle=i*Math.PI/8;const e=g.spawnEnemy('scout');const x=e.x-g.player.x+w*.5,y=e.y-g.player.y+h*.56;assert.ok(x>10&&x<w-10&&y>10&&y<h-10);}g.rewards.salvage(g);const e=g.pickups.find(l=>l.type==='core'),x=e.x-g.player.x+w*.5,y=e.y-g.player.y+h*.56;assert.ok(x<0||x>w||y<0||y>h);}
});
test('eliminação por nível conta comportamento superior e chefe sem duplicar',()=>{
 const g=quiet();g.stage=2;for(const type of ['scout','gunner','tank']){const e=g.spawnEnemy(type,200,0);e.warning=0;g.damageEnemy(e,999);g.damageEnemy(e,999);}assert.deepEqual(g.killsByTier,{1:1,2:1,3:1});g.spawnBoss(false);g.boss.warning=0;g.damageBoss(10000);g.damageBoss(10000);assert.equal(g.state,'playing');assert.equal(g.kills,4);assert.equal(g.killsByTier[3],2);assert.ok(g.pickups.some(p=>p.type==='guard'));
});
test('comandante aparece no infinito e usa torres direcionadas, mísseis e laser',()=>{
 const g=quiet({mode:'endless'});g.time=70;g.player.invul=999;g.update(.01);assert.ok(g.boss&&!g.boss.final);const b=g.boss;b.warning=0;b.x=100;b.y=g.player.y-230;b.fire=b.missile=b.laser=0;const hullHeading=b.angle;g.update(.01);assert.ok(Math.abs(b.angle-hullHeading)<=.0083);assert.ok(b.turretAngle>0);assert.ok(g.hostile.some(s=>s.kind==='missile'));assert.equal(g.beams.length,1);const beam=g.beams[0],expected=Math.atan2(g.player.y-beam.y,g.player.x-beam.x);assert.ok(Math.abs(beam.angle-expected)<.001);assert.ok(beam.warning>=1);assert.equal(g.player.shield,g.player.maxShield);
});
test('laser trava a trajetória, respeita o aviso, atinge só uma vez e permite esquiva',()=>{
 const g=quiet();g.player.invul=0;g.beams=[{x:0,y:-150,angle:Math.PI/2,length:500,width:7,warning:1.05,life:1.41,hit:false}];for(let i=0;i<50;i++)updateBeams(g,.02);assert.equal(g.player.shield,110);updateBeams(g,.06);assert.equal(g.player.shield,80);g.player.invul=0;updateBeams(g,.1);assert.equal(g.player.shield,80);
 const h=quiet();h.player.invul=0;h.beams=[{x:0,y:-150,angle:Math.PI/2,length:500,width:7,warning:1.05,life:1.41,hit:false}];h.player.x=80;updateBeams(h,1.1);assert.equal(h.player.shield,110);assert.equal(h.beams[0].angle,Math.PI/2);
});
test('compras antigas migram para Vanguarda; frota, escolha e recordes persistem por piloto',()=>{
 const storage=disk(),m=new Memoria({storage,legacy:{cores:40,upgrades:{cannon:2,hull:1},records:{}}});let inv=normalizeFleet(m.inventory());assert.equal(inv.fleet.vanguard.cannon,2);assert.equal(inv.fleet.lancer.cannon,0);inv.fleet.lancer.pulse=1;inv.selectedShip='lancer';inv.upgrades={...inv.fleet.lancer};inv.killRecords={total:80,1:65,2:12,3:3};m.inventory(inv);m.flush();const second=new Memoria({storage});assert.equal(second.inventory().selectedShip,'lancer');assert.equal(second.inventory().fleet.lancer.pulse,1);assert.equal(second.inventory().fleet.vanguard.cannon,2);assert.equal(second.inventory().killRecords[3],3);second.create('Dani');assert.equal(second.inventory().cores,0);assert.equal(second.inventory().killRecords.total,0);
});
test('Observador considera pressão de projéteis mesmo enquanto o escudo preserva o casco',()=>{
 const g=quiet();g.player.invul=0;g.hurt(40,'missile');step(g,.6);const a=g.maestro.observador.analysis;assert.equal(a.damage,0);assert.equal(a.shieldDamage,40);assert.equal(a.shieldHits,1);assert.ok(a.projectileDifficulty>0);assert.equal(a.missileDifficulty,true);
});

test('célula emergencial pede uma manobra; seguir reto não repõe automaticamente o campo quebrado',()=>{const g=quiet();g.player.shield=0;g.player.invul=999;g.rewards.nextSalvageAt=999;g.rewards.shieldSupply(g,true);const cell=g.pickups.find(p=>p.type==='guard');assert.ok(cell);assert.ok(Math.hypot(cell.x-g.player.x,cell.y-g.player.y)>180);step(g,2);assert.equal(g.player.shield,0);assert.ok(g.pickups.includes(cell));g.player.x=cell.x;g.player.y=cell.y;g.update(1/60);assert.ok(g.player.shield>0);});
test('o comandante mantém distância de combate enquanto a nave avança',()=>{const g=quiet();g.player.invul=999;g.spawnBoss(false);g.boss.warning=0;const b=g.boss;step(g,9);if(g.boss)assert.ok(Math.hypot(b.x-g.player.x,b.y-g.player.y)<450);});
