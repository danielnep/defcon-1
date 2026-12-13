const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
for(const viewport of [{width:800,height:360},{width:390,height:720}]){
const c=await b.newContext({viewport,isMobile:true,hasTouch:true});const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(process.env.QA_URL);
const hangar=p.locator('#hangar');
await p.locator('#splash').waitFor({state:'hidden'});assert.equal(await p.locator('meta[name=defcon-revision]').getAttribute('content'),process.env.QA_REV);await hangar.tap();
const all=p.locator('[data-hull-frame]');assert.equal(await all.count(),12);
const options=await all.evaluateAll(nodes=>nodes.map(n=>[n.getAttribute('data-hull-frame'),n.textContent.trim()]));
const fleet=await p.locator('[data-ship]').count();
const stats=await p.locator(".ship-stats").evaluate(el=>el.innerHTML);const wallet=await p.locator(".balance").textContent();
const diag=[];for(const [id,label] of options.slice(2)){
 const button=p.locator('[data-hull-frame="'+id+'"]');await button.tap();await p.waitForFunction(n=>document.getElementById('hull-rack-choice')?.textContent===n,label);
 assert.equal(await button.getAttribute('aria-pressed'),'true');
 const geometry=await p.locator('#hangar-preview').evaluate(el=>{const b=el.getBoundingClientRect();return {y:Math.round(b.y),h:Math.round(b.height),visible:b.bottom>0&&b.top<innerHeight,label:el.getAttribute('aria-label')};});assert.match(geometry.label,new RegExp(label));diag.push({id,...geometry});
 if(process.env.QA_AFTER){assert(geometry.visible);assert(geometry.y>=0&&geometry.y+geometry.h<=viewport.height);assert.equal(await p.evaluate(()=>document.activeElement.id),'hangar-preview');}
 if(id==='vanguarda'||id==='zefero')await p.screenshot({path:path.join(process.env.QA_DIR,id+'-'+viewport.width+(process.env.QA_AFTER?'-depois':'')+'.png')});
 if(process.env.QA_AFTER){await p.locator('#compare-hulls').tap();assert.equal(await p.evaluate(()=>document.activeElement?.dataset.hullFrame),id);}
}
assert.equal(await p.locator('.ship-stats').evaluate(el=>el.innerHTML),stats);assert.equal(await p.locator('.balance').textContent(),wallet);
await p.reload();await p.locator('#splash').waitFor({state:'hidden'});await hangar.tap();assert.equal(await p.locator('#hull-rack-choice').textContent(),'Zéfiro');
assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,fleet,count:diag.length,diag,retained:'Zéfiro',errors}));await c.close();
}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
