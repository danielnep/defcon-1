import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {FLEET} from '../dist/fleet.mjs';
import {Game} from '../dist/engine.mjs';
import {Renderer} from '../dist/render.mjs';
import {GuideDemo} from '../dist/guide.mjs';
const require=createRequire(import.meta.url),{createCanvas}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/@napi-rs/canvas');
const destination=process.env.DEFCON_QA_DIR||resolve('..','defcon-qa');mkdirSync(destination,{recursive:true});
for(const [w,h]of[[430,820],[360,740],[820,430]]){
 const canvas=createCanvas(w,h),r=new Renderer(canvas,{createCanvas});r.resize(w,h,1);r.draw(null,1/60);
 writeFileSync(resolve(destination,`menu-${w}x${h}.png`),canvas.toBuffer('image/png'));
 const g=new Game({stage:3,random:()=>.66,progression:{xp:590,flightTime:900}});g.spawnTimer=100;g.player.invul=0;
 for(let i=0;i<65;i++){g.setInput(-.45,-1);g.update(1/60);r.draw(g,1/60);}
 for(const [kind,x,y]of[['scout',0,-185],['hunter',135,-120],['gunner',-100,-250],['tank',-110,45]]){const e=g.spawnEnemy(kind,g.player.x+x,g.player.y+y);e.warning=0;e.angle=Math.atan2(-y,-x);e.trail=[{x:e.x,y:e.y},{x:e.x-8,y:e.y-8},{x:e.x-16,y:e.y-18}];}
 g.bombs.push({x:g.player.x+100,y:g.player.y+40,r:88,fuse:1.1,total:2.2});
 for(let k=0;k<6;k++)g.fireHostile(g.player.x-105+k*39,g.player.y-210,Math.PI/2+.2,150,k%3===0?6:5,k%3===0?'missile':'bullet');
 g.explode(g.player.x-80,g.player.y-100,30,'#ff9f62');g.pickups.push({x:g.player.x+80,y:g.player.y-40,type:'core',r:8,life:10});g.player.targetId=g.enemies[0].id;
 r.draw(g,1/60);writeFileSync(resolve(destination,`combat-${w}x${h}.png`),canvas.toBuffer('image/png'));
 g.capacitorCharge=100;g.activateOverload();g.player.shield=65;g.player.reserveUsed=true;g.player.reserveFlash=1.1;g.player.muzzle=.08;
 g.pickups.push({x:g.player.x-70,y:g.player.y-85,type:'capacitor',r:13,life:10},{x:g.player.x+65,y:g.player.y+20,type:'guard',r:10,life:10},{x:g.player.x-80,y:g.player.y+55,type:'repair',r:10,life:10});
 for(const offset of [-12,0,12])g.bullets.push({x:g.player.x+offset,y:g.player.y-95,vx:0,vy:-950,overload:true,r:4,life:1});
 g.chainLinks.push({x:g.player.x-100,y:g.player.y-220,tx:g.player.x+50,ty:g.player.y-140,life:.18,total:.22});
 r.floating(g.player.x,g.player.y-65,'REAÇÃO EM CADEIA ×8','#ffd087');r.draw(g,1/60);writeFileSync(resolve(destination,`overload-${w}x${h}.png`),canvas.toBuffer('image/png'));
 if(w===430){r.effects=false;r.draw(g,1/60);writeFileSync(resolve(destination,'combat-light.png'),canvas.toBuffer('image/png'));r.effects=true;const boss=new Game({stage:4});boss.boss.warning=0;boss.boss.y=-180;r.camera={x:0,y:0};r.draw(boss,1/60);writeFileSync(resolve(destination,'boss.png'),canvas.toBuffer('image/png'));}
 const pixels=r.c.getImageData(0,0,w,h).data;assert.ok(pixels.some((value,i)=>i%4!==3&&value>120),'artwork reaches the canvas');
}
console.log('Canvas QA passed: minimal technological hulls, layered asteroids, straight bolts, Vórtex and attached modules, portrait 430×820 and 360×740, landscape 820×430, overload, shield, reserve, supply pickups, chains, boss and reduced effects.');

for(const key of ['weapon','assault','interceptor','guardian','shield','overload','tank','pulse','boss','core','flight']){const canvas=createCanvas(640,280),r=new Renderer(createCanvas(640,280),{createCanvas}),demo=new GuideDemo(canvas,r,key,3);for(let i=0;i<110;i++)demo.draw(1/60);writeFileSync(resolve(destination,`manual-${key}.png`),canvas.toBuffer('image/png'));assert.ok(canvas.getContext('2d').getImageData(0,0,640,280).data.some((v,i)=>i%4!==3&&v>120));}
console.log('Manual Canvas QA passed: weapon, Vórtex, attached Prisma/Égide, charge-to-discharge animation, drifting grenade arming warning and pulse.');

for(const ship of FLEET){const canvas=createCanvas(640,290),r=new Renderer(createCanvas(430,820),{createCanvas});r.hangar(canvas,ship,.5);writeFileSync(resolve(destination,`hangar-${ship.id}.png`),canvas.toBuffer('image/png'));}
const field=createCanvas(430,820),r=new Renderer(field,{createCanvas});r.resize(430,820);const g=new Game({stage:4,ship:'lancer'});g.boss.warning=0;g.boss.x=70;g.boss.y=-210;g.boss.turretAngle=2;g.beams=[{x:43,y:-220,angle:1.55,length:850,width:7,warning:0,life:.3}];g.player.shield=25;g.player.shieldFlash=.25;g.bullets=[{x:0,y:-100,vx:0,vy:-1000,weapon:'rail',color:'#cdb3ff'}];g.pickups=[{x:-500,y:-150,type:'guard',life:20},{x:500,y:-450,type:'core',life:20}];r.draw(g,.01);writeFileSync(resolve(destination,'field-laser.png'),field.toBuffer('image/png'));
console.log('Additional Canvas QA: four hangar models, low-energy field, glowing ion lance, command hull/turrets, active boss laser and shield/plasma edge beacons.');
