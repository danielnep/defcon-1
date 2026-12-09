const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.','dist'),candidate=process.argv[3]==='candidate',out=path.resolve(process.argv[4]||'evidence/browser');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const viewport of [{width:430,height:820},{width:1280,height:720}]){
 const mobile=viewport.width<500,c=await b.newContext({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.address().port+'/?layout='+(mobile?'mobile':'desktop'));
 await p.evaluate(async()=>{const {GameAudio}=await import('/audio.mjs'),init=GameAudio.prototype.init,music=GameAudio.prototype.music;GameAudio.prototype.init=function(...args){window.a=this;const result=init.apply(this,args);if(window.preparedAtInit===undefined)window.preparedAtInit=!!this.pulseShot;return result;};GameAudio.prototype.music=function(...args){window.g=args[0];return music.apply(this,args);};});
 await p.locator('#start').click();await p.waitForFunction(()=>window.g?.state==='playing'&&a.ctx?.state==='running');
 if(mobile)await p.locator('#flight-engage').tap();else await p.keyboard.press('ArrowUp');
 await p.waitForFunction(()=>g.flightAwaiting===null&&a.wasPlaying&&[...a.voices].some(v=>v.output===a.scoreBus));
 const reports=[];
 for(let i=0;i<3;i++){
  await p.evaluate(()=>{g.player.invul=999;window.old=[...a.voices].filter(v=>v.output===a.scoreBus&&v.end>a.ctx.currentTime+.15);window.step=a.step;});
  await p.waitForFunction(()=>old.length>0);
  await p.locator('#pause').click();await p.waitForFunction(()=>g.state==='paused'&&!a.wasPlaying);
  const atPause=await p.evaluate(()=>({old:old.length,notRetired:old.filter(v=>v.end>a.ctx.currentTime+.07).length,step:a.step,expected:step}));
  await p.locator('#continue').click();await p.waitForFunction(()=>g.state==='playing'&&a.wasPlaying);
  await p.waitForTimeout(110);
  const after=await p.evaluate(()=>({remaining:old.filter(v=>a.voices.has(v)).length,step:a.step,context:a.ctx.state,nodes:a.nodes}));
  if(candidate){assert.equal(atPause.notRetired,0);assert.equal(after.remaining,0);}
  assert.ok(after.step>=atPause.step);assert.equal(after.context,'running');reports.push({atPause,after});
  await p.waitForFunction(()=>[...a.voices].some(v=>v.output===a.scoreBus&&v.end>a.ctx.currentTime+.2));
 }
 const prepared=await p.evaluate(()=>preparedAtInit);assert.equal(prepared,candidate);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({viewport,prepared,reports,errors}));fs.writeFileSync(path.join(out,viewport.width+'.json'),JSON.stringify({viewport,prepared,reports,errors},null,2));await c.close();
}}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
