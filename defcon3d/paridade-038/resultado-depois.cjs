const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=process.env.DEFCON_RUNTIME;
const mt={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(u==='/'?'/index.html':u));
 if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':mt[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
 if(u==='/app.mjs')return res.end(fs.readFileSync(f,'utf8')+`\nwindow.fixtureReport=(kind)=>{if(kind==='hull')achievement('NOVA CONQUISTA DE TESTE');game.state=kind==='victory'?'victory':'dead';game.missionFailure=kind;if(kind==='earth')game.earthPassage.breaches=3;if(kind==='dock')game.orbitalDock.hp=0;results(kind==='victory');};\nwindow.fixturePriorAward=()=>{data.achievements.push('CONQUISTA ANTERIOR DE TESTE');save();};`);
 fs.createReadStream(f).pipe(res);
});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});try{
 for(const viewport of [{width:800,height:360},{width:390,height:720}]){
 for(const kind of ['dock','earth','hull','victory']){
  const c=await b.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),err=[];
  p.on('pageerror',x=>err.push(x.message));
  await p.goto('http://127.0.0.1:'+srv.address().port+'/?qa=1&layout=mobile');
  await p.locator('#splash').waitFor({state:'hidden'});await p.evaluate(()=>fixturePriorAward());
  await p.locator('#start').tap();await p.locator('#flight-engage').tap();await p.waitForFunction(()=>readCockpitQA().time>.25);
  await p.evaluate(k=>fixtureReport(k),kind);await p.locator('#modal[data-kind="result"]').waitFor();await p.screenshot({path:path.join(process.env.QA_DIR,'resultado-'+kind+'-'+viewport.width+'.png')});
  const d=await p.evaluate(()=>{const m=document.querySelector('#modal');const pos=id=>{const r=document.getElementById(id)?.getBoundingClientRect();return r?[r.x,r.y,r.width,r.height]:null;};return {heading:m.querySelector('h2').textContent,retry:pos('retry'),hangar:pos('result-hangar'),home:pos('result-home'),awards:[...m.querySelectorAll('.achievement')].map(x=>x.innerText),stats:[...m.querySelectorAll('.stat')].map(x=>x.innerText),height:innerHeight};});
  assert.deepEqual(err,[]);
  assert.match(d.heading,{dock:/Base Orbital destruída/,earth:/Terra atingida/,hull:/Sua nave foi abatida/,victory:/Nêmesis abatida/}[kind]);
  for(const box of [d.retry,d.hangar,d.home])assert(box[1]>=0&&box[1]+box[3]<=d.height&&box[3]>=44,'ação fora da tela: '+JSON.stringify(box));
  assert(!d.awards.some(x=>x.includes('ANTERIOR')));
  if(kind==='hull')assert(d.awards.some(x=>x.includes('NOVA CONQUISTA')));
  if(kind==='victory')assert(d.awards.some(x=>x.includes('Sinal cortado')));
  if(kind==='earth')assert(d.stats.some(x=>x.includes('0 / 3')));
  await p.locator('#result-home').tap();await p.locator('#menu').waitFor({state:'visible'});
  await p.locator('#start').tap();if(await p.locator('#new-run').isVisible())await p.locator('#new-run').tap();await p.locator('#flight-engage').tap();
  await p.locator('#hud').waitFor({state:'visible'});
  console.log(JSON.stringify({viewport,kind,...d,fixture:true,relaunch:true,errors:err}));await c.close();
 }
 }
}finally{await b.close();srv.close();}})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
