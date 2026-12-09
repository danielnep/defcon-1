// Paired, alternating same-browser benchmark. Measures JS submission + forced canvas readback,
// not real presentation cadence/FPS. No adaptive quality or service-worker differences.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const roots={base:path.resolve(process.argv[2],'dist'),candidate:path.resolve(process.argv[3],'dist')};
const mime={'.mjs':'application/javascript','.js':'application/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/'){res.setHeader('Content-Type','text/html');return res.end('<body style="margin:0;background:#080c18"></body>');}
 const [,tag,...parts]=pathname.split('/'),root=roots[tag];if(!root)return res.writeHead(404).end();
 const file=path.resolve(root,parts.join('/'));if(!file.startsWith(root+'/'))return res.writeHead(404).end();
 fs.readFile(file,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(b));
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const viewport of [{width:430,height:820},{width:1280,height:720}]){
 const p=await browser.newPage({viewport,deviceScaleFactor:1}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+'/');
 const result=await p.evaluate(async()=>{
  const runs=[];
  for(const tag of ['base','candidate']){
   const {Game}=await import('/'+tag+'/engine.mjs'),{Renderer}=await import('/'+tag+'/render.mjs'),{spawnHostileCarrier}=await import('/'+tag+'/hostile-carrier.mjs');
   let seed=51;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
   const g=new Game({orbitalIntro:true,campaignObjectives:true,extendedCampaign:true,random,worldSeed:'fase01-stress-51'});
   const canvas=document.createElement('canvas'),sky=document.createElement('canvas');document.body.append(sky,canvas);
   const r=new Renderer(canvas,{sky2dCanvas:sky});r.resize(innerWidth,innerHeight,1);r.applyRenderBudget();g.resize(innerWidth,innerHeight);
   const d=g.orbitalDock,h=spawnHostileCarrier(g);Object.assign(h,{x:350,y:-430,baseX:350,baseY:-430});g.stageTime=g.time=17;g.contactMission.sent=g.contactMission.sorties.length;g.fireTimer=999;g.asteroidTimer=.5;g.rockShower={serial:0,next:g.time+1};
   for(let i=0;i<9;i++){const a=i*Math.PI*2/9,e=g.spawnEnemy(i%3===0?'hunter':i%3===1?'gunner':'scout',Math.cos(a)*310,Math.sin(a)*310);Object.assign(e,{warning:0,entryDuration:0,fire:.5+i*.08,openingRaider:true});g.contactMission.raiders.push(e);}
   runs.push({tag,g,r,d,rows:[]});
  }
  const dt=1/60;
  for(let i=0;i<360;i++)for(const j of i%2?[1,0]:[0,1]){
   const {g,r,d,rows}=runs[j],p=g.player;p.invul=2;p.hp=Math.round(p.maxHp*.45);p.x=0;p.y=-80;p.vx=p.vy=0;g.fireTimer=999;d.hp=Math.max(80,d.hp);
   if(i%20===0){g.explode(180,-130,18,'#ffbe9a');g.fireHostile(-170,-200,.45,250,3,'bullet',3);}
   const a=performance.now();g.update(dt);r.capturePlayerWake(g);
   for(const e of g.drain()){if(e.type==='kill'||e.type==='hiveDown')r.shipDestruction.accept(e);if(e.type==='visualContact')r.contactBursts.accept(g,e);if(e.type==='rock:break')r.rockFragments.accept(e);}
   const b=performance.now();r.draw(g,dt);const c=performance.now();if(i%4===0)r.c.getImageData(Math.floor(r.canvas.width/2),Math.floor(r.canvas.height/2),1,1);const z=performance.now();
   if(i>=60)rows.push({sim:b-a,draw:c-b,submit:c-a,flush:i%4===0?z-c:null});
   if(g.state!=='playing')throw Error('Fixture failed '+g.state);
  }
  function q(a,n){const b=a.slice().sort((x,y)=>x-y);return b[Math.max(0,Math.ceil(b.length*n)-1)];}
  return runs.map(({tag,g,rows})=>({tag,n:rows.length,state:g.state,time:g.time,entities:g.enemies.length+g.particles.length+g.hostile.length,stats:Object.fromEntries(['sim','draw','submit','flush'].map(k=>{const a=rows.map(r=>r[k]).filter(v=>v!==null);return [k,{p50:q(a,.5),p95:q(a,.95),p99:q(a,.99)}];}))}));
 });
 console.log(JSON.stringify({viewport,result,errors}));if(errors.length)throw Error(errors.join('\n'));await p.close();
 }
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
