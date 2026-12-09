const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(process.argv[2]||'.','dist'),candidate=process.argv[3]==='candidate';
const mime={'.html':'text/html','.mjs':'application/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+'/'))return res.writeHead(404).end();fs.readFile(p,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
for(const [width,height,dpr] of [[430,820,1],[430,820,2],[1280,720,1]]){
 const ctx=await b.newContext({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:width<500,isMobile:width<500,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+'/');
 const size=await p.locator('#space').evaluate(c=>({w:c.width,h:c.height,cssW:c.clientWidth,cssH:c.clientHeight,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio}));console.log(JSON.stringify({width,height,dpr,size,errors}));
 if(candidate||width!==430||dpr!==1){assert.ok(size.w>=width&&size.h>=height);assert.equal(size.cssW,width);assert.equal(size.cssH,height);}else{assert.equal(size.w,300);assert.equal(size.h,150);}
 assert.deepEqual(errors,[]);await ctx.close();
}
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
