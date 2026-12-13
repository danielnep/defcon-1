from pathlib import Path
import shutil,sys
here=Path(__file__).resolve().parent
target=Path(sys.argv[1]); bundle=Path(sys.argv[2]); rev=sys.argv[3] if len(sys.argv)>3 else 'paridade-018-teste'
for name in ('cockpit.css','live-notice.mjs'): shutil.copyfile(here/name,target/name)
shutil.copyfile(bundle,target/'ship-volume.mjs')
def edit(name,pairs):
 p=target/name
 s=p.read_text()
 for a,b in pairs:
  assert a in s,(name,a)
  s=s.replace(a,b,1)
 p.write_text(s)
edit('index.html',[
 ('__DEFCON_BUILD_REVISION__',rev),
 ('</head>','<link rel="stylesheet" href="./cockpit.css"></head>'),
 ('<div id="mission-card"','<div id="operational-alert" data-notice="" role="status" aria-live="polite" hidden><strong></strong><small></small></div><div id="mission-card"'),
 ('<script type="module" src="./install.mjs"></script>','')
])
edit('app.mjs',[
 ("import {activeEarthRaider","import {paintActiveNotice} from './live-notice.mjs';\nimport {activeEarthRaider"),
 ("const reformPreview=new URLSearchParams(globalThis.location?.search||'').get('reforma')==='1';","const reformPreview=true; // isolated visual preview based on the original combat build"),
 ("const volatileProfile=new Map();let premiumTrial", "const volatileProfile=new Map();const key18=k=>'defcon-paridade-018:'+k;const previewStorage={getItem(k){try{return localStorage.getItem(key18(k))??volatileProfile.get(k)??null;}catch{return volatileProfile.get(k)??null;}},setItem(k,v){volatileProfile.set(k,v);try{localStorage.setItem(key18(k),v);}catch{}},removeItem(k){volatileProfile.delete(k);try{localStorage.removeItem(key18(k));}catch{}}};let premiumTrial"),
 ("reformPreview?{getItem:k=>volatileProfile.get(k)??null,setItem:(k,v)=>volatileProfile.set(k,v),removeItem:k=>volatileProfile.delete(k)}:","reformPreview?previewStorage:"),
 ("if(!missionCard)return;","if(!missionCard)return;\n if($('operational-alert'))paintActiveNotice($('operational-alert'),game);"),
 ("hudProperty(mini,'hidden',!dock);","hudProperty(mini,'hidden',false);"),
 ("if(!dock)return;\n const state=wingAllocation","if(dock){\n const state=wingAllocation"),
 ("const c=map.getContext?.('2d');if(!c)return;","}\n if(!dock){if(wingMapGame===g&&g.time-wingMapTick<.10)return;wingMapTick=g.time;wingMapGame=g;}\n const c=map.getContext?.('2d');if(!c)return;"),
 ("mark(dock,'ally',11,dock.hp>0?'#78d8fa':'#8194a6');","if(dock)mark(dock,'ally',11,dock.hp>0?'#78d8fa':'#8194a6');"),
 ("for(const wing of dock.wings)mark","for(const wing of dock?.wings??[])mark"),
 ("(g.contactMission&&dock.hp>0?dock:null)","(g.contactMission&&dock?.hp>0?dock:null)"),
 ("if(globalThis.location?.hostname!=='defcon.invalid'&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});", "// No service-worker registration in the isolated preview."),
 ("const ids=['flight-telemetry'", "const ids=['operational-alert','flight-telemetry'"),
 ("hudStyle($('hp-bar'),'width'", "hudDataset($('hull-field'),'low',String(p.hp/p.maxHp<.3));hudStyle($('hp-bar'),'width'"),
 ("if(globalThis.location?.hostname!=='defcon.invalid')watchWebRevision", "if(false)watchWebRevision"),
 ("function frame(now){","let shotsObserved=0;\nif(new URLSearchParams(location.search).get('qa')==='1')Object.defineProperty(window,'readCockpitQA',{value:()=>({playing:game?.state==='playing',waiting:game?.flightAwaiting,mode:game?.mode,time:game?.time,ship:game?.ship?.kind,controls:data.controls,shotsObserved,bullets:game?.bullets?.length??0,particles:game?.particles?.length??0,fragments:renderer.shipDestruction?.items?.reduce((n,e)=>n+e.chunks.length,0)??0,enemies:game?.enemies?.filter(e=>!e.dead&&e.hp>0).slice(0,6).map(e=>({x:e.x,y:e.y,warning:e.warning,hp:e.hp}))??[],kills:game?.kills??0,hostiles:game?.enemies?.filter(x=>!x.dead&&x.hp>0).length??0,angle:game?.player?.angle??0,px:game?.player?.x??0,py:game?.player?.y??0,sky:renderer.skyBackend,alert:$('operational-alert').dataset.notice})});\nfunction frame(now){"),
 ("else if(e.type==='kill'){renderer.floating", "else if(e.type==='kill'){renderer.floating"),
 ("if(e.type==='kill'||e.type==='hiveDown')renderer.shipDestruction.accept(e);","if(e.type==='shot')shotsObserved+=e.count||1;\n    if(e.type==='kill'||e.type==='hiveDown')renderer.shipDestruction.accept(e);"),
])
edit('render.mjs',[
 ("import {earthBackdropLayout,drawReformHull} from './reform-fleet-art.mjs';","import {earthBackdropLayout,drawReformHull as drawLegacyReformHull} from './reform-fleet-art.mjs';\nimport {drawFighterVolume} from './ship-volume.mjs';"),
 ("const wrap=(n,m)=>","const drawReformHull=(c,size,rank,options={})=>{const show=(options.pilot||options.ally)&&drawFighterVolume(c,size,options.kind??'player',options.effects===false?0:(options.roll??0),options);if(!show)drawLegacyReformHull(c,size,rank,options);};\nconst wrap=(n,m)=>"),
 ("ship(c,s,kind='player',hit=0,geometry='rail'){","ship(c,s,kind='player',hit=0,geometry='rail'){\n  if(drawFighterVolume(c,s,kind,0,{hit,shape:this.hullShape}))return;")
])

