import {arenaEarthArt,drawArenaPortal} from './arena-v9.mjs';
import {activeEarthRaider,earthPassageGate,passageDepth} from './earth-passage.mjs';
import {stationPose,stationCameraZoom} from './orbital-station-3d.mjs';
import {earthBackdropLayout,drawReformHull} from './reform-fleet-art.mjs';
import {v9PlayerBank} from './flight-visual-v9.mjs';
import {drawPremiumMark} from './premium-preview.mjs';
import {tunnelRings} from './rupture-entry.mjs';
import {placeRewardBeacons} from './beacon-layout.mjs';
import {sceneryShower} from './asteroid-showers.mjs';
import {openingAlarmFrame,contactThreat} from './contact-mission.mjs';
import {siegeGate} from './siege-mission.mjs';
import {orbitalEye,orbitalProjection,routePoint,courierCameraTarget,pursuitCameraTarget,fleetCameraTarget,contextualFlightCamera,fleetScreenPoint,fleetUnprojectPoint,projectObjectiveEdge,placeObjectiveMarker,activeObjectiveCourier,earthChannelArrival,earthChannelPoint,EARTH_CHANNEL_SPAN} from './orbital-view.mjs';
import {drawHostilePlanform,drawEarthDispenser,earthDispenserExits,capitalDockScale,drawDockField} from './capital-mesh.mjs';
import {ROCK_LASER} from './rock-laser.mjs';
import {RockFragments,rockFragmentScale,rockFragmentOpacity} from './rock-fragments.mjs';
import {rayExit,impactFrame,ContactBursts} from './impact-visual.mjs';
import {drawPlayerAnomalies} from './gravity-player.mjs';
import {drawImplosion,ShipDestruction} from './player-implosion.mjs';
import {PropulsionFX} from './propulsion-fx.mjs';
import {PlayerWake} from './player-wake.mjs';
import {RenderBudget,pixelRatio} from './render-budget.mjs';
import {turretMount} from './boss.mjs';
import {visualSettings} from './orbital-style.mjs';
import {createGpuSky} from './gpu-sky.mjs';
import {TAU,clamp,dist} from './engine.mjs';
import {shipSpec} from './fleet.mjs';
import {drawCraft,drawEnemyCraft,drawPilotReadability,pilotHullScale,aftNozzle,aftWake,salvoLight,drawHullAvaria} from './craft.mjs';
import {drawScenicRock} from './rock-art.mjs';
import {STAR_PLANES,ROCK_PLANES,starTrail,repeatTile} from './scenery.mjs';
import {earthTexture,earthDisc,drawEarthAndMoon,drawMoon} from './earth.mjs';
import {DESTINATIONS,surveySky,projectSurveyPlanet,surveyEarthRadius,planetRadiusRatio,surveyMoons,drawSideSun,drawDistantPlanet,orbitalPosition,planetScreenPosition} from './solar.mjs';
const wrap=(n,m)=>((n%m)+m)%m;
const SPRITES={player:[95,5,272,415],scout:[490,32,273,356],hunter:[888,0,285,412],gunner:[32,420,400,374],tank:[434,412,389,394],boss:[812,400,429,413],assault:[89,791,290,433],interceptor:[439,817,377,395],guardian:[821,814,419,380]};
function polygon(c,points,fill,stroke){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}}
function circle(c,x,y,r,fill,stroke){c.beginPath();c.arc(x,y,Math.max(.1,r),0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}}
function seeded(seed=9217){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
const PEARL_PALETTE={
 core:['#e8baff','#332445','#9769cc','plasma'],tech:['#a4f4ff','#12456d','#358bdb','player'],ore:['#ffe2a0','#52351e','#d99c3e','gold'],guard:['#8cefff','#153d54','#43adc4','player'],
 repair:['#aaffc1','#193e38','#42b684','player'],capacitor:['#ffe1a0','#553621','#da973c','gold'],
 energy:['#a8b9ff','#202c53','#617ceb','plasma'],coolant:['#abfff2','#124640','#34a28c','player'],
};
const PEARL_MARK={
 core:[],tech:[[[-3,-3],[3,-3],[3,3],[-3,3],[-3,-3]]],ore:[],guard:[[[-4,-2],[0,-4],[4,-2],[3,2],[0,4],[-3,2],[-4,-2]]],
 repair:[[[-4,0],[4,0]],[[0,-4],[0,4]]],capacitor:[[[1,-4],[-2,0],[2,0],[-1,4]]],
 energy:[[[-4,1],[-1,-2],[2,1],[4,-1]]],coolant:[[[0,-4],[0,4]],[[-3.5,-2],[3.5,2]],[[-3.5,2],[3.5,-2]]],
};
function colorThreat(c,x,y,on,q,size,width){
 c.save();c.translate(x,y);c.strokeStyle='#ffd1a3';c.fillStyle='#fff1d6';c.lineWidth=1.5;
 if(on){
  const r=Math.max(17,size+5),s=5;
  c.beginPath();
  for(const dx of [-1,1])for(const dy of [-1,1]){
   c.moveTo(dx*r,dy*(r-s));c.lineTo(dx*r,dy*r);c.lineTo(dx*(r-s),dy*r);
  }
  c.stroke();
 }else{
  c.save();c.rotate(Math.atan2(q.y-y,q.x-x));polygon(c,[[8,0],[-5,-5],[-2,0],[-5,5]],'#ffbf87','#3a2020');c.restore();
 }
 c.font='650 10px system-ui';c.textAlign=x<72?'left':x>width-72?'right':'center';
 c.strokeStyle='#0b1019';c.lineWidth=3.2;c.strokeText('AMEAÇA À BAIA',0,on?Math.max(31,size+15):15);c.fillText('AMEAÇA À BAIA',0,on?Math.max(31,size+15):15);
 c.restore();
}
export class Renderer{
 constructor(canvas,{createCanvas,skyCanvas,sky2dCanvas}={}){
  this.visual=visualSettings();this.rockFragments=new RockFragments();this.shipDestruction=new ShipDestruction();this.contactBursts=new ContactBursts();this.propulsionFX=new PropulsionFX();this.playerWakeFX=new PlayerWake();this.budget=new RenderBudget();this.deviceDpr=undefined;this.canvas=canvas;this.gpuSky=createGpuSky(skyCanvas);this.presentationRevision=0;
  // A lost composited surface must request one fresh scene even during pause.
  const invalidate=()=>{this.presentationRevision++;};
  for(const layer of [canvas,skyCanvas,sky2dCanvas]){
   layer?.addEventListener?.('contextlost',invalidate);
   layer?.addEventListener?.('contextrestored',invalidate);
   layer?.addEventListener?.('webglcontextlost',invalidate);
   layer?.addEventListener?.('webglcontextrestored',invalidate);
  }
  const sky2dContext=sky2dCanvas?.getContext?.('2d',{alpha:false});
  this.sky2dLayer=sky2dContext?{canvas:sky2dCanvas,ctx:sky2dContext}:null;
  this.c=canvas.getContext('2d',{alpha:!!this.gpuSky||!!this.sky2dLayer});this.w=430;this.h=820;this.dpr=1;this.time=0;this.camera={x:0,y:0,zoom:1};this.effects=true;this.wakePaths=[[],[]];this.labels=[];this.atlas=null;
  this.surface=createCanvas||((w,h)=>{if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(w,h);if(typeof document!=='undefined'&&document.createElement){const s=document.createElement('canvas');s.width=w;s.height=h;return s;}return null;});
  const random=seeded();
  const starLayers=(counts,rng)=>counts.flatMap((count,layer)=>Array.from({length:count},()=>({
   x:rng(),y:rng(),r:.45+layer*.17+rng()*.4,layer,alpha:.22+rng()*.5
  })));
  this.stars=starLayers([104,64,44,28,16],random).concat(starLayers([316,176,121,57,32],seeded(7231)));
  this.nebula=null;this.planet=null;this.backdrop=null;this.starTiles=null;this.sky2d=null;this.sky2dTiles=null;this.rockShades=new WeakMap();this.distantPlanetSprites=new Map();this.glows={};for(const [key,color]of Object.entries({player:'#80e8ff',enemy:'#ff6655',gold:'#ffd087',plasma:'#cf9bff',mint:'#81ffd8'}))this.glows[key]=this.makeGlow(color);
  this.rocks=Array.from({length:12},(_,i)=>this.makeRock(1231+i*11));this.scenicRocks=null;
  this.decorativeRocks=[8,5,2].flatMap((count,layer)=>Array.from({length:count},(_,i)=>{
   const anchors=[[.18,.28],[.73,.22],[.58,.77],[.93,.53]];
   const base=anchors[(i+layer*2)%anchors.length];
   return {x:wrap(base[0]+(random()-.5)*(.38-layer*.06),1),y:wrap(base[1]+(random()-.5)*(.42-layer*.06),1),r:[4,11,24][layer]+random()*[6,12,18][layer],layer,sprite:((i+layer)%3)+3*Math.floor(random()*4)};
  }));this.craftSprites=new Map();this.hangarDecks=new Map();this.visibleHangarDecks=new WeakMap();this.hangarHalos=new Map();this.portalTexture=this.makePortalTexture();this.artReady=Promise.resolve(true);
  if(skyCanvas&&typeof Image==='function'){
   const bitmap=new Image();
   bitmap.onload=()=>{this.earthAtlas=bitmap;};
   bitmap.src=new URL('./earth-rotation.webp',import.meta.url).href;
  }
 }
 resetTransientEffects(){
  this.rockFragments.reset();this.shipDestruction.reset();
  this.contactBursts.reset();this.propulsionFX.reset();this.playerWakeFX.reset();
  this.labels.length=0;for(const lane of this.wakePaths)lane.length=0;
 }
 setVisualSettings(values){
  const next=visualSettings(values);
  if(next.stars!==this.visual.stars){this.starTiles=null;this.sky2d=null;this.sky2dTiles=null;}
  if(next.nebula!==this.visual.nebula)this.nebula=null;
  this.visual=next;
 }
 resize(w,h,dpr=1){
  if(this.w===w&&this.h===h&&this.deviceDpr===dpr)return false;
  const sizeChanged=this.w!==w||this.h!==h||this.deviceDpr===undefined;
  this.w=w;this.h=h;this.deviceDpr=dpr;
  if(sizeChanged){this.backdrop=null;this.starTiles=null;this.sky2d=null;this.sky2dTiles=null;}
  this.budget.reset();this.applyRenderBudget();return true;
 }
 applyRenderBudget(){this.dpr=pixelRatio(this.w,this.h,this.deviceDpr,this.budget.quality);const width=Math.round(this.w*this.dpr),height=Math.round(this.h*this.dpr);if(this.canvas.width!==width)this.canvas.width=width;if(this.canvas.height!==height)this.canvas.height=height;this.c.imageSmoothingEnabled=true;this.c.imageSmoothingQuality='high';this.gpuSky?.resize(this.w,this.h,this.dpr*this.budget.quality);}
 observeFrame(ms,active){if(!active){this.budget.reset();return;}if(this.budget.observe(ms))this.applyRenderBudget();}
 pos(x,y){return {x:x-this.camera.x+this.w*.5,y:y-this.camera.y+this.h*.5};}
 screen(p){return fleetScreenPoint(p.x,p.y,this.w,this.h,this.camera.zoom);}
 visible(p,padding=80){const q=this.screen(p);return q.x>-padding&&q.y>-padding&&q.x<this.w+padding&&q.y<this.h+padding;}
 // Conservative screen-space bounds: never discard a beam crossing the viewport.
 // Use world-space padding transformed with the same camera and impact shake.
 visibleSegment(a,b,padding=0){
  const z=this.camera.zoom,dx=this.sceneShiftX||0,dy=this.sceneShiftY||0;
  const x=this.w*.5,y=this.h*.5,p=padding*z+2;
  const ax=x+(a.x+dx-x)*z,ay=y+(a.y+dy-y)*z;
  const bx=x+(b.x+dx-x)*z,by=y+(b.y+dy-y)*z;
  return Math.max(ax,bx)>=-p&&Math.min(ax,bx)<=this.w+p&&Math.max(ay,by)>=-p&&Math.min(ay,by)<=this.h+p;
 }

 floating(x,y,text,color='#f2eee6'){this.labels.push({x,y,text,color,life:1.1});if(this.labels.length>25)this.labels.shift();}
 makeGlow(color){const s=this.surface(96,96);if(!s)return null;const c=s.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,color+'c0');g.addColorStop(.14,color+'65');g.addColorStop(.45,color+'16');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(0,0,96,96);return s;}
 glow(x,y,r,key='player',alpha=1){if(!this.effects||!this.glows[key])return;const c=this.c;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=alpha;c.drawImage(this.glows[key],x-r,y-r,r*2,r*2);c.restore();}
 makeNebula(){
  // Quiet, continuous light fields. No grain grid or pixel speckles.
  const s=this.surface(1024,1024);if(!s)return null;
  const c=s.getContext('2d');
  const clouds=[
   [680,300,420,'#7651b0'],[770,490,360,'#503b87'],
   [385,660,360,'#394c83'],[290,790,280,'#583872'],
   [530,440,290,'#8a609e']
  ];
  c.globalCompositeOperation='source-over';
  c.globalAlpha=this.visual.nebula/145;
  for(const [x,y,r,color] of clouds){
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,color+'30');g.addColorStop(.40,color+'19');
   g.addColorStop(.75,color+'06');g.addColorStop(1,color+'00');
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  return s;
 }
 makePlanet(){
  const s=this.surface(600,600);if(!s)return null;const c=s.getContext('2d'),cx=300,cy=300,r=228;
  const halo=c.createRadialGradient(cx,cy,r*.95,cx,cy,r*1.11);halo.addColorStop(0,'#62c9fb00');halo.addColorStop(.38,'#82d5fa64');halo.addColorStop(.63,'#315c8540');halo.addColorStop(1,'#00000000');circle(c,cx,cy,r*1.11,halo);
  const random=seeded(3201),grid=Float32Array.from({length:128*128},random);
  const noise=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy,fx=tx*tx*(3-2*tx),fy=ty*ty*(3-2*ty),a=grid[(iy&127)*128+(ix&127)],b=grid[(iy&127)*128+((ix+1)&127)],d=grid[((iy+1)&127)*128+(ix&127)],e=grid[((iy+1)&127)*128+((ix+1)&127)];return (a+(b-a)*fx)*(1-fy)+(d+(e-d)*fx)*fy;};
  const pixels=c.createImageData(r*2,r*2),values=pixels.data;
  for(let y=0;y<r*2;y++)for(let x=0;x<r*2;x++){
   const nx=(x-r+.5)/r,ny=(y-r+.5)/r,square=nx*nx+ny*ny;if(square>1)continue;
   const nz=Math.sqrt(1-square),u=Math.atan2(nx,nz),v=Math.asin(ny),detail=noise(u*12+30,v*12+30)*.57+noise(u*36+30,v*36+30)*.28+noise(u*90+30,v*90+30)*.15;
   const terrain=clamp((detail-.35)*2.3,0,1),cloud=clamp((noise(u*22+60,v*20+40)-.57)*3,0,.75),light=.035+Math.pow(Math.max(0,nx*-.62+ny*-.53+nz*.58),1.3)*.91,edge=Math.pow(square,8),i=(y*r*2+x)*4;
   values[i]=(12+terrain*42+cloud*66)*light+edge*5;values[i+1]=(35+terrain*66+cloud*92)*light+edge*12;values[i+2]=(68+terrain*62+cloud*94)*light+edge*23;values[i+3]=255;
  }
  c.putImageData(pixels,cx-r,cy-r);c.lineWidth=1;circle(c,cx,cy,r,null,'#8bc8e43b');return s;
 }
 makeRock(seed){return drawScenicRock(this.surface,Math.floor(seed/11));}
 rock(x,y,r,sprite,alpha=1,combat=false,sceneryShade=null){const c=this.c;
  if(sceneryShade!==null&&!this.scenicRocks)this.scenicRocks=Array.from({length:12},(_,i)=>drawScenicRock(this.surface,i));
  const source=(sceneryShade!==null?this.scenicRocks?.[sprite%12]:null)||this.rocks[sprite%12];if(!source)return;const img=sceneryShade===null?source:this.darkRock(source,sceneryShade);c.save();c.globalAlpha=alpha;c.drawImage(img,x-r*1.2,y-r*1.2,r*2.4,r*2.4);if(combat){c.lineWidth=Math.max(.85,1.1/this.camera.zoom);c.strokeStyle='#e3c8a67a';c.beginPath();c.arc(x,y,r+3,-2.4,-.85);c.moveTo(x+(r+3)*Math.cos(.74),y+(r+3)*Math.sin(.74));c.arc(x,y,r+3,.74,1.26);c.stroke();}c.restore();}
 drawRockCracks(p,rock){
  if(!(rock.hp>0&&rock.maxHp>0&&rock.hp<rock.maxHp))return;
  const c=this.c,r=rock.r,damage=1-rock.hp/rock.maxHp;
  c.save();c.translate(p.x,p.y);c.rotate((rock.seed||0)%7*.81);
  c.lineJoin='round';c.lineCap='round';c.beginPath();
  c.moveTo(-r*.65,-r*.35);c.lineTo(-r*.26,-r*.14);c.lineTo(-r*.11,-r*.31);c.lineTo(r*.12,r*.03);c.lineTo(r*.48,r*.30);
  if(damage>.30){c.moveTo(-r*.11,-r*.31);c.lineTo(r*.20,-r*.50);c.lineTo(r*.34,-r*.38);}
  if(damage>.55){c.moveTo(r*.12,r*.03);c.lineTo(-r*.16,r*.33);c.lineTo(r*.02,r*.61);}
  c.globalAlpha=Math.min(1,.50+damage*.75);c.strokeStyle='#10101d';c.lineWidth=Math.max(1.3,r*.085);c.stroke();
  c.strokeStyle='#d3b8af';c.globalAlpha=.22+damage*.30;c.lineWidth=Math.max(.55,r*.023);c.stroke();c.restore();
 }
 darkRock(source,shade){
  let layers=this.rockShades.get(source);
  if(!layers){layers=new Map();this.rockShades.set(source,layers);}
  if(!layers.has(shade)){
   const bitmap=this.surface(source.width,source.height);
   if(bitmap){const c=bitmap.getContext('2d');c.drawImage(source,0,0);c.globalCompositeOperation='source-atop';c.fillStyle=`rgba(0,0,0,${1-shade})`;c.fillRect(0,0,bitmap.width,bitmap.height);}
   layers.set(shade,bitmap||source);
  }
  return layers.get(shade);
 }
 baseSpace(c,w,h){
  c.fillStyle='#030206';c.fillRect(0,0,w,h);
  const base=c.createRadialGradient(w*.7,h*.25,0,w*.5,h*.5,Math.max(w,h));
  base.addColorStop(0,'#100d1c');base.addColorStop(.48,'#080711');base.addColorStop(1,'#020307');c.fillStyle=base;c.fillRect(0,0,w,h);
  drawSideSun(c,w,h);
 }
 starfield(w,h,limit=1440){
  const colors=[
   ['#f2f4ff','#95c4ff','#c5adff','#d5f3fc'],
   ['#aedbff','#e9d4ff','#a7abff','#fff1da'],
   ['#d4b1ff','#94e2ff','#f0d4fc','#fff5e9'],
   ['#e6faff','#91bdfd','#ffc2df','#d2bcff'],
   ['#c7a9ff','#a6d9ff','#fff0dd','#d5fbf3']
  ];
  const scale=Math.min(1,limit/Math.max(w,h)),tw=Math.max(1,Math.round(w*scale)),th=Math.max(1,Math.round(h*scale));
  const tiles=STAR_PLANES.map(()=>this.surface(tw,th));
  const contexts=tiles.map(tile=>tile?.getContext('2d'));
  for(const [i,s] of this.stars.entries()){
   if(((i*61)%101)>=this.visual.stars*1.01)continue;
   const layer=contexts[s.layer];if(!layer)continue;
   const color=colors[s.layer][i%4],spark=i%7===3;
   const r=Math.max(.54,Math.min(1.24,s.r*.79*(.53+.47*scale)));
   const x=clamp(s.x*tw,2,tw-2),y=clamp(s.y*th,2,th-2);
   const alpha=Math.min(.97,.31+s.alpha*.64+s.layer*.035+(spark?.17:0));
   if(spark&&s.layer>=2){layer.globalAlpha=alpha*.20;circle(layer,x,y,r*1.95,color);}
   layer.globalAlpha=alpha;circle(layer,x,y,r,color);
  }
  // Small, dim rock sprites painted into the same five repeating sheets.
  // The nearest star layer remains far behind the combat plane (0.115 parallax).
  for(let layer=0;layer<tiles.length;layer++){
   const ctx=contexts[layer];if(!ctx)continue;
   const rng=seeded(9011+layer*173);
   for(let i=0;i<2+layer;i++){
    const size=(2.4+layer*.45+rng()*1.4)*scale;
    const x=size+2+rng()*Math.max(1,tw-2*size-4),y=size+2+rng()*Math.max(1,th-2*size-4);
    const sprite=this.rocks[Math.floor(rng()*this.rocks.length)];
    if(sprite){ctx.globalAlpha=.35+layer*.035;ctx.drawImage(this.darkRock(sprite,.30),x-size,y-size,size*2,size*2);}
   }
   ctx.globalAlpha=1;
  }
  return tiles;
 }
 cachedPlanet(planet){
  let asset=this.distantPlanetSprites.get(planet.name);
  if(!asset){const canvas=this.surface(188,188);if(!canvas)return null;asset={canvas,key:-1};this.distantPlanetSprites.set(planet.name,asset);}
  const key=this.effects?Math.floor(this.time):0;
  if(asset.key!==key){
   const ctx=asset.canvas.getContext('2d');ctx.clearRect(0,0,188,188);
   drawDistantPlanet(ctx,{...planet,scale:1},94,94,48,this.time);
   ctx.save();ctx.globalCompositeOperation='source-atop';ctx.fillStyle='#00000054';ctx.fillRect(0,0,188,188);ctx.restore();asset.key=key;
  }
  return asset.canvas;
 }
 drawSkyPlanes(c,w,h,tiles,wake){
  if(this.backdrop)c.drawImage(this.backdrop,0,0,w,h);else this.baseSpace(c,w,h);
  if(this.effects&&this.nebula){const n=Math.max(w,h)*1.15,ox=-Math.max(-w*.09,Math.min(w*.09,this.camera.x*.009)),oy=-Math.max(-h*.09,Math.min(h*.09,this.camera.y*.009));c.save();c.globalAlpha=.8;c.drawImage(this.nebula,w*.62-n*.5+ox,h*.43-n*.5+oy,n,n);c.restore();}
  for(const [i,tile] of tiles.entries()){
   if(!tile||(!this.effects&&i%2===1))continue;
   const factor=STAR_PLANES[i],dx=-this.camera.x*factor,dy=-this.camera.y*factor;
   if(wake&&i===STAR_PLANES.length-1){c.globalAlpha=wake.opacity*.32;repeatTile(c,tile,w,h,dx+wake.x*.6,dy+wake.y*.6);}
   c.globalAlpha=1;repeatTile(c,tile,w,h,dx,dy);
  }
 }
 fallbackSky(c,w,h,wake){
  // Composite the inexpensive-resolution sky as its own visual layer, not a mutable
  // source copied into the playfield every frame. Keep the standalone canvas fallback.
  if(this.sky2dLayer){
   const {canvas,ctx}=this.sky2dLayer;
   if(this.sky2dTiles===null||this.sky2dTiles===undefined){
    const scale=Math.min(1,720/Math.max(w,h,1));
    const pw=Math.max(1,Math.round(w*scale)),ph=Math.max(1,Math.round(h*scale));
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
    this.sky2dTiles=this.starfield(w,h,720);
   }
   ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
   ctx.imageSmoothingQuality='low';ctx.globalAlpha=1;
   this.drawSkyPlanes(ctx,w,h,this.sky2dTiles,wake);
   if(canvas.hidden)canvas.hidden=false;
   c.clearRect(0,0,w,h);
   return;
  }
  if(this.sky2d===null){
   const scale=Math.min(1,720/Math.max(w,h,1));
   if(scale===1)this.sky2d=false;
   else{
    const pw=Math.max(1,Math.round(w*scale)),ph=Math.max(1,Math.round(h*scale));
    const canvas=this.surface(pw,ph),ctx=canvas?.getContext('2d',{alpha:false});
    this.sky2d=ctx?{canvas,ctx}:false;
    if(ctx)this.sky2dTiles=this.starfield(w,h,720);
   }
  }
  if(this.sky2d){
   const {canvas,ctx}=this.sky2d;
   ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
   ctx.imageSmoothingQuality='low';ctx.globalAlpha=1;
   this.drawSkyPlanes(ctx,w,h,this.sky2dTiles,wake);
   c.save();c.imageSmoothingQuality='low';c.drawImage(canvas,0,0,w,h);c.restore();
  }else{
   if(this.starTiles===null)this.starTiles=this.starfield(w,h);
   this.drawSkyPlanes(c,w,h,this.starTiles,wake);
  }
 }
 background(menu,vx=0,vy=0,flight=null,orbitalSeconds=0,reformMode=null){
  const c=this.c,w=this.w,h=this.h;
  if(this.backdrop===null){const scale=Math.min(1,1440/Math.max(w,h)),asset=this.surface(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));if(asset)this.baseSpace(asset.getContext('2d'),asset.width,asset.height);this.backdrop=asset||false;}
  if(this.effects&&this.nebula===null)this.nebula=this.makeNebula()||false;
  if(this.gpuSky&&this.starTiles===null)this.starTiles=this.starfield(w,h);
  const wake=this.effects&&!menu?starTrail(vx,vy,STAR_PLANES[STAR_PLANES.length-1]):null;
  if(this.gpuSky?.draw({w,h,base:this.backdrop,nebula:this.nebula,stars:this.starTiles,camera:this.camera,effects:this.effects,wake})){
   this.skyBackend='WebGL';if(this.sky2dLayer&&!this.sky2dLayer.canvas.hidden)this.sky2dLayer.canvas.hidden=true;c.clearRect(0,0,w,h);
  }else{this.skyBackend='2D';this.fallbackSky(c,w,h,wake);}
  c.globalAlpha=1;
  this.earthChannelSource=null;
  const earth=earthBackdropLayout(w,h);
  if(reformMode&&!menu){
   earth.r=Math.max(earth.r,Math.min(Math.min(w,h)*.146,105));
   const solar=c.createRadialGradient(w*.94,-h*.12,0,w*.94,-h*.12,Math.hypot(w,h)*.51);
   solar.addColorStop(0,'#ffd39549');solar.addColorStop(.29,'#bd7c3c25');solar.addColorStop(1,'#794a2700');c.fillStyle=solar;c.fillRect(0,0,w,h);
  }
  const {x:px,y:py,r}=earth;
  this.earthChannelSource=earth;
  c.save();c.globalAlpha=menu?1:.68;
  if(reformMode&&!menu&&this.arenaEarth===undefined)this.arenaEarth=arenaEarthArt((w,h)=>this.surface(w,h));
  const painted=reformMode&&!menu&&this.arenaEarth?.draw(c,px,py,r,orbitalSeconds);
  if(!painted&&this.earthAtlas)drawEarthAndMoon(c,null,px,py,r,this.effects?this.time:Math.floor(this.time*2)/2,null,this.earthAtlas,false);
  else if(!painted){
   if(this.planet===null)this.planet=earthTexture(this.surface)||false;
   if(this.planet){const key=Math.floor(this.time*(this.effects?6:2));if(this.earthTick!==key){this.earthTick=key;this.earthDisc=earthDisc(this.surface,this.planet,this.time,this.earthDisc,null,false);}drawEarthAndMoon(c,this.planet,px,py,r,this.time,this.earthDisc,null,false);}
  }
  c.restore();
  const shield=this.earthSafety;
  if(shield){
   const impact=shield.impactUntil>orbitalSeconds;
   c.save();c.lineWidth=1.7;
   for(let i=0;i<3;i++){
    c.beginPath();c.arc(px,py,r+4,-2.83+i*.55,-2.43+i*.55);
    c.strokeStyle=i>=3-shield.breaches?'#b5676395':'#b7f9f2d2';c.stroke();
   }
   if(impact){const fade=Math.min(1,(shield.impactUntil-orbitalSeconds)/1.65);c.globalAlpha=fade*.78;c.strokeStyle='#ffd098';c.lineWidth=2.6;c.beginPath();c.ellipse(px,py,r+8+(1-fade)*15,r+5+(1-fade)*11,0,0,Math.PI*2);c.stroke();}
   c.restore();
  }
  for(const rock of this.decorativeRocks){const factor=ROCK_PLANES[rock.layer],x=wrap(rock.x*(w+150)-this.camera.x*factor,w+150)-75,y=wrap(rock.y*(h+150)-this.camera.y*factor,h+150)-75;if(x>-rock.r*1.2&&y>-rock.r*1.2&&x<w+rock.r*1.2&&y<h+rock.r*1.2)this.rock(x,y,rock.r,rock.sprite,1,false,[.15,.26,.38][rock.layer]);}
  // Analytic, bounded decorative showers in the gap between stars and the hull plane.
  // Their lifetime is implicit in the timeline; no gameplay bodies are allocated.
  if(!menu)for(let layer=0;layer<2;layer++)sceneryShower(orbitalSeconds,layer,w,h,(x,y,r,sprite,l)=>{
   if(x+r*1.2<0||x-r*1.2>w||y+r*1.2<0||y-r*1.2>h)return;
   this.rock(x,y,r,sprite,l===0?.60:.82,false,l===0?.26:.38);
  });
  if(menu)this.hero();
 }
 gravityField(field){
  const c=this.c,p=this.pos(field.x,field.y),r=field.r;if(!this.visible(p,r+25))return;
  c.save();
  c.setLineDash([5,9]);c.lineWidth=1.2;c.strokeStyle='#bca9f482';
  for(const scale of [1,.78,.55])circle(c,p.x,p.y,r*scale,null,c.strokeStyle);c.setLineDash([]);
  c.font='10px monospace';c.textAlign='center';c.fillStyle='#d7c7ff';c.fillText('CAMPO GRAVITACIONAL',p.x,p.y-r-8);
  c.restore();
 }
 hero(){const ship=this.menuShip||shipSpec(),c=this.c,w=this.w,h=this.h,compactLandscape=w>h&&h<=490,portrait=w<=640&&h>w;
  // Reserve the left lower area in landscape and the right margin in portrait for the hangar preview.
  const x=compactLandscape?w*.27:portrait?w*.85:w*.75;
  const y=compactLandscape?h*.78:portrait?h*.23:h*.43;
  const s=compactLandscape?Math.min(h*.105,44):portrait?Math.min(w*.106,46):Math.min(w*.085,128);this.glow(x,y,s*2,'player',.2);c.save();c.translate(x,y+Math.sin(this.time*.8)*4);c.rotate(-1.95+Math.sin(this.time*.3)*.025);this.exhaust(s,1,'player',ship.kind);this.ship(c,s,ship.kind);c.restore();c.font='8px monospace';c.fillStyle='#88cadd80';c.textAlign='left';c.fillText(ship.code,x+s*.52,y+s*1.52);}
 ship(c,s,kind='player',hit=0,geometry='rail'){
  const key=[kind,geometry,this.hullShape||'arco',hit>0?1:0].join(':');
  let sprite=this.craftSprites.get(key);
  if(!sprite){const asset=this.surface(448,448);if(!asset){drawCraft(c,s,kind,hit,geometry,this.hullShape);return;}const ctx=asset.getContext('2d');ctx.translate(224,224);drawCraft(ctx,154,kind,hit,geometry,this.hullShape);if(this.craftSprites.size>=48)this.craftSprites.delete(this.craftSprites.keys().next().value);this.craftSprites.set(key,asset);sprite=asset;}
  const span=s*448/154;c.drawImage(sprite,-span/2,-span/2,span,span);
 }

 // Preview-only exhaust: discrete points, never a painted triangular flame.
 exhaust(s=22,power=1,kind='player',craftKind=null,turnRate=0){
  const c=this.c,key=kind==='overload'?'gold':kind==='player'?'player':kind==='mint'?'mint':'enemy';
  c.save();c.globalCompositeOperation='lighter';
  for(const side of [-1,1]){
   const [x,y]=aftNozzle(craftKind||kind,s,side,turnRate);
   for(let i=0;i<5;i++){
    const t=((this.time*5+i*.2)%1),r=Math.max(.7,s*.045)*(1-t*.6);
    c.globalAlpha=(1-t)*.78;const glow=this.glows[key];
    if(glow)c.drawImage(glow,x-t*s*1.1*power-r*3,y-r*3,r*6,r*6);
    else circle(c,x-t*s*1.1*power,y,r,'#dceeff');
   }
  }c.restore();
 }
 capturePlayerWake(game){this.playerWakeFX.capture(game);}
 drawPropulsion(game){
  if(game.playerLaunch&&game.time<.74)return;
  this.playerWakeFX.draw(this.c,game,(x,y)=>this.pos(x,y),this.visual.wake/100);
  if(game.cable?.active?.phase==='hold'){
   const a=this.pos(game.player.x,game.player.y),b=this.pos(game.cable.active.x,game.cable.active.y),ctx=this.c;
   ctx.save();ctx.lineWidth=1.3;ctx.strokeStyle='#b5e8ff';ctx.setLineDash([5,3]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore();
  }
  if(game.mode==='flight'&&game.rewardMarkers?.length){
   const ctx=this.c;ctx.save();ctx.textAlign='center';ctx.font='10px monospace';
   for(const item of game.rewardMarkers){const q=this.pos(item.x,item.y);if(!this.visible(q,30))continue;
    ctx.strokeStyle='#9fe8ec';ctx.lineWidth=1.2;ctx.fillStyle='#385163';ctx.beginPath();ctx.moveTo(q.x,q.y-8);ctx.lineTo(q.x+6,q.y);ctx.lineTo(q.x,q.y+8);ctx.lineTo(q.x-6,q.y);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#cbf5ff';ctx.fillText('DEPÓSITO',q.x,q.y-14);
   }ctx.restore();
  }
  this.propulsionFX.step(game);
  const c=this.c;c.save();c.globalCompositeOperation='lighter';
  for(const fx of this.propulsionFX.particles){
   const p=this.pos(fx.x,fx.y);if(!this.visible(p,20))continue;
   const t=fx.life/fx.total,r=fx.r*(1.1-t*.25);
   c.globalAlpha=t*.82*(fx.intensity??1);const img=this.glows[fx.color];
   if(this.effects&&img)c.drawImage(img,p.x-r*3,p.y-r*3,r*6,r*6);
   c.globalAlpha=t*.9*(fx.intensity??1);circle(c,p.x,p.y,r*.52,fx.color==='enemy'?'#ffd8be':fx.color==='gold'?'#fff0c2':'#e3faff');
  }c.restore();
 }

 playerWake(p,kind,size){
  const count=Math.min(p.trail.length,this.effects&&(this.budget?.quality??1)>=.8?18:9);
  if(!count)return;
  const color=p.overloadTime>0?'#ffd087':'#69d7ff',width=p.overloadTime>0?4.5:2.5;
  for(let lane=0;lane<2;lane++){
   const points=this.wakePaths[lane],side=lane*2-1;
   points[0]=aftWake(p,kind,size,side,points[0]);
   for(let i=0;i<count;i++)points[i+1]=aftWake(p.trail[i],kind,size,side,points[i+1]);
   points.length=count+1;this.trail(points,color,width);
  }
 }
 shieldFilm(p,kind){
  // A field is invisible at rest. Reveal only the struck face, never a hull outline.
  const hit=Math.min(1,Math.max(0,p.shieldFlash/.32));
  if(!(hit>0)||!Number.isFinite(p.shieldHitAngle))return;
  const c=this.c,ratio=p.shield/p.maxShield,color=ratio<.28?'#ffc08d':'#93e8ff';
  const width=(kind==='bastion'||kind==='cyclone')?12:9;
  c.save();c.rotate(p.shieldHitAngle-p.angle);
  const flare=c.createLinearGradient(10,0,26,0);
  flare.addColorStop(0,color+'00');flare.addColorStop(.45,color+'80');flare.addColorStop(.72,'#efffff');flare.addColorStop(1,color+'00');
  c.globalAlpha=hit*hit*.86;
  c.fillStyle=flare;c.beginPath();c.moveTo(10,-width);
  c.quadraticCurveTo(22,-width,25,0);c.quadraticCurveTo(22,width,10,width);
  c.quadraticCurveTo(18,0,10,-width);c.closePath();c.fill();
  c.restore();
 }
 barrelLight(game,p){
  const frame=salvoLight(game.ship?.kind||'player',p.muzzle,game.progression.levels.weapon,p.overloadTime>0);
  if(!frame)return;
  const c=this.c;c.save();c.globalAlpha=frame.alpha;c.globalCompositeOperation='lighter';
  for(const [x,y] of frame.ports){
   const g=c.createLinearGradient(x-2,y,x+frame.length,y);
   g.addColorStop(0,'#f3fbffd8');g.addColorStop(.3,frame.accent+'d4');g.addColorStop(1,frame.accent+'00');
   polygon(c,[[x-2,y-2],[x+frame.length,y],[x-2,y+2],[x+1,y]],g);
   c.fillStyle='#fbffff';c.fillRect(x-.6,y-.8,2.2,1.6);
  }
  c.restore();
 }
 reactionJets(size,p,kind){
  const c=this.c,retro=p.retroLevel||0,lateral=p.rcsLevel||0,anchor=size*pilotHullScale(kind);
  if(retro<.08&&Math.abs(lateral)<.08)return;
  c.save();
  const plume=(x,y,dx,dy)=>{
   const length=Math.hypot(dx,dy)||1,w=Math.max(1,size*.075),nx=-dy/length*w,ny=dx/length*w;
   c.fillStyle='#b0dbfa';c.fillRect(x-w*.66,y-w*.66,w*1.32,w*1.32);
   const g=c.createLinearGradient(x,y,x+dx,y+dy);
   g.addColorStop(0,'#f0fbfff0');g.addColorStop(.32,'#93ddffac');g.addColorStop(1,'#ac8bff00');
   polygon(c,[[x+nx,y+ny],[x+dx,y+dy],[x-nx,y-ny]],g);
  };
  // Exhaust points away from the impulse. Axial reverse and lateral correction are distinct.
  if(retro>=.08)for(const side of [-1,1]){
   const n=size*(.20+.50*retro);plume(anchor*.12,side*anchor*.49,n,0);
  }
  if(Math.abs(lateral)>=.08){
   const side=Math.sign(lateral),n=size*(.20+.47*Math.abs(lateral));
   plume(-anchor*.12,side*anchor*.67,0,side*n);
  }
  c.restore();
 }
 trail(points,color,width){if(points.length<2)return;const c=this.c;c.lineCap='round';for(let i=1;i<points.length;i++){const a=this.pos(points[i-1].x,points[i-1].y),b=this.pos(points[i].x,points[i].y),t=1-i/points.length;c.globalAlpha=t*.45;c.strokeStyle=color;c.lineWidth=Math.max(.3,width*t*t);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();if(this.effects&&i<8){c.strokeStyle='#e0faff';c.lineWidth=Math.max(.3,width*.14*t);c.globalAlpha=t*.28;c.stroke();}}c.globalAlpha=1;c.lineCap='butt';}
 // One reusable pre-rendered luminous ring; no per-enemy shadowBlur.
 makePortalTexture(){
  const img=this.surface(192,192);if(!img)return null;
  const c=img.getContext('2d');c.translate(96,96);
  const g=c.createRadialGradient(0,0,48,0,0,93);
  g.addColorStop(0,'#ae63ff00');g.addColorStop(.35,'#a34aff05');
  g.addColorStop(.55,'#b14fff65');g.addColorStop(.64,'#d1a4ffed');
  g.addColorStop(.69,'#f3deffff');g.addColorStop(.74,'#ba7bffab');
  g.addColorStop(.88,'#9b48ff25');g.addColorStop(1,'#8b36ff00');
  circle(c,0,0,93,g);
  c.lineWidth=2;c.strokeStyle='#f1d8ffb8';
  for(let i=0;i<9;i++){const a=i*TAU/9;c.beginPath();c.arc(0,0,76,a,a+.24);c.stroke();}
  return img;
 }
 portal(p,r,elapsed,duration){
  const c=this.c,t=clamp(elapsed/Math.max(.01,duration),0,1);
  if(this.reformArt){
   const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
   drawArenaPortal(c,p.x,p.y,(r+17)*(1.04-t*.22),reduce?0:elapsed,'hostile',this.effects,Math.sin(Math.PI*Math.min(.99,.17+t*.83))*.92);
   return;
  }

  c.save();c.translate(p.x,p.y);
  for(const ring of tunnelRings(t,r+31,elapsed*6,this.effects)){
   if(this.effects&&this.portalTexture){
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(const pt of ring.points){minX=Math.min(minX,pt.x);maxX=Math.max(maxX,pt.x);minY=Math.min(minY,pt.y);maxY=Math.max(maxY,pt.y);}
    const w=maxX-minX,h=maxY-minY;
    c.globalAlpha=ring.alpha*.74;c.drawImage(this.portalTexture,minX-w*.16,minY-h*.16,w*1.32,h*1.32);
   }
   c.globalAlpha=ring.alpha;c.beginPath();
   ring.points.forEach(({x,y},k)=>k?c.lineTo(x,y):c.moveTo(x,y));
   if(this.effects){c.strokeStyle='#7b54db';c.lineWidth=5;c.stroke();}
   c.strokeStyle='#e4d1ff';c.lineWidth=this.effects?1.5:2;c.stroke();
  }
  c.restore();
 }
 enemy(e){
  const c=this.c,orbital=e.warning>0&&e.orbitalEntry;let model=null;
  if(orbital)model=routePoint(orbital,1-e.warning/(e.entryDuration||1.3));
  const p=this.pos(model?.x??e.x,model?.y??e.y);if(!this.visible(p))return;
  let scale=model?.scale??1;
  if(e.warning>0&&!orbital){
    const duration=e.entryDuration||1.2;
    const elapsed=duration-e.warning,progress=clamp(1-e.warning/.8,0,1);
    scale=progress*progress*(3-2*progress);
    this.portal(p,e.r,elapsed,duration);
    if(scale<=0)return;
    p.y+=14*(1-scale);
  }
  if(model){
   const prev=routePoint(orbital,Math.max(0,1-e.warning/(e.entryDuration||1.3)-.15)),tail=this.pos(prev.x,prev.y);
   c.save();c.strokeStyle='#d5adff9b';c.lineWidth=Math.max(1,scale*1.9);c.beginPath();c.moveTo(tail.x,tail.y);c.lineTo(p.x,p.y);c.stroke();c.restore();
  }
  this.glow(p.x,p.y,e.r*2*scale,'enemy',.11*scale);c.save();c.translate(p.x,p.y);c.scale(scale,scale);c.rotate(e.angle);if(e.earthDive&&this.earthGateView){const depth=Math.max(passageDepth(e,this.earthGateView),e.depth||0);c.scale(1-depth*.42,1-depth*.42);}if(e.reformRank!=null)drawReformHull(c,e.r*.9,e.reformRank,{tilt:0,roll:0,hit:e.hit});else drawEnemyCraft(c,e.r*(e.tier===3?.95:e.tier===2?.88:.8),e.type,e.hit,e.geometry);c.rotate((e.aimAngle??e.angle)-e.angle);
  if(e.fire<.78 && e.warning<=0){
   const charge=clamp(1-e.fire/.78,0,1);
   circle(c,e.r,0,2+charge*2.3,'#ffd79b');
   c.strokeStyle='#ffbd897d';c.lineWidth=1.15;c.setLineDash([4,8]);c.beginPath();c.moveTo(e.r,0);c.lineTo(e.r+155,0);c.stroke();c.setLineDash([]);}c.restore();if(e.warning>0)return;if(e.tier>1){c.fillStyle=e.tier===3?'#ffc28f':'#efb2ff';c.font='8px monospace';c.textAlign='center';c.fillText('N'+e.tier,p.x,p.y+e.r+14);}if(e.carrier){c.save();c.translate(p.x,p.y);c.strokeStyle='#f1d26f';c.lineWidth=1.5;c.beginPath();c.moveTo(-5,-e.r-8);c.lineTo(0,-e.r-13);c.lineTo(5,-e.r-8);c.stroke();c.restore();}if(e.hp<e.maxHp){c.fillStyle='#0009';c.fillRect(p.x-e.r,p.y-e.r-16,e.r*2,3);c.fillStyle='#ff775a';c.fillRect(p.x-e.r,p.y-e.r-16,e.r*2*(e.hp/e.maxHp),2);}
 }
 threat(e,p){
  const c=this.c,d=dist(e,p);if(e.warning>0||d>620)return;const s=this.screen(this.pos(e.x,e.y)),center=this.screen(this.pos(p.x,p.y)),on=s.x>20&&s.x<this.w-20&&s.y>125&&s.y<this.h-115,a=Math.atan2(s.y-center.y,s.x-center.x),danger=clamp(1-d/620,.1,1);c.save();c.globalAlpha=.32+danger*.62;c.strokeStyle='#ff665d';c.fillStyle='#ff665d';c.lineWidth=danger>.6?1.8:1;
  if(on){const r=e.r*this.camera.zoom+17;c.translate(s.x,s.y);for(let k=0;k<(danger>.5?3:2);k++){const theta=k*TAU/3+this.time*.2;c.beginPath();c.arc(0,0,r+k*3,theta-.17,theta+.17);c.stroke();}}
  else{const dx=Math.cos(a),dy=Math.sin(a),rx=(this.w*.5-22)/(Math.abs(dx)||.001),ry=(this.h*.5-135)/(Math.abs(dy)||.001),len=Math.max(35,Math.min(rx,ry)),x=clamp(center.x+dx*len,18,this.w-18),y=clamp(center.y+dy*len,138,this.h-120);c.translate(x,y);c.rotate(a);const size=7+danger*5;polygon(c,[[size,0],[-size*.5,-size*.65],[-size*.08,0],[-size*.5,size*.65]],'#ff665d');if(danger>.45){c.translate(-11,0);polygon(c,[[5,0],[-3,-4],[-1,0],[-3,4]],'#ff665d');}}c.restore();
 }
 laser(shot,hostile=false){
  const c=this.c,s=this.pos(shot.x,shot.y);if(!this.visible(s,65))return;const angle=Math.atan2(shot.vy,shot.vx),key=hostile?'enemy':shot.overload?'gold':shot.weapon==='rail'?'plasma':shot.color==='#81ffd8'?'mint':'player';
  this.glow(s.x,s.y,hostile?23:shot.overload?44:shot.weapon==='rail'?34:19,key,hostile?.73:shot.overload?.95:.62);c.save();c.translate(s.x,s.y);c.rotate(angle);
  if(shot.kind==='missile'){const g=c.createLinearGradient(-5,0,-58,0);g.addColorStop(0,'#fff4c5');g.addColorStop(.15,'#ffb765c0');g.addColorStop(1,'#ff4f2d00');polygon(c,[[-4,-4],[-58,0],[-4,4]],g);polygon(c,[[11,0],[-6,-4],[-4,0],[-6,4]],'#ffb087','#fff2d9');}
  else{c.lineCap='round';const length=shot.weapon==='rail'?44:shot.overload?32:hostile?23:25,color=hostile?'#ff794d':shot.overload?'#ffce7d':shot.color||'#80e8ff';c.beginPath();c.moveTo(5,0);c.lineTo(-length,0);if(this.effects){c.globalCompositeOperation='lighter';c.strokeStyle=color+'22';c.lineWidth=shot.overload?16:11;c.stroke();c.strokeStyle=color+'66';c.lineWidth=shot.overload?8:5;c.stroke();}c.strokeStyle=color;c.lineWidth=hostile?3.5:shot.weapon==='rail'?4:3;c.stroke();c.strokeStyle=hostile?'#ffe7b2':'#f0fdff';c.lineWidth=hostile?1.65:1.6;c.stroke();}
  c.restore();
 }
 beam(beam){const c=this.c,s=this.pos(beam.x,beam.y),dx=Math.cos(beam.angle),dy=Math.sin(beam.angle),tx=this.sceneShiftX||0,ty=this.sceneShiftY||0,start=this.screen({x:s.x+tx,y:s.y+ty}),edge=rayExit(start.x,start.y,dx,dy,this.w,this.h);if(!edge)return;const end=fleetUnprojectPoint(edge.x,edge.y,this.w,this.h,this.camera.zoom);c.save();c.beginPath();c.moveTo(s.x,s.y);c.lineTo(end.x-tx,end.y-ty);if(beam.warning>0){
   const locked=beam.locked===true;
   c.strokeStyle=locked?'#ff80584d':'#ff997522';c.lineWidth=beam.width*2+8;c.stroke();
   c.strokeStyle=locked?'#ffd2ac':'#ffb391aa';c.lineWidth=locked?2:1;
   if(!locked)c.setLineDash([9,9]);c.stroke();c.setLineDash([]);
   this.glow(s.x,s.y,locked?43:35,'enemy',1-beam.warning/1.05);
  }else{c.globalCompositeOperation='lighter';c.strokeStyle='#ff654329';c.lineWidth=34;c.stroke();c.strokeStyle='#ff875f88';c.lineWidth=17;c.stroke();c.strokeStyle='#ffd2b8';c.lineWidth=7;c.stroke();c.strokeStyle='#fffdf2';c.lineWidth=2.5;c.stroke();}c.restore();}
 bomb(bomb){const c=this.c,s=this.pos(bomb.x,bomb.y);if(!this.visible(s,bomb.r))return;c.save();c.translate(s.x,s.y);const r=bomb.bodyR||9,t=1-bomb.fuse/bomb.total;this.glow(s.x,s.y,30,'gold',.35);c.save();c.rotate(this.time*1.5);polygon(c,[[r,0],[r*.4,-r*.85],[-r*.65,-r*.65],[-r,0],[-r*.65,r*.65],[r*.4,r*.85]],'#46333b','#ffac73');c.fillStyle='#ffd1a2';c.fillRect(-3,-1,6,2);c.restore();if(bomb.primed){circle(c,0,0,bomb.r,null,'#ff9a6570');c.strokeStyle='#ffbd89';c.lineWidth=2;c.beginPath();c.arc(0,0,bomb.r,-Math.PI/2,-Math.PI/2+TAU*t);c.stroke();c.font='11px monospace';c.fillStyle='#ffdfc5';c.textAlign='center';c.fillText(bomb.fuse.toFixed(1),0,-r-10);}c.restore();}
 targetMarker(game){const p=game.player;if(!p.targetId)return;const e=p.targetId==='boss'?game.boss:p.targetId==='hive-carrier'?game.hostileCarrier:game.enemies.find(e=>e.id===p.targetId&&!e.dead);if(!e)return;const s=this.pos(e.x,e.y);if(!this.visible(s))return;const c=this.c,r=e.r+11;c.strokeStyle=p.overloadTime>0?'#ffe0a0':'#83f0ffbd';c.lineWidth=1.2;for(const [x,y]of[[-1,-1],[1,-1],[-1,1],[1,1]]){c.beginPath();c.moveTo(s.x+x*r,s.y+y*(r-7));c.lineTo(s.x+x*r,s.y+y*r);c.lineTo(s.x+x*(r-7),s.y+y*r);c.stroke();}}
 particle(fx){
  const s=this.pos(fx.x,fx.y);if(!this.visible(s,48))return;
  const c=this.c,t=clamp(fx.life/fx.total,0,1);
  c.save();
  if(fx.kind==='smoke'){
   c.globalAlpha=t*.12;const img=this.glows.plasma,r=fx.r*(2+(1-t)*3);
   if(img)c.drawImage(img,s.x-r,s.y-r,2*r,2*r);
  }else if(fx.kind==='asteroid-fragment'){
   const scale=rockFragmentScale(fx.z),r=Math.min(10,fx.r*scale),q=fx.shape;
   c.globalAlpha=rockFragmentOpacity(fx);
   c.translate(s.x,s.y);c.rotate(fx.angle);
   const a=[-r*.96,-r*q*.65],b=[-r*.54,-r*q],d=[r*.83,r*q*.69],e=[-r*.63,r*q];
   polygon(c,[a,b,[r*.73,-r*q*.79],[r*.97,-r*q*.30],d,[r*.32,r*q],e,[-r*.89,r*q*.58]],fx.color);
   polygon(c,[a,b,[r*.73,-r*q*.79],[r*.10,-r*q*.21]],'#e3d0e56b');
   polygon(c,[[r*.10,-r*q*.21],[r*.97,-r*q*.30],d,[r*.32,r*q],e],'#25243c79');
  }else if(fx.kind==='debris'){
   c.globalAlpha=t;c.translate(s.x,s.y);c.rotate(fx.angle+this.time*(2+fx.r));
   const r=fx.r;
   polygon(c,[[-r*.9,-r*.24],[r*.8,-r*.44],[r*.43,r*.42],[-r*.4,r*.3]],'#77869e');
   c.strokeStyle=fx.color;c.lineWidth=.7;c.beginPath();c.moveTo(-r*.9,-r*.24);c.lineTo(r*.8,-r*.44);c.stroke();
  }else{
   c.globalCompositeOperation='lighter';c.translate(s.x,s.y);c.rotate(Math.atan2(fx.vy,fx.vx));
   const length=Math.max(2,Math.min(17,Math.hypot(fx.vx,fx.vy)*.038))*t,r=Math.max(.5,fx.r*.34);
   c.globalAlpha=t*t*.35;polygon(c,[[r,0],[-length,-r*1.5],[-length*.5,0],[-length,r*1.5]],fx.color);
   c.globalAlpha=t*.92;polygon(c,[[r,0],[-length*.72,-r*.45],[-length*.72,r*.45]],'#fff1d8');
  }
  c.restore();
 }
 pickup(loot){
  const c=this.c,s=this.pos(loot.x,loot.y),kind=loot.type;
  if(!this.visible(s,28))return;
  const [rim,body,facet,glow]=PEARL_PALETTE[kind]??PEARL_PALETTE.energy;
  this.glow(s.x,s.y,23,glow,.58);
  c.save();c.translate(s.x,s.y);c.globalAlpha=loot.life<4?.65+.30*Math.sin(this.time*9):1;
  c.lineWidth=.8;const shape=kind==='core'?[[0,-12],[7,-5],[7,5],[0,12],[-7,5],[-7,-5]]:kind==='tech'?[[-6,-8],[6,-8],[9,-5],[9,5],[6,8],[-6,8],[-9,5],[-9,-5]]:kind==='ore'?[[-8,-5],[-2,-10],[7,-7],[10,1],[3,10],[-7,7]]:kind==='guard'?[[0,-10],[9,-6],[7,5],[0,11],[-7,5],[-9,-6]]:[[0,-10],[7,-7],[10,-1],[7,7],[0,10],[-7,7],[-10,-1],[-7,-7]];
  polygon(c,shape,body,rim);
  polygon(c,[[0,-8],[6,-5],[7,0],[3,5],[0,8],[-6,4],[-7,-1],[-5,-5]],facet);
  polygon(c,[[-7,-1],[-5,-5],[0,-8],[6,-5],[1,-3],[-3,1]],'#f6f8ff88');
  c.strokeStyle='#f6f8ff';c.lineWidth=1.15;c.lineCap='round';c.lineJoin='round';c.beginPath();
  const mark=PEARL_MARK[kind]??PEARL_MARK.energy;
  for(const [[x,y],...rest] of mark){c.moveTo(x,y);for(const [tx,ty] of rest)c.lineTo(tx,ty);}
  c.stroke();c.restore();
 }
 rewardBeacons(game){
  const p=game.player,c=this.c,items=game.pickups.filter(l=>l.life>3&&!this.visible(this.pos(l.x,l.y),25)).sort((a,b)=>(a.type==='guard'&&p.shield<p.maxShield*.4?-10000:0)+dist(p,a)-((b.type==='guard'&&p.shield<p.maxShield*.4?-10000:0)+dist(p,b))).slice(0,3);
  const center=this.screen(this.pos(p.x,p.y)),anchors=[];
  for(const l of items){
   const target=this.screen(this.pos(l.x,l.y)),dx=target.x-center.x,dy=target.y-center.y,a=Math.atan2(dy,dx),rx=(this.w*.5-27)/Math.max(.001,Math.abs(Math.cos(a))),ry=(dy<0?center.y-245:this.h-105-center.y)/Math.max(.001,Math.abs(Math.sin(a))),len=Math.max(35,Math.min(rx,ry)),x=clamp(center.x+Math.cos(a)*len,27,this.w-27),y=clamp(center.y+Math.sin(a)*len,245,this.h-95);
   const label=({guard:'ESCUDO',core:'PLASMA',tech:'TECNOLOGIA',ore:'MINÉRIO',repair:'REPARO',capacitor:'CAPACITOR',coolant:'RECARGA',energy:'ENERGIA'})[l.type]||'ITEM';
   anchors.push({l,x,y,a,label});
  }
  for(const {l,x,y,a,label} of placeRewardBeacons(anchors,this.w,this.h)){
   const color=l.type==='guard'?'#80e8ff':l.type==='core'?'#cf9bff':l.type==='tech'?'#9deeff':l.type==='repair'?'#87f6b1':'#ffd087';
   this.glow(x,y,23,l.type==='core'?'plasma':l.type==='capacitor'?'gold':'player',.8);c.save();c.translate(x,y);c.rotate(a);polygon(c,[[8,0],[-3,-5],[-1,0],[-3,5]],color);c.restore();
   c.font='8px monospace';c.textAlign='center';c.fillStyle=color;c.fillText(({guard:'⬡',core:'◇',tech:'▣',ore:'◆',repair:'+',capacitor:'ϟ',coolant:'✳',energy:'ϟ'})[l.type]||'◇',x,y+18);c.fillText(label,x,y+30);
  }
 }
 paintHangarDeck(c,ship){
  const color=ship.color;c.fillStyle='#090914';c.fillRect(0,0,640,290);
  const bg=c.createRadialGradient(320,142,10,320,142,245);bg.addColorStop(0,color+'17');bg.addColorStop(1,color+'00');c.fillStyle=bg;c.fillRect(0,0,640,290);
  c.strokeStyle=color+'14';c.lineWidth=1;for(let i=0;i<12;i++){c.beginPath();c.moveTo(i*64,190);c.lineTo(320+(i*64-320)*1.8,290);c.stroke();}
  for(let y=200;y<290;y+=21){c.beginPath();c.moveTo(0,y);c.lineTo(640,y);c.stroke();}
  c.save();c.translate(320,220);c.scale(1,.22);circle(c,0,0,178,'#101626',color+'4a');circle(c,0,0,157,null,color+'28');c.restore();
  c.font='11px monospace';c.fillStyle=color;c.textAlign='left';c.fillText(ship.code+' / NÍVEL BASE 1',25,28);c.textAlign='right';c.fillStyle='#8192ad';c.fillText('INSPEÇÃO · CAMPO ATIVO',615,28);c.font='9px monospace';c.textAlign='center';c.fillText('ESCUDO '+ship.shield+' · '+ship.role.toUpperCase(),320,274);
 }
 paintHangarHalo(c,color,x,y){
  c.save();c.shadowColor=color;c.shadowBlur=14;c.strokeStyle=color+'55';c.lineWidth=.8;circle(c,x,y,112,null,c.strokeStyle);c.restore();
 }
 hangar(canvas,ship,dt=0,backCanvas=null){
  const c=canvas.getContext('2d');if(canvas.width!==640){canvas.width=640;canvas.height=290;}
  this.hangarTime=(this.hangarTime||0)+dt;
  this.hangarPending=(this.hangarPending||0)+dt;
  if(dt>0&&canvas===this.lastHangarCanvas&&this.hangarPending+1e-4<1/30)return;
  this.hangarPending=dt>0?Math.max(0,this.hangarPending-1/30)%(.034):0;
  const t=this.hangarTime,color=ship.color,key=ship.id;
  this.lastHangarCanvas=canvas;
  if(backCanvas){
   if(backCanvas.width!==640){backCanvas.width=640;backCanvas.height=290;}
   if(this.visibleHangarDecks.get(backCanvas)!==key){
    this.paintHangarDeck(backCanvas.getContext('2d'),ship);
    this.visibleHangarDecks.set(backCanvas,key);
   }
   c.clearRect(0,0,640,290);
  }else{
   if(!this.hangarDecks.has(key)){
    const raster=this.surface(640,290);
    if(raster)this.paintHangarDeck(raster.getContext('2d'),ship);
    this.hangarDecks.set(key,raster||null);
   }
   const deck=this.hangarDecks.get(key);
   if(deck)c.drawImage(deck,0,0);else this.paintHangarDeck(c,ship);
  }
  if(!this.hangarHalos.has(color)){
   const raster=this.surface(272,272);
   if(raster)this.paintHangarHalo(raster.getContext('2d'),color,136,136);
   this.hangarHalos.set(color,raster||null);
  }
  const halo=this.hangarHalos.get(color),y=136+Math.sin(t*1.5)*4;
  if(halo)c.drawImage(halo,184,y-136);else this.paintHangarHalo(c,color,320,y);
  c.save();c.translate(320,y);c.rotate(-.23+t*.18);if(this.reformArt)drawReformHull(c,105,0,{pilot:true,kind:ship.kind,shape:this.hullShape,tilt:.55,roll:this.effects?Math.sin(t*.85)*.58:0,effects:this.effects});else this.ship(c,82,ship.kind);drawPremiumMark(c,82,this.premiumVisual);c.restore();
 }
 escort(e,game){
  const c=this.c,s=this.pos(e.x,e.y),color=e.role==='interceptor'?'#cfb2ff':e.role==='guardian'?'#81ffd8':'#80e8ff';
  if(e.role==='assault'&&e.hp<=0)return;
  const body=this.visibleSegment(s,s,80);
  if(body){
   c.save();c.translate(s.x,s.y);c.rotate(e.angle);if(game?.reform)drawReformHull(c,e.role==='assault'?9:7,0,{ally:true,tilt:0,kind:'lancer',shape:this.hullShape,hit:e.invul>0?e.flash:0});else this.ship(c,e.role==='assault'?9:4,e.role,e.invul>0?e.flash:0);c.restore();
   if(e.role==='assault'){c.fillStyle='#193441';c.fillRect(s.x-10,s.y+13,20,2);c.fillStyle=color;c.fillRect(s.x-10,s.y+13,20*e.hp/e.maxHp,2);}
   if(e.flash>0)circle(c,s.x,s.y,e.role==='assault'?15:10,null,color);
  }
  for(const beam of e.beams){
   const target=this.pos(beam.x,beam.y);
   if(!this.visibleSegment(s,target,12))continue;
   c.save();c.globalAlpha=beam.life/.22;c.strokeStyle=color;c.lineWidth=1.5;c.beginPath();c.moveTo(s.x,s.y);c.lineTo(target.x,target.y);c.stroke();circle(c,target.x,target.y,5,null,color);c.restore();
  }
  if(body&&e.role==='guardian')for(let i=0;i<e.chargeMax;i++){c.fillStyle=i<e.charges?color:'#365047';c.fillRect(s.x-5+i*4,s.y+9,3,2);}
 }

 guideHighlight(game){
  if(!this.guideFocus||this.time>this.guideUntil)return;
  const focus=this.guideFocus,p=game.player,e=game.escorts.find(e=>e.role===focus)||game.enemies.find(e=>e.type===focus&&!e.dead)||(focus==='boss'?game.boss:null)||p,s=this.pos(e.x,e.y),c=this.c;
  const r=e===p?46:e.role?35:(e.r||20)+20;c.save();c.lineWidth=1.5;c.strokeStyle='#d8f7ff';c.setLineDash([6,5]);circle(c,s.x,s.y,r+Math.sin(this.time*3)*2,null,c.strokeStyle);c.setLineDash([]);c.font='9px monospace';c.fillStyle='#d8f7ff';c.textAlign='center';c.fillText(e.role?{assault:'VÓRTEX',interceptor:'PRISMA',guardian:'ÉGIDE'}[e.role]:'SISTEMA EM DESTAQUE',s.x,s.y+r+15);c.restore();
 }
 drawHostileCarrier(game,reduced,h){
  if(!h)return;
  const c=this.c,q=this.pos(h.x,h.y),v=h.variant;
  if(h.dead)return;
  if(!this.visible(q,Math.max(240,h.r*1.9)))return;
  const lit=game.time<h.bayUntil;
  this.glow(q.x,q.y,145*h.r/v.r,h.alarm!==null?'enemy':'plasma',lit?.46:.28);
  c.save();c.translate(q.x,q.y);
  drawHostilePlanform(c,v.id,h.r/64,h.angle,{keel:'#181a2e',armor:h.hit?'#885663':'#293344',blue:'#23364a',bridge:'#718aa1',ridge:v.id==='manta'?'#566786':v.id==='forja'?'#725b51':'#654e5c',bay:lit?'#292b47':'#101c2a',glow:lit?v.hot:v.accent,edge:v.accent+'a8'});
  c.restore();
  c.save();c.font='bold 9px monospace';c.textAlign='center';c.fillStyle=v.hot;c.fillText(h.relief?'2º '+v.label:v.label,q.x,q.y+h.r*.91+12);
  c.fillStyle='#1b1322';c.fillRect(q.x-42,q.y+h.r*.91+17,84,4);c.fillStyle=v.accent;c.fillRect(q.x-42,q.y+h.r*.91+17,84*h.hp/h.maxHp,3);c.restore();
 }
 drawEarthChannel(game,reduced){
  const window=earthChannelArrival(game),earth=this.earthChannelSource;
  if(!window||!earth)return;
  const d=game.orbitalDock,c=this.c,[ox,oy]=earthDispenserExits[window.slot]??[0,-79],outlet=this.pos(d.x+ox*capitalDockScale(d),d.y+oy*capitalDockScale(d));
  if(!this.visible(outlet,64))return;
  const end=this.screen(outlet),dx=end.x-earth.x,dy=end.y-earth.y,length=Math.hypot(dx,dy);
  if(length<earth.r+20)return;
  const from=fleetUnprojectPoint(earth.x+dx/length*earth.r*.89,earth.y+dy/length*earth.r*.89,this.w,this.h,this.camera.zoom);
  const width=Math.min(15,length*.049)/this.camera.zoom,phase=reduced?.24:window.age;
  const fade=Math.min(1,window.age/.11+.1)*Math.max(0,(EARTH_CHANNEL_SPAN-window.age)/EARTH_CHANNEL_SPAN);
  c.save();c.lineCap='round';c.lineWidth=.68/this.camera.zoom;
  const shades=reduced?['#8ecbff']:['#71c1ff','#c2adff','#a9f4fd'];
  for(const [i,color] of shades.entries()){
   c.beginPath();c.strokeStyle=color;c.globalAlpha=fade*(i===1?.35:.50);
   const steps=reduced?22:34;
   for(let j=0;j<=steps;j++){const p=earthChannelPoint(from,outlet,j/steps,phase,i,width);if(j)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y);}
   c.stroke();
  }
  c.restore();
 }
 drawEarthPassage(game,reduced){
  const gate=earthPassageGate(game);this.earthGateView=gate;
  if(!gate)return;
  const c=this.c,p=this.pos(gate.x,gate.y),earth=this.earthChannelSource;
  if(!earth||!this.visible(p,70))return;
  const dest=fleetUnprojectPoint(earth.x,earth.y,this.w,this.h,this.camera.zoom);
  const length=Math.hypot(dest.x-p.x,dest.y-p.y);
  const a=Math.atan2(dest.y-p.y,dest.x-p.x),t=game.time,flash=game.earthPassage.dischargeUntil>t,flow=reduced?.25:t;
  c.save();c.lineCap='round';
  if(length>65){
   const grad=c.createLinearGradient(p.x,p.y,dest.x,dest.y);
   grad.addColorStop(0,flash?'#cffdfb94':'#6fdff173');grad.addColorStop(.54,'#5dabb93b');grad.addColorStop(1,'#87c9ed12');
   for(const side of [-1,1]){
    c.strokeStyle=grad;c.lineWidth=side===1?2.2:1.5;c.beginPath();c.moveTo(p.x,p.y);
    for(let i=1;i<=24;i++){
     const u=i/24,amp=(reduced?7:13)*Math.sin(u*Math.PI),wave=Math.sin(u*8.5-flow*2+side*1.5)*amp;
     c.lineTo(p.x+(dest.x-p.x)*u+Math.sin(a)*wave,p.y+(dest.y-p.y)*u-Math.cos(a)*wave);
    }
    c.stroke();
   }
  }
  if(game.reform){c.restore();drawArenaPortal(c,p.x,p.y,gate.r*1.23,flow,'earth',this.effects,flash?1:.90);return;}
  c.translate(p.x,p.y);c.rotate(a);
  const iris=c.createRadialGradient(0,0,2,0,0,gate.r*1.75);
  iris.addColorStop(0,'#071b26da');iris.addColorStop(.47,'#12375ba8');iris.addColorStop(.72,flash?'#e6fcfe83':'#5be1f040');iris.addColorStop(1,'#3a9aca00');
  c.fillStyle=iris;c.beginPath();c.ellipse(0,0,gate.r*1.65,gate.r*1.07,0,0,Math.PI*2);c.fill();
  for(let ring=0;ring<5;ring++){
   const f=((ring/5)+flow*.38)%1,r=gate.r*(.37+f*.82);
   c.lineWidth=.9+(1-f)*1.4;c.strokeStyle=flash?'#d5ffff':'#7eeaee';
   c.globalAlpha=(1-f)*.60+.18;
   c.beginPath();c.ellipse((1-f)*gate.r*.35,0,r,r*.65,Math.sin(f*Math.PI)*.17,flow+ring*.55,flow+ring*.55+Math.PI*1.52);c.stroke();
  }
  c.globalAlpha=1;c.restore();
 }
 drawOrbitalDock(game,reduced){
  const d=game.orbitalDock;if(!d)return;
  const c=this.c,q=this.pos(d.x,d.y),active=d.hp>0,player=game.player;
  if(!this.visible(q,Math.max(180,d.r*1.6))){
   if(Math.hypot(d.x-player.x,d.y-player.y)<1020){
    const x=clamp(q.x,75,this.w-75),y=clamp(q.y,100,this.h-98);
    c.save();c.fillStyle=active?'#b8eafe':'#ffd394';c.font='bold 9px monospace';c.textAlign='center';
    c.fillText(active?'BASE ORBITAL':'BASE AVARIADA',x,y);c.restore();
   }
   return;
  }
  this.glow(q.x,q.y,137*capitalDockScale(d),'player',active?.2:.04);
  const alarm=openingAlarmFrame(game,reduced);
  c.save();c.translate(q.x+(alarm?.dx||0),q.y+(alarm?.dy||0));c.rotate(game.reform?0:alarm?.roll||0);c.scale(capitalDockScale(d),capitalDockScale(d));
  drawEarthDispenser(c,{active,hit:d.hit>0,integrity:d.hp/d.maxHp,time:game.time,damaged:d.hp<d.maxHp,reduced,repair:d.repair,stationView:game.reform?{yaw:0,elevation:Math.PI/2}:stationPose(player,d)});
  if(game.reform){
   c.save();c.lineWidth=1.3;c.lineJoin='round';c.strokeStyle='#233948';
   for(const side of [-1,1]){
    c.beginPath();c.moveTo(side*48,-63);c.lineTo(side*46,-40);c.lineTo(side*70,-18);c.lineTo(side*70,21);c.lineTo(side*47,45);c.stroke();
    c.beginPath();c.moveTo(side*57,24);c.lineTo(side*49,32);c.lineTo(side*45,32);c.stroke();
    c.fillStyle='#152833';c.fillRect(side*51-4,-17,8,12);
    c.fillStyle=active?'#a6edff':'#46555d';c.fillRect(side*51-2,-14,4,5);
    c.strokeStyle='#517482';c.lineWidth=.85;for(let i=0;i<4;i++){c.beginPath();c.moveTo(side*49,5+i*4);c.lineTo(side*62,5+i*4);c.stroke();}
   }
   if(active){c.fillStyle='#7bedffcc';c.fillRect(-7,47,14,3);c.fillRect(-7,56,14,2);}
   c.restore();
  }
  c.restore();
  c.save();c.translate(q.x,q.y);drawDockField(c,d);c.restore();
  c.save();c.fillStyle='#0e203d';c.fillRect(q.x-38,q.y+d.r+18,76,5);
  c.fillStyle=d.hp/d.maxHp<.45?'#ff9276':'#a1dcff';c.fillRect(q.x-38,q.y+d.r+18,76*d.hp/d.maxHp,4);
  c.fillStyle='#e8f3ff';c.font='bold 9px monospace';c.textAlign='center';c.fillText(active?'BASE ORBITAL':'LANÇAMENTO INTERROMPIDO',q.x,q.y+d.r+14);c.restore();
 }
 drawDefenseWings(game){
  for(const e of game.orbitalDock?.wings||[]){
   if(e.dead)continue;
   const p=this.pos(e.x,e.y);if(!this.visible(p,45))continue;
   const scale=clamp(.31+(game.time-e.launchAt)*.68,.31,1),c=this.c;this.glow(p.x,p.y,32*scale,'mint',game.reform?.09:.22);
   c.save();c.translate(p.x,p.y);c.scale(scale,scale);c.rotate(e.angle);this.exhaust(12,.85,'mint','earth-wing');if(game.reform)drawReformHull(c,10,0,{ally:true,tilt:0,kind:'lancer',shape:this.hullShape});else this.ship(c,12,'earth-wing',0);c.restore();
   c.fillStyle='#9ce4d4';c.font='bold 8px monospace';c.textAlign='center';c.fillText((e.mission||'Defesa').toUpperCase()+' '+(e.slot+1),p.x,p.y+18);
  }
 }
 drawOpeningAlarm(alarm){
  if(!alarm)return;
  const c=this.c,w=this.w,h=this.h;
  if(!this.alarmVignette||this.alarmVignette.w!==w||this.alarmVignette.h!==h){
   const g=c.createRadialGradient(w*.5,h*.52,Math.min(w,h)*.24,w*.5,h*.52,Math.hypot(w,h)*.53);
   g.addColorStop(0,'#35050918');g.addColorStop(.48,'#c3162422');g.addColorStop(1,'#f01436c0');
   this.alarmVignette={w,h,g};
  }
  c.save();c.globalAlpha=alarm.opacity;c.fillStyle='#a811241a';c.fillRect(0,0,w,h);
  c.fillStyle=this.alarmVignette.g;c.fillRect(0,0,w,h);
  c.strokeStyle='#ff3949';c.lineWidth=2.4;c.beginPath();
  for(const x of [16,w-16])for(const y of [16,h-16]){
   const dir=x<20?1:-1,down=y<20?1:-1;c.moveTo(x+31*dir,y);c.lineTo(x,y);c.lineTo(x,y+18*down);
  }
  c.stroke();c.restore();
 }
 drawObjectiveMarkers(game){
  if(game.state==='dead')return;
  const c=this.c,p=game.player,z=this.camera.zoom,occupied=[...(this.objectiveHudRects||[])];
  const courier=activeObjectiveCourier(game.interceptMission),carrier=game.hostileCarrier,boss=game.boss;
  const arrow=(target,label,color,bracket=false)=>{
   if(!target||target.dead||target.hp<=0)return;
   const m=projectObjectiveEdge(target,p,this.w,this.h,z);
   if(m.on&&!bracket)return;
   if(m.on&&m.distance*z<32)return; // never draw an objective label across the pilot
   let {x,y}=m;
   let inline=m.on;
   const radius=Math.max(12,target.r*z*.88),offset=Math.max(22,target.r*z+13);
   if(inline){
    const align=x<this.w*.28?'left':x>this.w*.72?'right':'center';
    const width=label.length*6.2,dy=y>this.h*.5?-offset:offset+5;
    const left=align==='left'?x:align==='right'?x-width:x-width*.5;
    const box={left:Math.min(x-radius-7,left-3),right:Math.max(x+radius+7,left+width+3),top:Math.min(y-radius-3,y+dy-12),bottom:Math.max(y+radius+3,y+dy+4)};
    const center={left:this.w*.5-32,right:this.w*.5+32,top:this.h*.5-32,bottom:this.h*.5+32};
    const overlap=b=>box.left<b.right&&box.right>b.left&&box.top<b.bottom&&box.bottom>b.top;
    inline=box.left>=4&&box.right<=this.w-4&&box.top>=4&&box.bottom<=this.h-4&&!overlap(center)&&!occupied.some(overlap);
    if(inline)occupied.push(box);
   }
   const text=inline?label:label+' · '+Math.round(m.distance)+' u';
   if(!inline){
    // Label width is exact for the actual monospace font; test contexts use a conservative fallback.
    c.save();c.font='bold 10px monospace';const width=c.measureText?.(text)?.width??text.length*6.2;c.restore();
    const slot=placeObjectiveMarker(m,width,this.w,this.h,occupied);
    if(!slot)return; // Radar retains the target when every safe slot is occupied.
    x=slot.x;y=slot.y;occupied.push(slot.box);
   }
   c.save();c.translate(x,y);c.strokeStyle=color;c.fillStyle=color;c.lineWidth=1.6;
   if(inline){
    const r=radius,a=r+5;
    for(const side of [-1,1]){c.beginPath();c.moveTo(side*(a-6),-r);c.lineTo(side*a,-r);c.lineTo(side*a,r);c.lineTo(side*(a-6),r);c.stroke();}
   }else{
    c.save();c.rotate(m.angle);polygon(c,[[9,0],[-5,-6],[-2,0],[-5,6]],color,'#241a26');c.restore();
   }
   const dy=inline?(y>this.h*.5?-offset:offset+5):-18;
   c.font='bold 10px monospace';c.textAlign=inline?(x<this.w*.28?'left':x>this.w*.72?'right':'center'):'center';
   c.strokeStyle='#120c1b';c.lineWidth=3;c.strokeText(text,0,dy);c.fillText(text,0,dy);c.restore();
  };
  const diver=activeEarthRaider(game);
  arrow(diver,diver?.earthTransit?'INTERCEPTE · TERRA':'INTRUSO EM DESCIDA','#9df7e7',true);
  // Secondary labels yield to the station silhouette; the Earth-bound warning still has first priority.
  const station=game.reform&&game.orbitalDock;
  if(station&&station.hp>0){
   const q=this.screen(this.pos(station.x,station.y)), size=(station.r||96)*capitalDockScale(station)*z;
   if(q.x>0&&q.x<this.w&&q.y>0&&q.y<this.h)occupied.push({left:q.x-size,right:q.x+size,top:q.y-size*.98,bottom:q.y+size*.73});
  }
  arrow(courier,'MENSAGEIRO','#ffe1a0',true);
  arrow(carrier,carrier?.relief?'2º VESPEIRO':carrier?.variant?.label||'NAVE-MÃE','#ffc5a4');
  arrow(boss,'NAVE-MÃE','#ffc5a4');
 }
 drawOpeningThreat(game){
  const e=contactThreat(game);if(!e||game.state!=='playing')return;
  const pos=this.screen(this.pos(e.x,e.y));
  const margin=24,top=this.w<560&&this.h>this.w?236:118,bottom=this.h-115;
  if(bottom<=top)return;
  const x=clamp(pos.x,margin,this.w-margin),y=clamp(pos.y,top,bottom);
  const on=Math.abs(x-pos.x)<1&&Math.abs(y-pos.y)<1;
  const c=this.c;colorThreat(c,x,y,on,pos,e.r*(this.camera.zoom||1),this.w);
 }
 drawOrbitalView(game){
  if(!game.orbitPinned)return;
  const d=game.orbitalDock,h=game.hostileCarrier,pilot=game.player;
  if(!d)return;
  const compact=this.w<550,c=this.c,w=compact?Math.min(215,this.w-24):Math.min(272,this.w-70),ht=102,x=compact?12:Math.max(12,this.w-w-155),y=this.h<550?118:compact?216:138;
  const contacts=[orbitalEye,d,pilot,...(h&&!h.dead?[h]:[])],project=orbitalProjection(contacts,w,ht-21);
  c.save();c.translate(x,y);
  c.fillStyle='#080f1eea';c.fillRect(0,0,w,ht);
  c.strokeStyle='#90c6ff67';c.lineWidth=1;c.strokeRect(.5,.5,w-1,ht-1);
  c.font='bold 9px monospace';c.fillStyle='#cce7ff';c.textAlign='left';c.fillText('ÓRBITA / VISTA AMPLA',9,13);
  c.strokeStyle='#729ac034';c.beginPath();c.moveTo(7,18);c.lineTo(w-7,18);c.stroke();
  c.translate(0,19);
  const earth=project(orbitalEye),a=project(d),pl=project(pilot);
  circle(c,earth.x,earth.y,12,'#213e65','#8dcaff9d');
  c.strokeStyle='#82b5f34c';c.setLineDash([2,5]);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(pl.x,pl.y);c.stroke();c.setLineDash([]);
  const f=(q,dx,dy,txt,clr)=>{c.fillStyle=clr;c.font='bold 9px monospace';c.fillText(txt,clamp(q.x+dx,7,w-60),clamp(q.y+dy,8,ht-24));};
  f(earth,14,3,'TERRA','#aed9ff');
  polygon(c,[[a.x-8,a.y-4],[a.x+8,a.y-4],[a.x+8,a.y+4],[a.x-8,a.y+4]],'#6596c5','#bbe6ff');
  f(a,-22,13,'ALIADA','#c3e8ff');
  if(h&&!h.dead){
   const z=project(h);
   polygon(c,[[z.x-10,z.y-4],[z.x+10,z.y-4],[z.x+6,z.y+5],[z.x-6,z.y+5]],'#665566','#e6a1a8');
   f(z,-23,-8,'INIMIGA','#fec4c4');
   for(const e of game.enemies){
    if(e.warning<=0||!e.orbitalEntry)continue;
    const t=1-e.warning/e.entryDuration,k=project(routePoint(e.orbitalEntry,t));
    c.strokeStyle='#f6b3d9a1';c.beginPath();c.moveTo(z.x,z.y);c.lineTo(k.x,k.y);c.stroke();circle(c,k.x,k.y,1.35,'#ffe1f1');
   }
  }
  for(const e of d.wings){if(e.dead||game.time-e.launchAt>1.25)continue;const k=project(e);c.strokeStyle='#8fd8ff8f';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(k.x,k.y);c.stroke();circle(c,k.x,k.y,1.2,'#aff1ff');}
  polygon(c,[[pl.x,pl.y-4],[pl.x+3,pl.y+3],[pl.x,pl.y+2],[pl.x-3,pl.y+3]],'#f7ffff','#7fa9db');
  f(pl,6,13,'VOCÊ','#e0f5ff');c.restore();
 }
 drawRockLaser(game){
  const system=game.rockLaser;if(!system)return;const c=this.c;
  c.save();c.lineWidth=1.2;
  if(system.pickup){const p=this.pos(system.pickup.x,system.pickup.y);if(this.visible(p,40)){
   c.strokeStyle='#9ceacb';c.fillStyle='#12382d';polygon(c,[[p.x,p.y-12],[p.x+12,p.y],[p.x,p.y+12],[p.x-12,p.y]],c.fillStyle,c.strokeStyle);
   c.fillStyle='#d1ffeb';c.font='10px monospace';c.textAlign='center';c.fillText('LASER MINERAL',p.x,p.y+25);
  }}
  const charge=(a,owner)=>{if(!a)return;const start=this.pos(a.origin.x,a.origin.y),end=this.pos(a.x,a.y);if(!this.visible(end,60))return;
   c.strokeStyle=owner==='player'?'#a9f5d5':'#ffd29a';c.globalAlpha=owner==='player'?.7:.45;
   c.setLineDash([3,5]);c.beginPath();c.moveTo(start.x,start.y);c.lineTo(end.x,end.y);c.stroke();c.setLineDash([]);
   circle(c,end.x,end.y,a.r+4,null,c.strokeStyle);if(owner==='player'){circle(c,start.x,start.y,3,null,c.strokeStyle);}
  };
  charge(system.player.charge,'player');for(const state of system.enemies.values())charge(state.charge,'enemy');
  for(const b of system.beams){const a=this.pos(b.x,b.y),z=this.pos(b.tx,b.ty);if(!this.visibleSegment(a,z,8))continue;c.globalAlpha=Math.min(1,(b.until-game.time)/ROCK_LASER.beamLife);c.strokeStyle=b.owner==='player'?'#91f8c9':'#ffd4a0';c.lineWidth=3;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(z.x,z.y);c.stroke();c.lineWidth=1;c.strokeStyle='#f2fff5';c.stroke();}
  c.restore();
 }
 drawChainLinks(game){
  const c=this.c,padding=(this.effects?40:4)/Math.max(.01,this.camera.zoom)+2;
  for(const link of game.chainLinks){
   const a=this.pos(link.x,link.y),b=this.pos(link.tx,link.ty);
   const bend={x:(a.x+b.x)*.5+9,y:(a.y+b.y)*.5-7};
   // Screen-space margin covers the glow and both parts of the zigzag.
   if(!this.visibleSegment(a,bend,padding)&&!this.visibleSegment(bend,b,padding))continue;
   c.save();c.globalAlpha=link.life/link.total;c.strokeStyle='#ffdf96';c.lineWidth=this.effects?2:1;
   if(this.effects){c.globalCompositeOperation='lighter';c.shadowColor='#ffc66f';c.shadowBlur=8;}
   c.beginPath();c.moveTo(a.x,a.y);c.lineTo(bend.x,bend.y);c.lineTo(b.x,b.y);c.stroke();c.restore();
  }
 }
 drawRockFragmentLayer(layer){
  for(const fx of this.rockFragments.items)if(fx.layer===layer&&(this.effects||fx.r>=2.5))this.particle(fx);
 }
 draw(game,dt=1/60){
  dt=game?.state==='paused'?0:clamp(dt,0,.05);this.time+=dt;const c=this.c,oldX=this.camera.x,oldY=this.camera.y;c.setTransform(this.dpr,0,0,this.dpr,0,0);if(game){const reducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
   // Reduced motion removes shake; it must not disable tactical zoom or hide targets.
   const active=game.state==='playing';
   const departure=courierCameraTarget(game.player,game.interceptMission,game.stageTime,this.w,this.h,active);
   const pursuit=pursuitCameraTarget(game.player,game.interceptMission,game.stageTime,this.w,this.h,active);
   const base=fleetCameraTarget(game.player,game.hostileCarrier,this.w,this.h,game.mode!=='flight'&&active);
   const blast=this.shipDestruction.focus(game.player);
   const pilot=game.player;
   const threats=game.boss?[...game.enemies,game.boss]:game.enemies;
   const target=departure??pursuit??contextualFlightCamera(pilot,base,threats,blast,this.w,this.h,active);
   // Center follows the actual rendered pilot every frame, even on pause/resize. Only zoom eases.
   this.camera.x=pilot.x;this.camera.y=pilot.y;
   if(game.state!=='paused'){
    const zoom=game.mode==='campaign'?stationCameraZoom(pilot,game.orbitalDock,this.w,this.h,target.zoom):target.zoom;
    const rate=zoom<this.camera.zoom?6.5:1.85;
    this.camera.zoom+=(zoom-this.camera.zoom)*(1-Math.exp(-Math.max(0,dt)*rate));
   }
  }else{this.camera.x=Math.sin(this.time*.045)*160;this.camera.y=this.time*2;this.camera.zoom=1;}
  this.earthSafety=game?.earthPassage??null;
  const moving=dt>0&&game?.state==='playing';this.background(!game,moving?(this.camera.x-oldX)/dt:0,moving?(this.camera.y-oldY)/dt:0,game?.mode==='flight'&&!game?.reform?game.player:null,game?.time??0,game?.reform?game.mode:null);if(!game)return;c.save();c.translate(this.w*.5,this.h*.5);c.scale(this.camera.zoom,this.camera.zoom);c.translate(-this.w*.5,-this.h*.5);if(game.gravityField)this.gravityField(game.gravityField);if(game.playerAnomalies?.length)drawPlayerAnomalies(this,game);this.drawEarthChannel(game,typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);this.drawEarthPassage(game,!this.effects);this.drawOrbitalDock(game,!this.effects||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches));for(const rock of game.asteroids){const a=this.pos(rock.x,rock.y);if(this.visible(a,rock.r*1.3)){this.rock(a.x,a.y,rock.r,rock.seed||0,1,true);this.drawRockCracks(a,rock);}}const p=game.player, reduced=!this.effects||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches),impact=impactFrame(game.damageImpact,game.time,reduced);c.save();this.sceneShiftX=0;this.sceneShiftY=0;if(!reduced){if(impact){this.sceneShiftX=impact.x;this.sceneShiftY=impact.y;}else if(game.shake>.1&&!game.flash){this.sceneShiftX=Math.sin(this.time*85)*game.shake*.65;this.sceneShiftY=Math.cos(this.time*97)*game.shake*.45;}c.translate(this.sceneShiftX,this.sceneShiftY);}for(const bomb of game.bombs)this.bomb(bomb);
  if(game.state!=='paused'&&this.rockFragments.items.length){
   const hulls=[game.player,...game.enemies.filter(e=>!e.dead&&e.warning<=0),...game.escorts.filter(e=>e.hp>0)];
   if(game.boss?.hp>0&&game.boss.warning<=0)hulls.push(game.boss);
   this.rockFragments.step(dt,hulls);
  }
  this.drawRockFragmentLayer('far');
  for(const loot of game.pickups)this.pickup(loot);
  if(game.decoy){const s=this.pos(game.decoy.x,game.decoy.y);c.save();c.translate(s.x,s.y);c.rotate(p.angle);c.globalAlpha=.48;this.ship(c,17,'player',0);c.restore();}
  this.drawHostileCarrier(game,reduced,game.hostileCarrier);this.drawPropulsion(game);this.drawDefenseWings(game);for(const escort of game.escorts)this.escort(escort,game);for(const shot of game.bullets)this.laser(shot);for(const shot of game.hostile)this.laser(shot,true);for(const e of game.enemies)this.enemy(e);
  for(const beam of game.beams||[])this.beam(beam);
  if(game.rendezvous){
   const gate=game.rendezvous,q=this.pos(gate.x,gate.y);
   c.save();c.translate(q.x,q.y);c.rotate(gate.angle);
   c.strokeStyle=gate.ready?'#77edd7':'#ffba81';c.lineWidth=2;
   for(const side of [-1,1]){
    c.beginPath();c.moveTo(-18,side*39);c.lineTo(2,side*34);c.lineTo(15,side*39);c.stroke();
    c.fillStyle=gate.ready?'#d3fff3':'#ffcfad';c.fillRect(0,side*34-2,4,4);
   }
   c.restore();c.save();c.fillStyle=gate.ready?'#aaf5df':'#ffcba6';c.font='bold 10px monospace';c.textAlign='center';c.fillText(gate.ready?'CORREDOR LIVRE':'CORREDOR BLOQUEADO',q.x,q.y-46);c.restore();
  }
  if(game.assaultArrival){
   const a=game.assaultArrival,where=this.pos(a.x,a.y);if(this.visible(where,100)){
    c.save();c.translate(where.x,where.y);c.rotate(a.angle);
    const outline=[[-56,-21],[-30,-31],[38,-24],[58,-7],[58,7],[38,24],[-30,31],[-56,21],[-43,0]];
    polygon(c,outline,'#14283b','#a8f5dc');
    polygon(c,[[-32,-10],[30,-10],[40,0],[30,10],[-32,10]],a.launched?'#102133':'#4e9f91','#8ecfcb');
    for(const y of [-21,21]){c.fillStyle='#b6ffe8';c.fillRect(-53,y-2,15,4);}
    c.restore();c.save();c.fillStyle='#a8f5dc';c.font='bold 10px monospace';c.textAlign='center';c.fillText('TRANSPORTADOR DE ASSALTO',where.x,where.y-44);c.restore();
   }
  }
  if(game.boss&&game.boss.hp>0){const b=game.boss,s=this.pos(b.x,b.y);if(this.visible(s,150)){this.glow(s.x,s.y,110,'enemy',.5);c.save();c.translate(s.x,s.y);c.rotate(b.angle);if(game.reform)drawReformHull(c,49,6,{tilt:0,roll:0,hit:b.hit,effects:this.effects});else this.ship(c,39,'boss',b.hit,b.variant?.geometry);c.restore();for(const side of [-1,1]){c.save();const mount=turretMount(b,side),point=this.pos(mount.x,mount.y);const ray=game.beams.find(beam=>beam.side===side);c.translate(point.x,point.y);c.rotate(ray?.angle??Math.atan2(p.y-mount.y,p.x-mount.x));this.ship(c,9,'gunner',b.hit);c.restore();}c.save();c.translate(s.x,s.y);c.lineWidth=.8;circle(c,0,0,54,null,'#ff725437');c.restore();}this.threat(b,p);}
  if(game.state!=='dead'){const s=this.pos(p.x,p.y);this.glow(s.x,s.y,p.overloadTime>0?65:45,p.overloadTime>0?'gold':'player',p.overloadTime>0?.5:p.dashTime>0?.7:.16);c.save();c.translate(s.x,s.y);if(game.playerLaunch&&game.time<.78){const t=clamp(game.time/.78,0,1),size=.34+.66*t;c.scale(size,size);}c.rotate(p.angle);this.shieldFilm(p,game.ship?.kind||'player');
    c.save();const descent=passageDepth(p,this.earthGateView);c.scale(1-descent*.29,(game.reform?1:1-Math.abs(p.turnRate)*.022)*(1-descent*.29));drawPilotReadability(c,14,game.ship?.kind||'player',this.camera.zoom,this.hullShape);if(game.reform){
      const size=Math.min(22,Math.max(16,17/this.camera.zoom));
      c.save();if(!reduced){c.shadowColor='#071220';c.shadowBlur=5;}
      drawReformHull(c,size,0,{pilot:true,kind:game.ship?.kind,shape:this.hullShape,roll:v9PlayerBank(p.turnRate),tilt:0,hit:p.invul>0?p.flash:0});c.restore();
    }else this.ship(c,14,game.ship?.kind||'player');drawPremiumMark(c,14,game.premiumVisual);drawHullAvaria(c,14,game.ship?.kind||'player',p,this.hullShape);this.reactionJets(14,p,game.ship?.kind||'player');c.restore();this.barrelLight(game,p);c.restore();c.save();c.globalAlpha=.45;c.strokeStyle='#a4eaff';c.lineWidth=.8;const fx=Math.cos(p.angle),fy=Math.sin(p.angle);c.beginPath();c.moveTo(s.x+fx*45-fy*3,s.y+fy*45+fx*3);c.lineTo(s.x+fx*49,s.y+fy*49);c.lineTo(s.x+fx*45+fy*3,s.y+fy*45-fx*3);c.stroke();c.restore();}
  this.drawChainLinks(game);
  if(game.state==='dead'&&Number.isFinite(game.implosionAge))drawImplosion(this,game,game.implosionAge,reduced);
  this.shipDestruction.draw(this,game,dt,reduced);
  this.drawRockLaser(game);this.contactBursts.draw(this,game,reduced,this.visual.impacts/100);
  this.drawRockFragmentLayer('near');
  const gate=siegeGate(game);
  if(gate){
   const q=this.pos(gate.x,gate.y);
   if(q.y>(this.w<560?312:145)&&this.visible(q,gate.r+25)){
    c.save();c.translate(q.x,q.y);c.rotate(gate.angle);
    c.lineWidth=2;c.strokeStyle='#83f4e1';c.fillStyle='#defff8';
    for(const side of [-1,1]){
     const y=side*gate.r;
     c.beginPath();c.moveTo(-22,y);c.lineTo(0,y-side*11);c.lineTo(19,y);c.stroke();
     c.fillRect(-2,y-side*11-2,4,4);
    }
    c.setLineDash([3,9]);c.globalAlpha=.32;c.beginPath();c.moveTo(0,-gate.r+15);c.lineTo(0,gate.r-15);c.stroke();c.restore();
    c.save();c.font='700 10px monospace';c.textAlign='center';c.fillStyle='#defff8';c.shadowColor='#03040a';c.shadowBlur=4;c.fillText('SINAL '+(game.siegeMission.crossed+1)+'/'+game.siegeMission.gates.length,q.x,q.y-24);c.restore();
   }
  }
  this.targetMarker(game);if(this.effects){for(let i=0;i<game.particles.length;i++)if(game.particles[i].presentation!=='ship')this.particle(game.particles[i]);}for(const ring of game.rings){if(ring.presentation==='ship')continue;const s=this.pos(ring.x,ring.y);if(!this.visible(s,Math.max(ring.r,ring.max*.45)*this.camera.zoom+12))continue;if(ring.kind==='destruction'){this.glow(s.x,s.y,ring.max*.45,'gold',Math.pow(Math.max(0,ring.life/ring.total),3));continue;}c.save();c.globalAlpha=Math.max(0,ring.life/ring.total);c.strokeStyle=ring.color;c.lineWidth=ring.max>150?2:1.2;circle(c,s.x,s.y,ring.r,null,c.strokeStyle);if(this.effects&&ring.max<160){c.globalAlpha*=.3;c.lineWidth=5;circle(c,s.x,s.y,ring.r,null,c.strokeStyle);}c.restore();}
  if(game.state!=='dead'&&(game.particles.some(f=>(f.x-p.x)**2+(f.y-p.y)**2<1156)||game.rings.some(f=>Math.abs(Math.hypot(f.x-p.x,f.y-p.y)-f.r)<26))){
   const q=this.pos(p.x,p.y);c.save();c.translate(q.x,q.y);if(game.playerLaunch&&game.time<.78){const size=.34+.66*clamp(game.time/.78,0,1);c.scale(size,size);}c.rotate(p.angle);c.scale(1,1-Math.abs(p.turnRate)*.022);drawPilotReadability(c,14,game.ship?.kind||'player',this.camera.zoom,this.hullShape);c.restore();
  }
  for(const label of this.labels){label.life-=dt;const s=this.pos(label.x,label.y);c.globalAlpha=clamp(label.life*2,0,1);c.fillStyle=label.color;c.textAlign='center';c.font='10px monospace';c.fillText(label.text,s.x,s.y-(1.1-label.life)*35);}this.labels=this.labels.filter(l=>l.life>0);c.globalAlpha=1;c.restore();c.restore();this.drawOpeningAlarm(openingAlarmFrame(game,reduced));this.rewardBeacons(game);this.drawObjectiveMarkers(game);this.drawOpeningThreat(game);for(const e of game.enemies)if(!e.openingRaider)this.threat(e,p);this.drawOrbitalView(game);if(impact){const hull=impact.kind==='hull';c.save();c.globalAlpha=.45+.55*impact.fade;c.fillStyle=hull?'#ff8069':'#93e8ff';c.font='bold 12px monospace';c.textAlign='center';c.fillText(hull?'CASCO ATINGIDO':'ESCUDO ATINGIDO',this.w*.5,Math.max(90,this.h*.18));c.restore();}if(p.hp/p.maxHp<.28){const g=c.createRadialGradient(this.w*.5,this.h*.5,Math.min(this.w,this.h)*.3,this.w*.5,this.h*.5,Math.max(this.w,this.h)*.6);g.addColorStop(0,'#ff554500');g.addColorStop(1,`rgba(180,35,25,${.14+.05*Math.sin(this.time*5)})`);c.fillStyle=g;c.fillRect(0,0,this.w,this.h);}
 }
}
