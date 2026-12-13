const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
for(const viewport of [{width:800,height:360},{width:390,height:720}]){
const p=await b.newPage({viewport,isMobile:true,hasTouch:true}),errors=[];p.on('pageerror',x=>errors.push(x.message));
await p.goto(process.env.QA_URL+'?qa=1&layout=mobile');await p.locator('#splash').waitFor({state:'hidden'});
assert.equal(await p.locator('meta[name=defcon-revision]').getAttribute('content'),process.env.QA_REV);
await p.locator('#start').tap();if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').tap();await p.locator('#tactical-toggle').tap();
const main=await p.locator('#reform-rank').textContent(),panel=await p.locator('#battle-wave').textContent();
await p.locator('#battle-readout').waitFor({state:'visible'});
assert.match(main,/ONDA 1\/8.*\/4/);assert.match(panel,process.env.QA_AFTER?/\/ 4$/:/\/ 6$/);assert.deepEqual(errors,[]);
await p.screenshot({path:path.join(process.env.QA_DIR,'onda-'+viewport.width+'.png')});
console.log(JSON.stringify({viewport,main,panel,errors,fixture:false}));await p.close();
}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
