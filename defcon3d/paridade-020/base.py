from pathlib import Path
import sys
root=Path(sys.argv[1])
p=root/'orbital-station-3d.mjs';s=p.read_text()
a=s.index('export const stationPose=');b=s.index('export function projectStationPoint',a)
s=s[:a]+"""// Fixed world orientation: the camera can reveal a side; the base never turns to face the pilot.
export const stationPose=(_player,_dock,time=0,reduced=false)=>({
 yaw:.16,elevation:.79+(reduced?0:Math.sin((Number.isFinite(time)?time:0)*.33)*.009)
});
"""+s[b:]
s=s.replace("block('motor',k*35,66,12,19,4,5,26),block('radiator',k*36,88,8,5,1,10,20)","""block('motor',k*35,66,12,19,4,5,26),block('radiator',k*36,88,8,5,1,10,20),
  ...[0,1,2,3].map(i=>block('rib',k*(41+i*8),13,1.5,15,1,30,31)),
  block('signal',k*54,10,2,8,1,31,32),block('baybeam',k*29,-78,11,2,1,30,31)""")
s=s.replace("cyan:['#b5f8f6','#438995','#e0ffff']", "cyan:['#b5f8f6','#438995','#e0ffff'],rib:['#c1d7db','#253f53','#d9f0f3'],signal:['#85e6ec','#2a7088','#cbffff'],baybeam:['#78d8de','#356879','#aff5f4']")
s=s.replace(" const path=ps=>", " const path=ps=>")
s=s.replace("  c.fill();\n  if(f.name", "  c.fill();\n  if(f.name==='top'&&['armor','bridge','bay','motor','cargo'].includes(f.part)){c.lineWidth=.65;c.strokeStyle='#1227399a';c.stroke();}\n  if(f.name")
s=s.replace("  for(const [x,name] of [[-31,'DEF'],[31,'ATQ']])", "  const ident=projectStationPoint([0,28,43],view);c.font='900 8px monospace';c.fillText('TERRA',ident[0],ident[1]);\n  for(const [x,name] of [[-31,'01'],[31,'02']])")
p.write_text(s)
p=root/'render.mjs';s=p.read_text().replace("c.rotate(alarm?.roll||0);c.scale(capitalDockScale(d),capitalDockScale(d));","c.scale(capitalDockScale(d),capitalDockScale(d));").replace('stationView:stationPose(player,d)','stationView:stationPose(player,d,game.time,reduced)')
s=s.replace(" const active=game.state==='playing';"," const active=game.state==='playing';",1)
p.write_text(s)
p=root/'orbital-defense.mjs';s=p.read_text()
s=s.replace(" if(d.hp===0)game.emit('dockOffline');",""" if(d.hp===0){
  game.emit('dockOffline');
  if(game.state==='playing'){
   game.state='dead';game.missionFailure='dock';game.setInput?.(0,0);
   game.emit('contactLost',{cause:'dock'});
  }
 }""",1)
a=s.index(' // Damaged propulsion');b=s.index(' const p=game.player,activeDistance',a)
s=s[:a]+""" // Slow drift around a fixed anchor, no accumulated flight or yaw.
 if(game.extendedCampaign&&d.repair&&d.hp>0){
  d.stationAnchor??={x:d.x,y:d.y};
  const damage=Math.max(0,Math.min(1,1-d.hp/d.maxHp)),t=game.time,k=1-Math.exp(-dt*1.4);
  const tx=d.stationAnchor.x+(3+4*damage)*Math.sin(t*.39);
  const ty=d.stationAnchor.y+(2+3*damage)*Math.sin(t*.29+.8);
  const nx=d.x+(tx-d.x)*k,ny=d.y+(ty-d.y)*k;
  d.vx=dt>0?(nx-d.x)/dt:0;d.vy=dt>0?(ny-d.y)/dt:0;d.x=nx;d.y=ny;
 }
"""+s[b:]
p.write_text(s)
p=root/'engine.mjs';s=p.read_text().replace("    for(const [index,bomb] of this.bombs.entries()){","    if(this.state==='dead'&&this.missionFailure==='dock')return;\n    for(const [index,bomb] of this.bombs.entries()){",1);p.write_text(s)
p=root/'app.mjs';s=p.read_text().replace("sky:renderer.skyBackend,background:", "dock:game?.orbitalDock?{hp:game.orbitalDock.hp,x:game.orbitalDock.x,y:game.orbitalDock.y,angle:game.orbitalDock.angle}:null,missionFailure:game?.missionFailure,sky:renderer.skyBackend,background:")
p.write_text(s)

