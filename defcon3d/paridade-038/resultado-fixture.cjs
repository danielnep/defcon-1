const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=process.env.DEFCON_RUNTIME;
const mt={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(u==='/'?'/index.html':u));
 if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':mt[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
 if(u==='/app.mjs')return res.end(fs.readFileSync(f,'utf8')+`\nwindow.fixtureReport=(kind)=>{game.state='dead';game.missionFailure=kind;if(kind==='earth')game.earthPassage.breaches=3;if(kind==='dock')game.orbitalDock.hp=0;results(false);};\nwindow.fixturePriorAward=()=>{data.achievements.push('CONQUISTA ANTERIOR DE TESTE');save();};`);
 fs.createReadStream(f).pipe(res);
});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});try{
 for(const viewport of [{width:800,height:360},{width:390,height:720}]){
 for(const kind of ['dock','earth','hull']){
  const c=await b.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),err=[];
  p.on('pageerror',x=>err.push(x.message));
  await p.goto('http://127.0.0.1:'+srv.address().port+'/?qa=1&layout=mobile');
  await p.locator('#splash').waitFor({state:'hidden'});await p.evaluate(()=>fixturePriorAward());
  await p.locator('#start').tap();await p.locator('#flight-engage').tap();await p.waitForFunction(()=>readCockpitQA().time>.25);
  await p.evaluate(k=>fixtureReport(k),kind);await p.locator('#modal[data-kind="result"]').waitFor();await p.screenshot({path:path.join(process.env.QA_DIR,'resultado-'+kind+'-'+viewport.width+'.png')});
  const d=await p.evaluate(()=>{const m=document.querySelector('#modal');const pos=id=>{const r=document.getElementById(id)?.getBoundingClientRect();return r?[r.x,r.y,r.width,r.height]:null;};return {heading:m.querySelector('h2').textContent,retry:pos('retry'),awards:[...m.querySelectorAll('.achievement')].map(x=>x.innerText),stats:[...m.querySelectorAll('.stat')].map(x=>x.innerText),height:innerHeight};});
  assert.deepEqual(err,[]);console.log(JSON.stringify({viewport,kind,...d,fixture:true}));await c.close();
 }
 }
}finally{await b.close();srv.close();}})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
