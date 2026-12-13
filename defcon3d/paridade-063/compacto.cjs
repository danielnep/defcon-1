const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader']});try{
 for(const mode of ['campaign','flight']){
 const p=await b.newPage({viewport:{width:568,height:320},isMobile:true,hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(process.env.QA_URL+'?qa=1&layout=mobile');
 assert.equal(await p.locator('meta[name=defcon-revision]').getAttribute('content'),process.env.QA_REV);
 await p.locator('#splash').waitFor({state:'hidden'});await p.locator('#'+mode+'-mode').tap();await p.locator('#start').tap();if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').tap();
 const meter=p.locator('#earth-integrity');if(mode==='campaign'){await meter.waitFor();assert.equal(await p.locator('#earth-integrity-number').textContent(),'3 / 3');}else assert.equal(await meter.isVisible(),false);
 const q=await p.evaluate(()=>{const r=id=>{const el=document.getElementById(id),s=el.getBoundingClientRect();return el.hidden||!s.width||!s.height?null:[s.left,s.top,s.right,s.bottom];};return {terra:r('earth-integrity'),base:r('station-integrity'),alert:r('operational-alert'),pause:r('pause'),tactical:r('tactical-toggle'),radar:r('orbital-minimap')};});
 if(q.terra){const cross=(a,d)=>d&&a[0]<d[2]&&d[0]<a[2]&&a[1]<d[3]&&d[1]<a[3];assert(q.terra[0]>=0&&q.terra[1]>=0&&q.terra[2]<=568&&q.terra[3]<=320);for(const k of ['base','alert','pause','tactical'])assert(!cross(q.terra,q[k]),k+' sobreposto');}
 assert.deepEqual(errors,[]);console.log(JSON.stringify({mode,q,errors}));await p.screenshot({path:path.join(process.env.QA_DIR,'compacto-'+mode+'.png')});await p.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
