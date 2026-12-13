const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:process.env.QA_PORTRAIT?390:800,height:process.env.QA_PORTRAIT?720:360},isMobile:true,hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(process.env.QA_URL+'?qa=1&layout=mobile');
const revision=await p.locator('meta[name=defcon-revision]').getAttribute('content');assert.equal(revision,process.env.QA_REV);
await p.locator('#start').tap();if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').tap();
await p.locator('#tactical-toggle').tap();await p.locator('#wing-guard').tap();await p.locator('#wing-guard').tap();
const before=await p.locator('#wing-balance').getAttribute('aria-valuetext');assert.match(before,/70% defesa/);
await p.locator('#tactical-toggle').tap();await p.locator('#pause').tap();await p.waitForFunction(()=>document.querySelector('#modal').dataset.kind==='pause');await p.reload();
await p.locator('#start').tap();await p.locator('#resume-run').tap();if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').tap();await p.locator('#tactical-toggle').tap();
const after=await p.locator('#wing-balance').getAttribute('aria-valuetext');assert.deepEqual(errors,[]);
console.log('ALLOCATION',JSON.stringify({revision,before,after,width:process.env.QA_PORTRAIT?390:800,errors}));
if(process.env.QA_CAPTURE)await p.screenshot({path:process.env.QA_CAPTURE});
if(process.env.QA_BEFORE)assert.match(after,/50% defesa/);else assert.equal(after,before,'A divisão da ala mudou ao retomar');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
