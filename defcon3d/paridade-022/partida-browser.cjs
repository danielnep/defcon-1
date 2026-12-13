const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
const p=await browser.newPage({viewport:{width:800,height:360},isMobile:true,hasTouch:true});const err=[];
p.on('pageerror',e=>err.push(e.message));
await p.goto('http://127.0.0.1:4403/?qa=1&layout=mobile');await p.locator('#start').tap();
if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').tap();
await p.waitForFunction(()=>readCockpitQA().time>.2);
let axis='',last='';
await p.keyboard.down('ArrowDown');
for(let n=0;n<4200;n++){
 const t=await p.evaluate(()=>readCockpitQA());
 const key=JSON.stringify({wave:t.escalation?.wave,kills:t.kills,boss:!!t.boss,failure:t.missionFailure,playing:t.playing});
 if(last!==key){console.log(key);last=key;}
 if(!t.playing||err.length)break;
 const all=[...t.enemies,...(t.boss?[t.boss]:[])].filter(e=>e.warning<=0&&e.hp>0);
 all.sort((a,b)=>Math.hypot(a.x-t.px,a.y-t.py)-Math.hypot(b.x-t.px,b.y-t.py));
 const aim=all[0];let next='';
 if(aim){const a=Math.atan2(aim.y-t.py,aim.x-t.px)-t.angle,d=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(d)>.10)next=d<0?'ArrowLeft':'ArrowRight';}
 if(next!==axis){if(axis)await p.keyboard.up(axis);if(next)await p.keyboard.down(next);axis=next;}
 await p.waitForTimeout(73);
}
console.log('FINAL',JSON.stringify(await p.evaluate(()=>readCockpitQA())),JSON.stringify(err));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
