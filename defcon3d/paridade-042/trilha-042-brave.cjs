const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=process.env.DEFCON_RUNTIME,mt={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.ogg':'audio/ogg'};
const srv=http.createServer((req,res)=>{
 const uri=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+(uri.pathname==='/'?'/index.html':uri.pathname));
 if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':mt[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
 if(uri.pathname==='/app.mjs')return res.end(fs.readFileSync(f,'utf8')+`
   let analyser042,mode042=null;
   const mixUpdate042=audio.adaptive.update.bind(audio.adaptive);
   audio.adaptive.update=(context,bus,g,intense)=>mixUpdate042(context,bus,g,mode042??intense);
   window.mix042=(value)=>{if(!audio.ctx)return; if(!analyser042){analyser042=audio.ctx.createAnalyser();analyser042.fftSize=1024;audio.scoreBus.connect(analyser042);} if(value!==undefined)data.musicVolume=value;};
   window.music042=(x)=>{mode042=x};
   window.proof042=()=>{let rms=0;if(analyser042){const v=new Float32Array(analyser042.fftSize);analyser042.getFloatTimeDomainData(v);rms=Math.sqrt(v.reduce((q,n)=>q+n*n,0)/v.length);}
    return {ctx:audio.ctx?.state??null,tracks:audio.adaptive.buffers?.map(x=>x.duration)??[],gain:audio.adaptive.voices.map(x=>x.gain.gain.value),active:audio.adaptiveWasActive===true,intense:audio.adaptive.intense,offset:audio.adaptive.offset,rms,step:audio.step,score:audio.scoreBus?.gain.value??0,effects:audio.effectsBus?.gain.value??0,playing:game?.state==='playing'};};
 `);
 fs.createReadStream(f).pipe(res);
});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']});const url='http://127.0.0.1:'+srv.address().port+'/?qa=1&layout=mobile';
try{for(const viewport of [{width:800,height:360},{width:390,height:720}]){
 const c=await b.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[],downloads=[];
 p.on('pageerror',x=>errors.push(x.message));p.on('response',res=>{if(res.url().endsWith('.ogg'))downloads.push([res.url().split('/').at(-1),res.status()]);});
 await p.goto(url);await p.locator('#splash').waitFor({state:'hidden'});
 const read=()=>p.evaluate(()=>proof042());const before=await read();
 assert.equal(before.ctx,null);assert.equal(downloads.length,0);
 await p.locator('#start').tap();await p.locator('#flight-engage').tap();await p.waitForFunction(()=>proof042().active&&proof042().playing);
 await p.evaluate(()=>mix042());
 await p.waitForFunction(()=>proof042().rms>.001&&proof042().gain[0]>.48);
 const normal=await read();assert.equal(normal.tracks.length,2);assert(normal.tracks.every(t=>Math.abs(t-25.6)<.05));assert.equal(downloads.length,2);
 await p.evaluate(()=>music042(true));await p.waitForFunction(()=>proof042().intense&&proof042().gain[1]>.48&&proof042().gain[0]<.02);
 const climax=await read();assert(climax.rms>.001);
 await p.evaluate(()=>mix042(0));await p.waitForFunction(()=>proof042().score<.01&&proof042().rms<.001);
 const mute=await read();assert(mute.effects>.5);
 await p.evaluate(()=>mix042(80));await p.waitForFunction(()=>proof042().rms>.001);
 await p.locator('#pause').tap();await p.waitForFunction(()=>proof042().gain.length===0&&!proof042().playing);
 const paused=await read();assert(paused.offset>0);
 await p.locator('#continue').tap();await p.waitForFunction(()=>proof042().gain.length===2&&proof042().rms>.001);
 const resumed=await read();assert(Math.abs(paused.offset-resumed.offset)<.01);assert.deepEqual(errors,[]);
 await p.screenshot({path:path.join(process.env.QA_DIR,'trilha-em-jogo-'+viewport.width+'.png')});
 console.log(JSON.stringify({viewport,before,normal,climax,mute,paused,resumed,downloads,fixtureClimaxOnly:true,errors}));await c.close();
 }
 const c=await b.newContext({viewport:{width:800,height:360},serviceWorkers:'block'}),p=await c.newPage(),errors=[];
 p.on('pageerror',x=>errors.push(x.message));
 await p.route('**/*.ogg',r=>r.fulfill({status:404,body:'teste de indisponibilidade'}));
 await p.goto(url);await p.locator('#start').click();await p.locator('#flight-engage').click();
 await p.waitForFunction(()=>proof042().playing&&proof042().step>8);await p.evaluate(()=>mix042());await p.waitForFunction(()=>proof042().rms>.001);
 const fallback=await p.evaluate(()=>proof042());assert.equal(fallback.active,false);assert.equal(fallback.gain.length,0);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({fallback,errors}));await c.close();
}finally{await b.close();srv.close();}})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
