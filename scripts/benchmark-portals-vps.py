from playwright.sync_api import sync_playwright
import json,sys
with sync_playwright() as p:
 b=p.chromium.connect_over_cdp('http://127.0.0.1:9230',timeout=5000)
 c=b.new_context(viewport={'width':844,'height':390},device_scale_factor=1,service_workers='block')
 page=c.new_page()
 page.goto('http://127.0.0.1:18811/',wait_until='domcontentloaded')
 result=page.evaluate("""async()=>{const {Renderer}=await import('./render.mjs');const cn=document.createElement('canvas');cn.width=844;cn.height=390;const r=new Renderer(cn);r.resize(844,390,1);r.effects=true;
 const es=Array.from({length:8},(_,i)=>({x:(i%4-1.5)*130,y:(Math.floor(i/4)-.5)*120,r:15,warning:.65,entryDuration:1.2,angle:0,type:'scout',tier:1,hit:0,geometry:'rail',fire:1,hp:20,maxHp:20}));
 const gl=document.createElement('canvas').getContext('webgl');let gpu='unavailable';if(gl){let ext=gl.getExtension('WEBGL_debug_renderer_info');gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);}
 const run=()=>{const start=performance.now();r.c.clearRect(0,0,844,390);for(const e of es)r.enemy(e);r.c.getImageData(0,0,844,390);return performance.now()-start;};
 for(let i=0;i<12;i++)run();const times=Array.from({length:100},run).sort((a,b)=>a-b);
 return {gpu,portals:8,frames:100,median_ms:times[50],p95_ms:times[95],mean_ms:times.reduce((a,b)=>a+b,0)/100};}""")
 print(json.dumps(result));c.close()
