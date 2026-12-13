from pathlib import Path
import shutil,sys
root=Path(__file__).resolve().parent
target=Path(sys.argv[1]);revision=sys.argv[2] if len(sys.argv)>2 else 'rumo-020-teste'
shutil.copyfile(root/'flight-view.mjs',target/'flight-view.mjs')
def edit(name,changes):
 p=target/name;s=p.read_text()
 for x,y in changes:
  assert x in s,(name,x[:110]);s=s.replace(x,y,1)
 p.write_text(s)
edit('render.mjs',[
 ('import {orbitalBackdrop', "import {followFlightView,fromScene,toScene,spin} from './flight-view.mjs';\nimport {orbitalBackdrop"),
 ("shape:this.hullShape}))return;", "shape:this.hullShape}))return;"), # assert preserved fallback
 ("screen(p){return fleetScreenPoint(p.x,p.y,this.w,this.h,this.camera.zoom);}", "screen(p){return fromScene(p,this.w,this.h,this.camera.zoom,this.flightView?.yaw||0);}\n unproject(x,y){return toScene(x,y,this.w,this.h,this.camera.zoom,this.flightView?.yaw||0);}"),
 ("  const x=this.w*.5,y=this.h*.5,p=padding*z+2;\n  const ax=x+(a.x+dx-x)*z,ay=y+(a.y+dy-y)*z;\n  const bx=x+(b.x+dx-x)*z,by=y+(b.y+dy-y)*z;", "  const p=padding*z+2,pa=this.screen({x:a.x+dx,y:a.y+dy}),pb=this.screen({x:b.x+dx,y:b.y+dy});\n  const ax=pa.x,ay=pa.y,bx=pb.x,by=pb.y;"),
 ("edge=rayExit(start.x,start.y,dx,dy,this.w,this.h);if(!edge)return;const end=fleetUnprojectPoint(edge.x,edge.y,this.w,this.h,this.camera.zoom);", "dir=spin(dx,dy,this.flightView?.yaw||0),edge=rayExit(start.x,start.y,dir.x,dir.y,this.w,this.h);if(!edge)return;const end=this.unproject(edge.x,edge.y);"),
 ("const from=fleetUnprojectPoint(earth.x+dx/length*earth.r*.89,earth.y+dy/length*earth.r*.89,this.w,this.h,this.camera.zoom);","const from=this.unproject(earth.x+dx/length*earth.r*.89,earth.y+dy/length*earth.r*.89);"),
 ("const dest=fleetUnprojectPoint(earth.x,earth.y,this.w,this.h,this.camera.zoom);","const dest=this.unproject(earth.x,earth.y);"),
 ("const m=projectObjectiveEdge(target,p,this.w,this.h,z);","const delta=spin(target.x-p.x,target.y-p.y,this.flightView?.yaw||0);\n   const m=projectObjectiveEdge(delta,{x:0,y:0},this.w,this.h,z);"),
 ("   const pilot=game.player;\n   const threats", "   const pilot=game.player;\n   if(this.viewRun!==game){this.viewRun=game;this.flightView=null;}\n   if(active||!this.flightView)this.flightView=followFlightView(this.flightView,pilot,dt,{brake:game.braking,reduced:reducedMotion});\n   const threats"),
 ("}else{this.camera.x=Math.sin(this.time*.045)*160;", "}else{this.flightView=null;this.viewRun=null;this.camera.x=Math.sin(this.time*.045)*160;"),
 ("c.translate(this.w*.5,this.h*.5);c.scale(this.camera.zoom,this.camera.zoom);c.translate(-this.w*.5,-this.h*.5);if(game.gravityField)", "c.translate(this.w*.5,this.h*.5);c.rotate(this.flightView?.yaw||0);c.scale(this.camera.zoom,this.camera.zoom);c.translate(-this.w*.5,-this.h*.5);if(game.gravityField)"),
 ("bank=reduced?0:clamp(p.turnRate*.105,-.68,.68);", "bank=reduced?0:(this.flightView?.bank??0),pitch=reduced?0:(this.flightView?.pitch??0);"),
 ("shape:this.hullShape,roll:bank,tilt:.62+Math.abs(bank)*.16,", "shape:this.hullShape,roll:bank,pitch,tilt:.62+Math.abs(bank)*.16,"),
 ("c.fillText(label.text,s.x,s.y-(1.1-label.life)*35);", "c.save();c.translate(s.x,s.y);c.rotate(-(this.flightView?.yaw||0));c.fillText(label.text,0,-(1.1-label.life)*35);c.restore();")
])
edit('app.mjs',[
 ("import {paintRadarGrid", "import {spin} from './flight-view.mjs';\nimport {paintRadarGrid"),
 ("  else game.setInput(directive.x,directive.y);", "  else {const v=spin(directive.x,directive.y,-(renderer.flightView?.yaw||0));game.setInput(v.x,v.y);}"),
 ("controls:data.controls,shotsObserved", "controls:data.controls,view:renderer.flightView??null,braking:game?.braking,dash:game?.player?.dashTime??0,hull:game?.player?.hp,shield:game?.player?.shield,shotsObserved")
])
p=target/'index.html';s=p.read_text()
import re
p.write_text(re.sub(r'(<meta name="defcon-revision" content=")[^"]+',r'\g<1>'+revision,s,count=1))

