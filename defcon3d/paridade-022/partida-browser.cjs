const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
const p=await browser.newPage({viewport:process.env.QA_PORTRAIT?{width:390,height:720}:{width:800,height:360},isMobile:true,hasTouch:true});const err=[];
p.on('pageerror',e=>err.push(e.message));
if(process.env.QA_BOSS_FIXTURE)await p.addInitScript(()=>localStorage.setItem('defcon1-reform-campaign-v1',JSON.stringify({version:2,wave:7,rank:5,count:12,phase:'alert',ship:'vanguard',difficulty:'cadet',reserve:false,reserveUsed:false,kills:61,score:5000,hp:100,shield:110,perRank:[4,5,13,8,19,12]})));
await p.goto((process.env.QA_URL||'http://127.0.0.1:4404/')+'?qa=1&layout=mobile');await p.locator('#start').tap();if(await p.locator('#resume-run').isVisible())await p.locator('#resume-run').tap();
if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').tap();
await p.waitForFunction(()=>readCockpitQA().time>.2);
let axis='',last='',brake=true,launchNotice=false,hadShield=false,hadOpen=false,close=0;
await p.keyboard.down('ArrowDown');
for(let n=0;n<4200;n++){
 const t=await p.evaluate(()=>readCockpitQA());
 const key=JSON.stringify({wave:t.escalation?.wave,kills:t.kills,boss:!!t.boss,failure:t.missionFailure,playing:t.playing});
 if(last!==key){console.log(key);last=key;}
 if(!t.playing||err.length)break;
 const all=[...t.enemies,...(t.boss?[t.boss]:[])].filter(e=>e.warning<=0&&e.hp>0);
 all.sort((a,b)=>Math.hypot(a.x-t.px,a.y-t.py)-Math.hypot(b.x-t.px,b.y-t.py));
 const dock=t.dock,range=dock?Math.hypot(t.px-dock.x,t.py-dock.y):0;
 const aim=(!t.boss&&dock&&range>740)?dock:all[0];let next='';
 const shouldBrake=!!aim&&Math.hypot(aim.x-t.px,aim.y-t.py)<210;
 if(shouldBrake!==brake){brake=shouldBrake;if(brake)await p.keyboard.down('ArrowDown');else await p.keyboard.up('ArrowDown');}
 if(await p.locator('#mission-card-title').isVisible()&&/Nave-mãe a caminho/i.test(await p.locator('#mission-card-title').textContent()))launchNotice=true;
 if(t.boss?.guard>0)hadShield=true;if(hadShield&&t.boss?.guard===0)hadOpen=true;
 if(n%40===0&&aim&&Math.hypot(aim.x-t.px,aim.y-t.py)<170)await p.keyboard.press('KeyE');
 if(hadOpen&&process.env.QA_BOSS_FIXTURE){close++;if(close>40)break;}
 if(aim){const a=Math.atan2(aim.y-t.py,aim.x-t.px)-t.angle,d=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(d)>.10)next=d<0?'ArrowLeft':'ArrowRight';}
 if(next!==axis){if(axis)await p.keyboard.up(axis);if(next)await p.keyboard.down(next);axis=next;}
 await p.waitForTimeout(73);
}
console.log('FINAL',JSON.stringify(await p.evaluate(()=>readCockpitQA())),JSON.stringify(err),JSON.stringify({launchNotice,hadShield,hadOpen}));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
