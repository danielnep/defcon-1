import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
const dist=fileURLToPath(new URL('../dist/',import.meta.url)),origin='https://defcon.test/',files=JSON.parse(readFileSync(resolve(dist,'offline-manifest.json'),'utf8'));
test('o manifesto offline contém toda a árvore de imports e não há SDK ou serviço externo',()=>{
 const visited=new Set();const walk=file=>{if(visited.has(file))return;visited.add(file);const source=readFileSync(file,'utf8');for(const m of source.matchAll(/(?:from\s+|import\s*)['"]([^'"]+)['"]/g)){assert.ok(m[1].startsWith('.'),'all runtime imports must be local');const child=resolve(dirname(file),m[1]);assert.ok(existsSync(child));assert.ok(files.includes('./'+child.slice(dist.length).split('\\').join('/')),`offline cache covers ${child}`);walk(child);}assert.doesNotMatch(source,/api\.openai|https:\/\/|WebSocket|XMLHttpRequest|sendBeacon/);};walk(resolve(dist,'app.mjs'));assert.ok(visited.size>=18);for(const file of files)assert.ok(file==='./'||existsSync(resolve(dist,file)));assert.ok(files.includes('./agents/maestro/index.mjs'));assert.ok(files.includes('./craft.mjs'));
});
test('service worker instala todos os arquivos e entrega jogo e agentes sem rede',async()=>{
 const cached=new Map(),listeners={},key=request=>new URL(typeof request==='string'?request:request.url,origin).href;let offline=false,skip=0,claim=0;const names=new Map();
 const fetcher=async request=>{if(offline)throw new Error('offline');const url=new URL(typeof request==='string'?request:request.url,origin),path=url.pathname==='/'?'index.html':url.pathname.slice(1);return new Response(readFileSync(resolve(dist,path)),{status:200});};
 const cache={addAll:async urls=>{for(const url of urls)cached.set(key(url),await fetcher(url));},match:async request=>cached.get(key(request))?.clone(),put:async(request,response)=>cached.set(key(request),response.clone())};
 const context={self:{location:new URL(origin+'sw.js'),addEventListener:(name,callback)=>listeners[name]=callback,skipWaiting:async()=>skip++,clients:{claim:async()=>claim++}},caches:{open:async name=>{names.set(name,cache);return cache;},keys:async()=>[...names.keys(),'defcon1-old'],delete:async name=>names.delete(name)},fetch:fetcher,URL,Error};vm.runInNewContext(readFileSync(resolve(dist,'sw.js'),'utf8'),context);
 let pending;listeners.install({waitUntil:p=>pending=p});await pending;assert.equal(skip,1);assert.ok(cached.size>=files.length);listeners.activate({waitUntil:p=>pending=p});await pending;assert.equal(claim,1);offline=true;
 for(const file of ['./','./app.mjs','./audio.mjs','./pulse.mjs','./pulse-data.mjs','./agents/maestro/index.mjs','./agents/memoria/index.mjs','./craft.mjs','./style.css']){listeners.fetch({request:{method:'GET',url:key(file),mode:file==='./'?'navigate':'cors'},respondWith:p=>pending=p});const response=await pending;assert.equal(response.status,200);assert.ok((await response.text()).length>0);}
 listeners.fetch({request:{method:'GET',url:origin+'mission',mode:'navigate'},respondWith:p=>pending=p});assert.match(await (await pending).text(),/DEFCON-1/);
});

test('an installed worker serves its own runtime even after network revision changes',async()=>{
 const records=new Map(),listeners={};let revision='old',skip=0,claim=0;
 const key=r=>new URL(typeof r==='string'?r:r.url,origin).href;
 const fetcher=async r=>new Response(key(r).endsWith('offline-manifest.json')?JSON.stringify(['./','./index.html','./app.mjs']):revision,{status:200});
 const cache={
  async addAll(urls){const next=await Promise.all(urls.map(async u=>[key(u),await fetcher(u)]));for(const [k,v] of next)records.set(k,v);},
  async match(r){return records.get(key(r))?.clone();},
  async put(r,res){records.set(key(r),res.clone());}
 };
 const context={self:{location:new URL(origin+'sw.js'),addEventListener:(n,f)=>listeners[n]=f,skipWaiting:async()=>skip++,clients:{claim:async()=>claim++}},caches:{open:async()=>cache,keys:async()=>[],delete:async()=>{}},fetch:fetcher,URL,Error};
 vm.runInNewContext(readFileSync(resolve(dist,'sw.js'),'utf8'),context);
 let pending;listeners.install({waitUntil:p=>pending=p});await pending;
 revision='new';
 listeners.fetch({request:{method:'GET',url:origin+'app.mjs',mode:'cors'},respondWith:p=>pending=p});
 assert.equal(await (await pending).text(),'old');
 listeners.fetch({request:{method:'GET',url:origin+'?layout=mobile',mode:'navigate'},respondWith:p=>pending=p});
 assert.equal(await (await pending).text(),'old');
 assert.equal(skip,1);
});

test('sync produces a deterministic runtime-specific cache namespace',async()=>{
 const {mkdtempSync,cpSync,rmSync,appendFileSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {execFileSync}=await import('node:child_process');
 const root=resolve(dist,'..'),tmp=mkdtempSync(resolve(tmpdir(),'defcon-cache-test-'));
 try{
  for(const name of ['dist','agents','scripts'])cpSync(resolve(root,name),resolve(tmp,name),{recursive:true});
  const sync=()=>{execFileSync(process.execPath,[resolve(tmp,'scripts/sync-agents.mjs')]);return readFileSync(resolve(tmp,'dist/sw.js'),'utf8').match(/const CACHE='([^']+)'/)[1];};
  const before=sync();assert.equal(sync(),before);
  appendFileSync(resolve(tmp,'dist/app.mjs'),'\n// cache fingerprint regression\n');
  const after=sync();assert.notEqual(after,before);assert.equal(sync(),after);
 }finally{rmSync(tmp,{recursive:true,force:true});}
});
