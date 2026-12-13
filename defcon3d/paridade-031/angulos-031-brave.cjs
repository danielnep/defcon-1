const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=process.env.DEFCON_RUNTIME;
const mime={'.html':'text/html; charset=utf-8','.mjs':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+(u==='/'?'/index.html':u));
 if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
 if(u==='/app.mjs')return res.end(fs.readFileSync(f,'utf8')+`\nwindow.qaBossPose=(bank,angle)=>{if(!game?.orbitalDock)return;if(!game.boss)game.spawnBoss();const b=game.boss;b.x=game.player.x+90;b.y=game.player.y-105;b.angle=angle;b.bank=bank;b.warning=0;game.state='paused';renderer.draw(game,0);}; window.qaStationPose=yaw=>{game.boss=null;game.state='paused';const dock=game.orbitalDock;dock.x=game.player.x+80;dock.y=game.player.y+78;renderer.flightView.yaw=yaw;renderer.draw(game,0);return dock.angle;};`);
 fs.createReadStream(f).pipe(res);
});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:false,executablePath:process.env.QA_CHROMIUM,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const report=[];
 for(const v of [{width:800,height:360},{width:390,height:720}]){
  const c=await browser.newContext({viewport:v,hasTouch:true,isMobile:true,serviceWorkers:'block'});
  const p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));p.setDefaultTimeout(18000);
  const url='http://127.0.0.1:'+srv.address().port+'/?qa=1&layout=mobile';
  await p.goto(url);await p.locator('#campaign-mode').tap();await p.locator('#start').tap();await p.locator('#flight-engage').tap();
  await p.waitForFunction(()=>readCockpitQA().time>.8);
  const read=()=>p.evaluate(()=>readCockpitQA());
  const frames={},d=await c.newCDPSession(p),x=Math.round(v.width*.34),y=Math.round(v.height*.68);
  const move=async(dir,bank)=>{
   await d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   await d.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dir*45,y,id:1}]});
   await p.waitForFunction(sign=>sign*readCockpitQA().view.bank>.19,bank);
   const g=await read();assert.equal(g.braking,false);frames[bank>0?'left':'right']={bank:g.view.bank,yaw:g.view.yaw,dockAngle:g.dock.angle,yawOfPilot:g.angle};
   await p.screenshot({path:path.join(process.env.QA_DIR,'angulos-031-'+v.width+(bank>0?'-esquerda':'-direita')+'.png')});
   await d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await p.waitForFunction(()=>readCockpitQA().view.bank===0);
  };
  await move(-1,1);await move(1,-1);
  const after=await read();assert.equal(after.view.bank,0);
  assert.equal(frames.left.dockAngle,frames.right.dockAngle);
  const gpu=await p.evaluate(async()=>{
   const {drawFighterVolume}=await import('./ship-volume.mjs');
   return [-.35,0,.35].map(bank=>{
    const c=document.createElement('canvas');c.width=c.height=340;const g=c.getContext('2d');g.translate(170,170);
    if(!drawFighterVolume(g,100,'player',bank,{shape:'arco'}))throw Error('Sem WebGL real');
    let n=2166136261;const bytes=g.getImageData(0,0,340,340).data;
    for(let i=3;i<bytes.length;i+=4)n=Math.imul(n^(bytes[i]>95?1:0),16777619);
    return n;
   });
  });
  assert.equal(new Set(gpu).size,3);
  if(!process.env.QA_NO_FIXTURE){
   await p.evaluate(()=>qaBossPose(0,-Math.PI/2));await p.waitForTimeout(500);
   const b=await read();assert(b.boss&&b.boss.bank===0);
   const tall=await p.screenshot({path:path.join(process.env.QA_DIR,'angulos-031-'+v.width+'-nemesis-neutra.png')});
   await p.evaluate(()=>qaBossPose(-.20,-Math.PI/2));await p.waitForTimeout(500);
   const banked=await p.screenshot({path:path.join(process.env.QA_DIR,'angulos-031-'+v.width+'-nemesis-curva.png')});
   assert(!tall.equals(banked),'a manobra da Nêmesis tem que aparecer no quadro renderizado');
   const a=await p.evaluate(()=>qaStationPose(0));
   const front=await p.screenshot({path:path.join(process.env.QA_DIR,'angulos-031-'+v.width+'-base-frente.png')});
   const aftAngle=await p.evaluate(()=>qaStationPose(Math.PI));
   const rear=await p.screenshot({path:path.join(process.env.QA_DIR,'angulos-031-'+v.width+'-base-tras.png')});
   assert.equal(a,aftAngle);assert(!front.equals(rear));

  }
  assert.deepEqual(err,[]);report.push({v,frames,neutral:after.view.bank,gpu,bossFixture:!process.env.QA_NO_FIXTURE,err});await c.close();
 }
 console.log(JSON.stringify(report));
 }finally{await browser.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
