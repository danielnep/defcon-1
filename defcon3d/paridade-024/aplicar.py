"""Delta do primeiro lote sobre o candidato 023, sem alterar a revisão publicada."""
import hashlib,sys
from pathlib import Path
p=Path(sys.argv[1])
expected={'app.mjs':'54cfe2794cc2bb9104b41bb6ecb7885e505b7c0982737ce83045ee1110457adb',
          'engine.mjs':'0c277b657b002038fa8fa0d29ff945f343ddd220b807df17e9089d5c18464221',
          'live-notice.mjs':'1064c3179469452df099256ce80093c4b7ed5156b9d3a8510cf89848e3655d3c'}
for name,h in expected.items():
 assert hashlib.sha256((p/name).read_bytes()).hexdigest()==h,('base não é 023',name)
def edit(name,edits):
 f=p/name;s=f.read_text()
 for a,b in edits:
  if s.count(a)!=1:raise ValueError((name,a,s.count(a)))
  s=s.replace(a,b)
 f.write_text(s)
edit('live-notice.mjs',[
 ("  if(g.flightAwaiting==='resume')", "  if(g.flightAwaiting==='resume')") ] if False else [
 (" if(e)return e.earthTransit?", """ if(g.flightAwaiting==='impact'){
  const critical=e?.earthTransit;
  return {id:critical?'impact-descent:'+e.id:'impact-flight',tone:'alert',
    title:critical?'INTRUSO EM DESCIDA · RETOME O VOO':'IMPACTO · RETOME O VOO',
    copy:critical?'Use Retomar voo (ou ↑) para interceptar antes da Terra.':'Use Retomar voo (ou ↑). O freio continua disponível.'};
 }
 if(e)return e.earthTransit?""")])
edit('engine.mjs',[
 ("else if(loot.type==='boost'){p.boostCharge=Math.min(100,p.boostCharge+loot.value);p.dashCd=0;}","else if(loot.type==='boost'){const before=p.boostCharge;p.boostCharge=Math.min(100,p.boostCharge+loot.value);loot.applied=Math.round(p.boostCharge-before);p.dashCd=0;}"),
 ("this.emit('pickup',{pickupType:loot.type,value:loot.value});","this.emit('pickup',{pickupType:loot.type,value:loot.value,applied:loot.applied});")
])
edit('app.mjs',[
 ("const getReformStorage=()=>{try{return globalThis.localStorage;}catch{return null;}};",
  """const getReformStorage=()=>{try{const s=globalThis.localStorage;return {getItem:k=>s.getItem('defcon-retomada-024:'+k),setItem:(k,v)=>s.setItem('defcon-retomada-024:'+k,v),removeItem:k=>s.removeItem('defcon-retomada-024:'+k)};}catch{return null;}};"""),
 ("const key18=k=>'defcon-paridade-018:'+k","const key18=k=>'defcon-retomada-024:perfil:'+k"),
 ("const label=kind==='repair'?","const label=kind==='boost'?(e.applied>0?('IMPULSO +'+e.applied+'%'):'IMPULSO PRONTO'):kind==='repair'?"),
 ("label,kind==='repair'?", "label,kind==='boost'?'#ffd087':kind==='repair'?")
])
