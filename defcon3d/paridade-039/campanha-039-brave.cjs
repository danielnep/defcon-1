const {chromium}=require('playwright');const fs=require('node:fs');const path=require('node:path');const http=require('node:http');const assert=require('node:assert/strict');
const root=process.env.DEFCON_RUNTIME;
const m={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const srv=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(u==='/'?'/index.html':u));if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.writeHead(200,{'Content-Type':m[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(f).pipe(res);});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
const p=await browser.newPage({viewport:process.env.QA_PORTRAIT?{width:390,height:720}:{width:800,height:360},isMobile:true,hasTouch:true});const err=[];
p.on('pageerror',e=>err.push(e.message));
await p.goto((process.env.QA_URL||'http://127.0.0.1:'+srv.address().port+'/')+'?qa=1&layout=mobile');await p.locator('#start').tap();if(await p.locator('#resume-run').isVisible())await p.locator('#resume-run').tap();
if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').tap();
await p.waitForFunction(()=>readCockpitQA().time>.2);
const revision=await p.locator('meta[name=defcon-revision]').getAttribute('content');assert.equal(revision,process.env.QA_REV);
await p.locator('#tactical-toggle').tap();
for(let j=0;j<2;j++){if(await p.locator('#wing-guard').isDisabled())break;await p.locator('#wing-guard').tap();}
const allocation=await p.locator('#wing-balance').getAttribute('aria-valuetext');assert.match(allocation,/70% defesa/);
await p.locator('#tactical-toggle').tap();console.log('GUARD',revision,allocation);
let previousRepair=-1,axis='',last='',brake=true,launchNotice=false,hadShield=false,hadOpen=false,close=0,recoveries=0,dockNotice=[],seen=new Set(),tactics=[],lastHp=null,newPhase=-1,lastPulse=-8;const deadline=Date.now()+220000;
await p.keyboard.down('ArrowDown');
for(let n=0;n<4200&&Date.now()<deadline;n++){
 const t=await p.evaluate(()=>readCockpitQA());
 const key=JSON.stringify({wave:t.escalation?.wave,kills:t.kills,boss:!!t.boss,failure:t.missionFailure,playing:t.playing});
 if(last!==key){console.log(key);last=key;}
 if(t.dock&&(t.dock.hp!==lastHp||t.escalation.wave!==newPhase)){lastHp=t.dock.hp;newPhase=t.escalation.wave;tactics.push({at:t.time,wave:t.escalation.wave+1,base:t.dock.hp,range:Math.round(Math.hypot(t.px-t.dock.x,t.py-t.dock.y)),hostile:t.stationThreatId,kills:t.kills,hull:t.hull});}
 if(t.repair&&t.repair.at!==previousRepair){previousRepair=t.repair.at;console.log('REPARO',JSON.stringify(t.repair));} if(!t.playing||err.length)break;
 if(t.waiting==='impact'){await p.keyboard.press('ArrowUp');recoveries++;}
 const local=await p.evaluate(()=>document.querySelector('#operational-alert')?.dataset.notice||'');
 if((local==='dock-critical'||local.endsWith(':base'))&&!seen.has(local)){seen.add(local);const info=await p.evaluate(()=>{const el=document.querySelector('#operational-alert'),r=el.getBoundingClientRect();return {text:el.textContent,box:[r.x,r.y,r.width,r.height],screen:[innerWidth,innerHeight],visible:!el.hidden};});dockNotice.push({info,at:t.time,hp:t.dock?.hp});console.log('BASE',JSON.stringify(dockNotice.at(-1)));await p.screenshot({path:path.join(process.env.QA_DIR,'base-'+(process.env.QA_PORTRAIT?'390':'800')+'.png')});}
 if(local.startsWith('next:7'))launchNotice=true;
 const all=[...t.enemies,...(t.boss?[t.boss]:[])].filter(e=>e.warning<=0&&e.hp>0);
 all.sort((a,b)=>Math.hypot(a.x-t.px,a.y-t.py)-Math.hypot(b.x-t.px,b.y-t.py));
 const dock=t.dock,range=dock?Math.hypot(t.px-dock.x,t.py-dock.y):0;
 if(dock&&!t.boss) all.sort((a,b)=>Math.hypot(a.x-dock.x,a.y-dock.y)-Math.hypot(b.x-dock.x,b.y-dock.y));
 const aim=(!t.boss&&dock&&range>530)?dock:all[0];let next='';
 const shouldBrake=!!aim&&Math.hypot(aim.x-t.px,aim.y-t.py)<210;
 if(shouldBrake!==brake){brake=shouldBrake;if(brake)await p.keyboard.down('ArrowDown');else await p.keyboard.up('ArrowDown');}
 if(await p.locator('#mission-card-title').isVisible()&&/Nave-mãe a caminho/i.test(await p.locator('#mission-card-title').textContent()))launchNotice=true;
 if(t.boss?.guard>0)hadShield=true;if(hadShield&&t.boss?.guard===0)hadOpen=true;
 if(aim&&t.time-lastPulse>5&&Math.hypot(aim.x-t.px,aim.y-t.py)<155){await p.keyboard.press('KeyE');lastPulse=t.time;}
 if(aim&&dock&&range>790&&t.boostCharge>=34&&t.dash===0&&Math.abs(Math.atan2(Math.sin(Math.atan2(dock.y-t.py,dock.x-t.px)-t.angle),Math.cos(Math.atan2(dock.y-t.py,dock.x-t.px)-t.angle)))<.16)await p.keyboard.press('Space');
 if(aim){const a=Math.atan2(aim.y-t.py,aim.x-t.px)-t.angle,d=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(d)>.10)next=d<0?'ArrowLeft':'ArrowRight';}
 if(next!==axis){if(axis)await p.keyboard.up(axis);if(next)await p.keyboard.down(next);axis=next;}
 await p.waitForTimeout(73);
}
console.log('FINAL',JSON.stringify(await p.evaluate(()=>readCockpitQA())),JSON.stringify(err),JSON.stringify({launchNotice,hadShield,hadOpen,recoveries,dockNotice,allocation,revision,tactics,fullOriginalStart:true}));
}finally{await browser.close();srv.close();}})().catch(e=>{console.error(e);process.exitCode=1});