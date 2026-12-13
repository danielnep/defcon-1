from pathlib import Path
import shutil,sys
stage=Path(sys.argv[1]); root=Path(__file__).resolve().parent; rev=sys.argv[2] if len(sys.argv)>2 else 'camadas-019-teste'
shutil.copyfile(root/'planet-layer.mjs',stage/'planet-layer.mjs')
p=stage/'render.mjs'
s=p.read_text()
s="import {orbitalBackdrop,paintCompanion} from './planet-layer.mjs';\n"+s
old='  const earth=earthBackdropLayout(w,h);\n  const {x:px,y:py,r}=earth;'
new="""  this.lowMotion??=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  const layer=orbitalBackdrop(w,h,this.camera,this.time,{menu,reduced:this.lowMotion.matches});
  const earth=layer.earth,{x:px,y:py,r}=earth;
  this.parallaxProof={...layer,world:{x:this.camera.x,y:this.camera.y}};"""
assert old in s
s=s.replace(old,new,1).replace("  if(this.earthAtlas)drawEarthAndMoon", "  paintCompanion(c,layer.moon,'back',this.surface);\n  if(this.earthAtlas)drawEarthAndMoon",1)
s=s.replace("this.effects?this.time:Math.floor(this.time*2)/2,null,this.earthAtlas,false", "this.effects?layer.time:Math.floor(layer.time*2)/2,null,this.earthAtlas,false",1)
s=s.replace("Math.floor(this.time*(this.effects?6:2));if(this.earthTick", "Math.floor(layer.time*(this.effects?6:2));if(this.earthTick",1)
s=s.replace("earthDisc(this.surface,this.planet,this.time,this.earthDisc,null,false)", "earthDisc(this.surface,this.planet,layer.time,this.earthDisc,null,false)",1)
s=s.replace("px,py,r,this.time,this.earthDisc,null,false);}", "px,py,r,layer.time,this.earthDisc,null,false);}",1)
s=s.replace("  c.restore();\n  const shield=this.earthSafety;", "  paintCompanion(c,layer.moon,'front',this.surface);\n  c.restore();\n  const shield=this.earthSafety;",1)
p.write_text(s)
p=stage/'app.mjs';s=p.read_text();old="sky:renderer.skyBackend,alert:"
assert old in s
p.write_text(s.replace(old,"sky:renderer.skyBackend,background:renderer.parallaxProof,alert:",1))
p=stage/'index.html';s=p.read_text();import re
p.write_text(re.sub(r'(<meta name="defcon-revision" content=")[^"]+',r'\g<1>'+rev,s,count=1))

for name in ('tactical-radar.mjs','tactical-cockpit.css'):shutil.copyfile(root/name,stage/name)
p=stage/'index.html';s=p.read_text()
s=s.replace('</head>','<link rel="stylesheet" href="./tactical-cockpit.css"></head>',1).replace('>RADAR <span','>RADAR TÁTICO <span',1)
s=s.replace('<div class="scope-key">','<div id="nav-meta"><span>RUMO <strong id="nav-heading">000</strong>°</span><span>1500 u</span></div><div class="scope-key">',1)
s=s.replace('aria-label="Percentual da ala destacado para ataque"','aria-label="Ala: aumentar ataque para cima ou defesa para baixo"',1)
s=s.replace('aria-keyshortcuts="J" title="Mais defesa · J">‹','aria-keyshortcuts="J" title="Mais defesa · J">▾',1).replace('aria-keyshortcuts="K" title="Mais ataque · K">›','aria-keyshortcuts="K" title="Mais ataque · K">▴',1)
p.write_text(s)
p=stage/'app.mjs';s=p.read_text()
s="import {paintRadarGrid,navHeading} from './tactical-radar.mjs';\n"+s
a=s.index(' c.clearRect(0,0,w,h);',s.index('function updateWingConsole'))
b=s.index(" mark(orbitalEye",a)
s=s[:a]+""" paintRadarGrid(c,w,h);
 hudText($('nav-heading'),navHeading(pilot.angle));
"""+s[b:]
p.write_text(s)
