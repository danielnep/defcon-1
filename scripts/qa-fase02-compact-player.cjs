const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const roots={base:path.resolve(process.argv[2],'dist'),candidate:path.resolve('dist')},out=path.resolve('evidence/f02-20');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/')return res.writeHead(200,{'Content-Type':'text/html'}).end('<body style="margin:0;background:#101524"></body>');const [,kind,...parts]=u.pathname.split('/'),root=roots[kind];if(!root)return res.writeHead(404).end();const file=path.resolve(root,parts.join('/'));if(!file.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(file,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':'application/javascript'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const page=await b.newPage({viewport:{width:760,height:380},deviceScaleFactor:1}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port+'/');
 const report=await page.evaluate(async()=>{
 const modules=await Promise.all(['base','candidate'].map(x=>import('/'+x+'/craft.mjs'))),canvas=document.createElement('canvas');canvas.width=760;canvas.height=380;document.body.append(canvas);const c=canvas.getContext('2d');c.fillStyle='#101524';c.fillRect(0,0,760,380);c.font='14px monospace';c.fillStyle='#dce8fa';
 const results=[];
 for(const [i,m] of modules.entries()){
  c.fillText(i?'CANDIDATO':'PUBLICADO',14,32+i*184);
  for(const [j,variant] of ['arco','delta'].entries()){
   const shape=m.deltaOutline('player',variant),xs=shape.map(x=>x[0]),ys=shape.map(x=>x[1]),L=Math.max(...xs)-Math.min(...xs),W=Math.max(...ys)-Math.min(...ys);
   const test=document.createElement('canvas');test.width=test.height=200;const t=test.getContext('2d');t.translate(100,100);m.drawCraft(t,70,'player',0,'rail',variant);
   const d=t.getImageData(0,0,200,200).data;let a=200,b=0,top=200,bottom=0,pixels=0;for(let y=0;y<200;y++)for(let x=0;x<200;x++)if(d[(y*200+x)*4+3]>127){a=Math.min(a,x);b=Math.max(b,x);top=Math.min(top,y);bottom=Math.max(bottom,y);pixels++;}
   results.push({revision:i?'candidate':'base',variant,length:L,width:W,ratio:L/W,raster:{width:b-a+1,height:bottom-top+1,pixels}});
   c.save();c.translate(150+j*300,102+i*184);m.drawCraft(c,68,'player',0,'rail',variant);c.restore();
   for(const [k,angle] of [0,Math.PI/2,Math.PI,3*Math.PI/2].entries()){c.save();c.translate(245+j*300+k*26,82+i*184);c.rotate(angle);m.drawPilotReadability(c,14,'player',1,variant);m.drawCraft(c,14,'player',0,'rail',variant);c.restore();}
   c.save();c.translate(285+j*300,141+i*184);m.drawCraft(c,30,'player',0,'rail',variant);m.drawHullAvaria(c,30,'player',{hp:20,maxHp:78},variant);c.restore();
   c.fillStyle='#dce8fa';c.fillText(variant,128+j*300,173+i*184);
  }
 }
 return results;
 });await page.screenshot({path:path.join(out,'player-comparison.png')});assert.deepEqual(errors,[]);
 for(const v of ['arco','delta']){const a=report.find(x=>x.revision==='base'&&x.variant===v),b=report.find(x=>x.revision==='candidate'&&x.variant===v);assert.ok(b.length<a.length*.8);assert.ok(b.ratio>=.85&&b.ratio<=1.15);assert.ok(b.raster.width<a.raster.width*.75);assert.ok(b.raster.height<a.raster.height);assert.ok(b.raster.pixels<a.raster.pixels);assert.ok(b.raster.width/b.raster.height>=.85&&b.raster.width/b.raster.height<=1.15);}
 fs.writeFileSync(path.join(out,'player-comparison.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));await page.close();
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
