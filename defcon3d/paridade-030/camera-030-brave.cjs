const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const http=require('node:http'),fs=require('node:fs');const root=process.env.QA_ROOT;
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost').pathname;const file=path.resolve(root,'.'+u);if(!file.startsWith(root+'/')||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'};res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);});
(async()=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));const browser=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});try{
 const results=[];
 for(const viewport of [{width:800,height:360},{width:390,height:720}]){
  for(const engine of ['norte-fixo','acompanha-rumo']){
   const isCurrent=false,c=await browser.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage(),err=[];
   p.on('pageerror',e=>err.push(e.message));p.setDefaultTimeout(20000);
   await p.goto('http://127.0.0.1:'+server.address().port+'/voo.html?modo=campaign'+(engine==='acompanha-rumo'?'&camera=rumo':''));
   if(isCurrent){await p.locator('#campaign-mode').tap();await p.locator('#start').tap();await p.locator('#flight-engage').tap();}
   else await p.getByRole('button',{name:'Decolar'}).tap();
   const read=()=>p.evaluate(current=>{if(current){const x=readCockpitQA();return {time:x.time,view:x.view,ship:x.ship,mode:x.mode,dock:x.dock};}const x=window.defconVoo.read();return {time:x.combat.age,view:x.camera,ship:x.ship,drawCalls:x.drawCalls,triangles:x.triangles,pilotYaw:x.player.yaw};},isCurrent);
   await p.waitForFunction(current=>current?readCockpitQA().time>.5:window.defconVoo?.read().combat.age>.5,isCurrent);
   const before=await read();
   await p.screenshot({path:path.join(process.env.QA_DIR,'camera-030-'+engine+'-'+viewport.width+'-inicio.png')});
   await p.keyboard.down('ArrowUp');await p.keyboard.down('ArrowLeft');await p.waitForTimeout(700);
   const turn=await read();
   await p.screenshot({path:path.join(process.env.QA_DIR,'camera-030-'+engine+'-'+viewport.width+'-curva.png')});
   await p.keyboard.up('ArrowLeft');await p.keyboard.up('ArrowUp');await p.waitForTimeout(450);
   const settled=await read();
   const frames=await p.evaluate(()=>new Promise(ok=>{let last=null,a=[];function frame(t){if(last!==null)a.push(t-last);last=t;if(a.length<72){requestAnimationFrame(frame);return;}a.sort((a,b)=>a-b);ok({median:a[36],p95:a[68],max:a.at(-1),n:a.length});}requestAnimationFrame(frame);}));
   assert.deepEqual(err,[]);
   assert(Math.abs(turn.pilotYaw-before.pilotYaw)>.25,'a manobra precisa girar a nave');
   const vec=(d)=>[d.view.eye[0]-d.view.target[0],d.view.eye[2]-d.view.target[2]];
   const n=vec(before),r=vec(turn),delta=Math.hypot(n[0]-r[0],n[1]-r[1]);
   if(engine==='acompanha-rumo'){assert(delta>1.4,'câmera deve acompanhar a guinada');assert.deepEqual(turn.view.up,[0,1,0]);assert.equal(turn.view.eye[1],before.view.eye[1]);}else assert(delta<.001);
   results.push({engine,viewport,before,turn,settled,frames,err});
   await c.close();
  }
 }
 console.log(JSON.stringify(results));
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
