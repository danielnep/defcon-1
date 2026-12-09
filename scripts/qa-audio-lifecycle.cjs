const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2],'dist'),out=path.resolve(process.argv[3]),candidate=process.argv[4]==='candidate';fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
try{for(const viewport of [{width:430,height:820},{width:1280,height:720}]){
 const mobile=viewport.width<500,ctx=await b.newContext({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(mobile?'mobile':'desktop'));
 await p.evaluate(async()=>{const {GameAudio}=await import('/audio.mjs');const music=GameAudio.prototype.music;GameAudio.prototype.music=function(...args){window.audioQA=this;window.gameQA=args[0];return music.apply(this,args);};});
 await p.locator('#start').click();if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').click();await p.waitForFunction(()=>window.gameQA?.state==='playing'&&window.audioQA?.ctx?.state==='running'&&audioQA.nodes>0);
 const runs=[];
 for(let i=0;i<3;i++){
  await p.waitForFunction(()=>gameQA?.state==='playing'&&audioQA.run===gameQA&&audioQA.nodes>0);
  await p.evaluate(()=>{window.oldGameQA=gameQA;window.oldScoreQA=audioQA.voices?[...audioQA.voices].filter(v=>v.output===audioQA.scoreBus):[];gameQA.player.invul=999;});
  await p.locator('#pause').click();await p.waitForFunction(()=>gameQA?.state==='paused');
  const paused=await p.evaluate(()=>audioQA.run===oldGameQA);assert.ok(paused);
  await p.locator('#exit').click();await p.waitForFunction(()=>!gameQA);
  await p.waitForTimeout(250);
  const report=await p.evaluate(()=>({retained:audioQA.run===oldGameQA,scoreRetained:audioQA.scoreGame===oldGameQA,oldScore:oldScoreQA.length,remaining:oldScoreQA.filter(v=>audioQA.voices?.has(v)).length,nodes:audioQA.nodes,front:audioQA.frontScene,context:audioQA.ctx.state}));
  if(candidate){assert.equal(report.retained,false);assert.equal(report.scoreRetained,false);assert.equal(report.remaining,0);assert.ok(report.oldScore>0);}
  else{assert.equal(report.retained,true);assert.equal(report.scoreRetained,true);}
  runs.push(report);await p.locator('#start').click();if(await p.locator('#resume-run').isVisible())await p.locator('#resume-run').click();if(await p.locator('#flight-engage').isVisible())await p.locator('#flight-engage').click();
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({viewport,runs,errors}));fs.writeFileSync(path.join(out,viewport.width+'.json'),JSON.stringify({viewport,runs,errors},null,2));await ctx.close();
}}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
