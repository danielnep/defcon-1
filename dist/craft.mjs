const palettes={lancer:['#d9d4ef','#cdb3ff'],cyclone:['#e5d5c3','#ffcb87'],bastion:['#c4ded7','#81ffd8'],player:['#d9e8f0','#80e8ff'],assault:['#bdcedf','#9ef2ff'],scout:['#ffd7aa','#ff8863'],hunter:['#eed3bb','#ff975f'],gunner:['#81778b','#ff756b'],tank:['#a3949b','#ffc27d'],boss:['#9c8f9d','#ff7866'],interceptor:['#b4a9cb','#cfb2ff'],guardian:['#b0c7c7','#81ffd8']};
const path=(c,points,fill,stroke)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke();}};
export const pilotHullScale=kind=>kind==='player'?.80:1;
const compactProfiles=Object.freeze({
 lancer:[.72,1.08],cyclone:[.76,.88],bastion:[.78,.86],assault:[.76,.95],
 scout:[.74,.95],hunter:[.70,.96],gunner:[.84,.80],tank:[.87,.92],
 interceptor:[.85,.94],guardian:[.92,.92],'earth-wing':[.88,.96]
});
export const craftVisualScale=kind=>compactProfiles[kind]||[1,1];
const aftPorts={
 player:[-.85,.48],'earth-wing':[-.82,.50],lancer:[-1.065,.32],cyclone:[-.955,.27],bastion:[-.985,.32],boss:[-1.05,.68],interceptor:[-.46,.49],guardian:[-.53,.44],
};
export function aftNozzle(kind,size,side,turnRate=0){
 const [rear,span]=aftPorts[kind]||(['scout','hunter','gunner','tank'].includes(kind)?[-.98,.265]:[-.99,.27]);
 const scale=pilotHullScale(kind);
 const [sx,sy]=craftVisualScale(kind);
 return [rear*size*scale*sx,side*span*size*scale*sy*(1-Math.abs(turnRate)*.022)];
}
export function aftWake(point,kind,size,side,out={}){
 const [x,y]=aftNozzle(kind,size,side,point.turnRate);
 const c=Math.cos(point.angle),s=Math.sin(point.angle);
 out.x=point.x+x*c-y*s;out.y=point.y+x*s+y*c;
 return out;
}
// All small craft share the classic swept delta language, with distinct roles.
export const DELTA_CLASSES=Object.freeze({
 player:[1.24,.82,-.82],lancer:[1.34,.56,-.88],cyclone:[1.07,.94,-.71],
 bastion:[1.02,.91,-.96],assault:[1.10,.77,-.81],scout:[1.23,.69,-.73],
 hunter:[1.19,.83,-.94],gunner:[.98,1.02,-.91],tank:[.94,1.04,-1.02],
 interceptor:[1.15,.72,-.76],guardian:[.95,.88,-.85]
});
// F02-20: two compact terrestrial Vanguarda silhouettes. Front +X, local origin preserved.
const VANGUARDA_OUTLINES=Object.freeze({
 arco:[[.80,-.27],[.64,-.51],[.27,-.72],[-.36,-.83],[-.77,-.72],[-.85,-.55],[-.85,-.36],[-.57,-.22],[-.57,.22],[-.85,.36],[-.85,.55],[-.77,.72],[-.36,.83],[.27,.72],[.64,.51],[.80,.27]],
 delta:[[.80,-.27],[.53,-.49],[.08,-.78],[-.50,-.85],[-.85,-.59],[-.85,-.36],[-.57,-.22],[-.57,.22],[-.85,.36],[-.85,.59],[-.50,.85],[.08,.78],[.53,.49],[.80,.27]]
});
export function deltaOutline(kind,variant='arco'){
 if(kind==='player')return (VANGUARDA_OUTLINES[variant]||VANGUARDA_OUTLINES.arco).map(p=>p.map(v=>v*pilotHullScale(kind)));
 const [nose,span,sweep]=DELTA_CLASSES[kind]||DELTA_CLASSES.player;
 const wing=span*(variant==='delta'?1:.92);
 const [sx,sy]=craftVisualScale(kind);
 return [[nose*.83,-.13],[nose*.83,.13],[.43,.23],[sweep,wing],[-.68,.39],[-1.10,.32],[-.91,0],[-1.10,-.32],[-.68,-.39],[sweep,-wing],[.43,-.23]].map(([x,y])=>[x*sx,y*sy]);
}
// Hull-local scars follow the authoritative structural integrity, including repairs.
export function hullDamageLevel(p){
 if(!Number.isFinite(p?.hp)||!Number.isFinite(p?.maxHp)||p.maxHp<=0||p.hp<=0)return 0;
 return Math.max(0,Math.min(1,1-p.hp/p.maxHp));
}
export function drawHullAvaria(c,size,kind,p,variant='arco'){
 const damage=hullDamageLevel(p);if(damage<=0)return;
 const [,span,sweep]=DELTA_CLASSES[kind]||DELTA_CLASSES.player;
 const wing=span*(variant==='delta'?1:.92);
 c.save();c.scale(size,size);c.beginPath();
 deltaOutline(kind,variant).forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.closePath();c.clip();c.scale(pilotHullScale(kind)*craftVisualScale(kind)[0],pilotHullScale(kind)*craftVisualScale(kind)[1]);c.lineJoin='bevel';c.lineCap='round';
 // Both wings and the rear fuselage share the existing delta outline.
 // Each scar grows progressively; no additional hitbox, ring or timed gameplay state.
 const scars=[
  {at:0,side:-1,x:sweep+.14,y:wing*.60,len:.46},
  {at:.28,side:1,x:sweep+.13,y:wing*.65,len:.48},
  {at:.52,side:-1,x:-.65,y:.13,len:.34},
 ];
 for(const scar of scars){
  const strength=Math.min(1,Math.max(0,(damage-scar.at)/.26));if(strength<=0)continue;
  const {x,y,side,len}=scar,sy=y*side;
  c.globalAlpha=.88*strength;
  path(c,[[x-.18,sy-side*.10],[x+.11,sy-side*.13],[x+len,sy-side*.28],[x+.22,sy+side*.055],[x-.12,sy+side*.12]],'#1c1b27');
  c.strokeStyle='#e1a080';c.lineWidth=.052;
  c.beginPath();c.moveTo(x-.08,sy+side*.06);c.lineTo(x+.09,sy-side*.04);
  c.lineTo(x+.17,sy+side*.035);c.lineTo(x+len*.78,sy-side*.23);c.stroke();
  c.strokeStyle='#0a111e';c.lineWidth=.068;
  c.beginPath();c.moveTo(x+.09,sy-side*.04);c.lineTo(x+.17,sy-side*.20);c.stroke();
 }
 c.restore();
}
const finish=(signature,marks,hostile=false)=>Object.freeze({signature,marks,hostile});
const FINISH=Object.freeze({
 player:finish('ceramic',1),lancer:finish('rail',2),cyclone:finish('swept',3),bastion:finish('shielding',2),
 scout:finish('signal',1,true),hunter:finish('ribs',2,true),gunner:finish('weapons',3,true),tank:finish('plating',2,true),
 assault:finish('patrol',1),interceptor:finish('pursuit',2),guardian:finish('guard',2),
});
export const craftFinish=kind=>Object.hasOwn(FINISH,kind)?FINISH[kind]:FINISH.player;
// Clean, sculpted delta hulls: large continuous surfaces, one accent per wing.
function drawDelta(c,kind,size,hit,geometry,hullShape){
 const [metal,accent]=palettes[kind]||palettes.scout;
 const [nose,span,sweep]=DELTA_CLASSES[kind]||DELTA_CLASSES.player;
 const wing=span*(hullShape==='delta'?1:.92),finish=craftFinish(kind);
 c.save();c.scale(size,size);c.lineJoin='round';c.lineCap='round';c.lineWidth=.025;
 const [sx,sy]=craftVisualScale(kind);c.scale(sx,sy);
 const outline=deltaOutline(kind,hullShape).map(([x,y])=>[x/sx,y/sy]);
 c.save();c.translate(-.035,.05);path(c,outline,'#0b1224');c.restore();
 const hull=c.createLinearGradient(0,-wing,0,wing);
 hull.addColorStop(0,finish.hostile?'#e6c7bc':'#e4ecf6');hull.addColorStop(.42,metal);hull.addColorStop(1,finish.hostile?'#594157':'#425872');
 path(c,outline,hit>0?'#ffffff':hull);c.clip();
 const spine=c.createLinearGradient(-.8,0,nose*.83,0);
 spine.addColorStop(0,'#46546b');spine.addColorStop(.6,'#a0afc3');spine.addColorStop(1,'#edf1fa');
 path(c,[[nose*.83,-.10],[.16,-.18],[-.82,-.15],[-.93,0],[-.82,.15],[.16,.18],[nose*.83,.10]],spine);
 for(const side of [-1,1]){
  const root=wing*.37, shoulder=wing*(finish.marks===3?.62:.68);
  const inset=c.createLinearGradient(-.7,side*root,.23,side*shoulder);
  inset.addColorStop(0,finish.hostile?'#2b2334':'#20334b');inset.addColorStop(1,finish.hostile?'#733d4a':'#4a6884');
  path(c,[[.25,side*.216],[sweep+.095,side*wing*.86],[-.64,side*wing*.46]],inset);
  c.strokeStyle='#ecf3fc72';c.lineWidth=.027;c.beginPath();c.moveTo(.22,side*.217);c.lineTo(-.22,side*root);c.stroke();
  c.strokeStyle=accent+'77';c.lineWidth=.035;c.beginPath();
  for(let i=0;i<finish.marks;i++){
   const start=-.27-i*.095,outer=side*(root+i*wing*.10);
   c.moveTo(start,outer);c.lineTo(start-.135-i*.009,outer+side*wing*.13);
  }
  c.stroke();
  const [ax,ay]=aftNozzle(kind,1,side),[sx,sy]=craftVisualScale(kind);
  path(c,[[ax/sx-.05,ay/sy-.10],[ax/sx+.38,ay/sy-.10],[ax/sx+.49,ay/sy],[ax/sx+.38,ay/sy+.10],[ax/sx-.05,ay/sy+.10]],'#17253b');
  c.strokeStyle=accent;c.lineWidth=.085;c.beginPath();c.moveTo(ax/sx,ay/sy-.055);c.lineTo(ax/sx,ay/sy+.055);c.stroke();
 }
 const glass=c.createLinearGradient(-.24,0,.5,0);glass.addColorStop(0,'#151f35');glass.addColorStop(.75,accent);glass.addColorStop(1,'#eaf5ff');
 path(c,[[-.31,0],[.05,-.125],[.57,0],[.05,.125]],'#132239');
 path(c,[[-.22,0],[.07,-.078],[.48,0],[.07,.078]],glass);
 if(geometry==='needle'){c.strokeStyle='#edf2ff';c.lineWidth=.035;c.beginPath();c.moveTo(.53,0);c.lineTo(nose+.06,0);c.stroke();}
 c.restore();
}
// Vanguarda: light belongs to the hardware, not to the outside contour.
function drawVanguarda(c,size,hit,variant){
 const scale=pilotHullScale('player'),outline=VANGUARDA_OUTLINES[variant]||VANGUARDA_OUTLINES.arco;
 c.save();c.scale(size*scale,size*scale);c.lineJoin='bevel';c.lineCap='butt';
 const hull=c.createLinearGradient(0,-.85,0,.85);
 hull.addColorStop(0,'#edf4fc');hull.addColorStop(.35,'#aebed0');hull.addColorStop(.62,'#788da3');hull.addColorStop(1,'#3c506a');
 path(c,outline,hit>0?'#f0f9ff':hull);
 c.save();c.clip();
 // Short integrated wing shoulders and armored twin drive housings.
 for(const side of [-1,1]){
  const y=side;
  path(c,[[.59,y*.31],[.16,y*.57],[-.48,y*.72],[-.72,y*.60],[-.72,y*.35],[-.15,y*.28]],side<0?'#91a7be':'#4d627c');
  path(c,[[.12,y*.37],[-.62,y*.40],[-.73,y*.58],[-.45,y*.64],[.04,y*.54]],'#24364d');
  c.strokeStyle='#dcecf7a0';c.lineWidth=.035;c.beginPath();c.moveTo(.45,y*.34);c.lineTo(.04,y*.62);c.lineTo(-.44,y*.71);c.stroke();
  c.fillStyle='#172b41';c.fillRect(.49,y*.34-.075,.27,.15);
  c.fillStyle='#b7e7f6';c.fillRect(.68,y*.34-.032,.09,.064);
  const [x,py]=aftNozzle('player',1/scale,side);
  path(c,[[x,py-.12],[x+.27,py-.14],[x+.37,py],[x+.27,py+.14],[x,py+.12]],'#15273d');
  c.fillStyle='#c9f5ff';c.fillRect(x-.025,py-.065,.11,.13);
 }
 const armor=c.createLinearGradient(-.55,0,.8,0);
 armor.addColorStop(0,'#32445e');armor.addColorStop(.42,'#9eafc0');armor.addColorStop(1,'#e7eef6');
 path(c,[[.80,-.22],[.58,-.33],[-.35,-.29],[-.56,-.17],[-.56,.17],[-.35,.29],[.58,.33],[.80,.22]],armor);
 const glass=c.createLinearGradient(-.20,-.18,.44,.18);
 glass.addColorStop(0,'#172840');glass.addColorStop(.7,'#40748d');glass.addColorStop(1,'#a2d9e9');
 path(c,[[.43,-.16],[.29,-.24],[-.12,-.22],[-.24,-.13],[-.24,.13],[-.12,.22],[.29,.24],[.43,.16]],'#192b40');
 path(c,[[.36,-.12],[.25,-.17],[-.10,-.16],[-.17,-.08],[-.17,.08],[-.10,.16],[.25,.17],[.36,.12]],glass);
 c.fillStyle='#e0f7ff';c.fillRect(.19,-.055,.09,.11);
 c.restore();
 for(const side of [-1,1]){const [x,y]=aftNozzle('player',1/scale,side);
  const light=c.createRadialGradient(x,y,0,x,y,.19);light.addColorStop(0,side<0?'#91f3ffc9':'#b3aeffd0');light.addColorStop(1,'#768dff00');c.fillStyle=light;c.fillRect(x-.19,y-.19,.38,.38);
  c.fillStyle=side<0?'#b8f5ff':'#c1bcff';c.fillRect(x-.025,y-.065,.09,.13);
 }
 c.restore();
}

// Pilot-only contrast, anchored to the existing outline, never an external halo.
// The stroke is in world units but bounded in screen pixels at distant zoom.
export function drawPilotReadability(c,size,kind,zoom,variant='arco'){
 const outline=deltaOutline(kind,variant),z=Math.max(.55,zoom||1);
 c.save();c.lineJoin='round';c.lineCap='round';
 c.beginPath();outline.forEach(([x,y],i)=>i?c.lineTo(x*size,y*size):c.moveTo(x*size,y*size));c.closePath();
 c.strokeStyle='#081221';c.lineWidth=2.6/z;c.stroke();
 c.strokeStyle='#e2f4ff';c.lineWidth=1.15/z;c.stroke();
 c.restore();
}
const SUPPORT_OUTLINES=Object.freeze({
 'earth-wing':[[.88,-.16],[.22,-.22],[.32,-.67],[-.82,-.67],[-.92,-.36],[-.52,-.20],[-.64,0],[-.52,.20],[-.92,.36],[-.82,.67],[.32,.67],[.22,.22],[.88,.16]],
 interceptor:[[.88,0],[.16,-.76],[-.50,-.52],[-.24,0],[-.50,.52],[.16,.76]],
 guardian:[[.64,-.55],[.84,0],[.64,.55],[-.48,.55],[-.82,0],[-.48,-.55]]
});
export const supportOutline=kind=>SUPPORT_OUTLINES[kind]?.map(([x,y])=>[x*craftVisualScale(kind)[0],y*craftVisualScale(kind)[1]])||null;
function drawSupportCraft(c,size,kind,hit){
 const outline=SUPPORT_OUTLINES[kind],earth=kind==='earth-wing',guard=kind==='guardian',accent=guard?'#81ffd8':earth?'#a8ecd9':'#d6c0ff';
 c.save();c.scale(size*craftVisualScale(kind)[0],size*craftVisualScale(kind)[1]);c.lineJoin='round';c.lineWidth=.07;
 path(c,outline,hit>0?'#f4fffb':earth?'#7fabb4':guard?'#6a9e96':'#a99bc9','#132839');
 if(earth){
  for(const side of [-1,1]){
   path(c,[[-.76,side*.36],[.22,side*.37],[.15,side*.59],[-.76,side*.59]],'#304c59');
   c.fillStyle=accent;c.fillRect(-.84,side*.50-.075,.14,.15);
   c.fillStyle='#d7ebe7';c.fillRect(-.12,side*.48-.07,.28,.14);
  }
  path(c,[[.69,0],[.16,-.13],[-.35,0],[.16,.13]],'#d9efec');
 }else if(guard){path(c,[[.45,-.31],[.58,0],[.45,.31],[-.28,.31],[-.52,0],[-.28,-.31]],'#173f43',accent);}
 else{path(c,[[.50,0],[.08,-.43],[-.18,0],[.08,.43]],'#352d53',accent);}
 if(!earth){const [sx,sy]=craftVisualScale(kind);for(const side of [-1,1]){
  const [x,y]=aftNozzle(kind,1,side);c.fillStyle='#192638';c.fillRect(x/sx,y/sy-.06,.11,.12);
  c.fillStyle=accent;c.fillRect(x/sx,y/sy-.035,.045,.07);
 }}
 c.restore();
}

// Small fabricated hulls. Silhouette, moving hardware and light identify each role.
export function drawCraft(c,size,kind='player',hit=0,geometry='rail',hullShape='arco'){
 if(Object.hasOwn(SUPPORT_OUTLINES,kind)){drawSupportCraft(c,size,kind,hit);return;}
 if(kind==='player'){drawVanguarda(c,size,hit,hullShape);return;}
 if(kind!=='boss'){drawDelta(c,kind,size,hit,geometry,hullShape);return;}
 const [metal,accent]=palettes[kind]||palettes.scout;c.save();c.scale(size,size);c.lineWidth=.018;const g=c.createLinearGradient(0,-.75,0,.7);g.addColorStop(0,metal);g.addColorStop(.25,'#3b4354');g.addColorStop(.55,'#161d2c');g.addColorStop(1,metal);const fill=hit>0?'#f3fbff':g;
 const rail=(x,y,w,h)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);c.strokeStyle=accent+'85';c.strokeRect(x,y,w,h);c.fillStyle='#0a1325';c.fillRect(x+.045,y+.035,w-.22,Math.max(.015,h-.07));c.strokeStyle='#e3f5ff55';c.lineWidth=.012;c.beginPath();c.moveTo(x+.03,y+.018);c.lineTo(x+w-.04,y+.018);c.stroke();c.fillStyle='#b8d1e5';c.fillRect(x+.065,y+h*.45,.12,.025);c.fillStyle=accent;c.fillRect(x+w-.14,y+.035,.09,h-.07);};
 if(kind==='assault'){for(const side of [-1,1]){path(c,[[-.77,side*.16],[-.35,side*.2],[-.18,side*.5],[-.54,side*.5]],fill,'#98bed52c');}}
 if(kind==='interceptor'||kind==='guardian'){path(c,[[.45,0],[.12,-.5],[-.45,-.35],[-.45,.35],[.12,.5]],fill,accent);c.fillStyle=accent;c.fillRect(-.22,-.1,.38,.2);}
 else if(kind==='boss'){
  // Twin armored nacelles surround a exposed magnetic reactor, not a scaled fighter.
  for(const side of [-1,1]){const y=side*.68;path(c,[[-.86,y-.23],[.64,y-.23],[1.03,y-.1],[1.03,y+.1],[.64,y+.23],[-.86,y+.23],[-1.05,y+.09],[-1.05,y-.09]],fill,accent+'b0');rail(-.58,y-.09,1.12,.18);c.fillStyle='#ffd9aa';for(let i=0;i<3;i++)c.fillRect(-.82+i*.18,y-.18,.07,.045);}
  path(c,[[-.68,-.27],[.32,-.48],[.7,-.22],[.7,.22],[.32,.48],[-.68,.27]],fill,accent+'70');
  c.fillStyle='#080b16';c.beginPath();c.arc(-.08,0,.37,0,Math.PI*2);c.fill();c.lineWidth=.045;c.strokeStyle=accent;c.stroke();c.beginPath();c.arc(-.08,0,.24,0,Math.PI*2);c.strokeStyle='#ffdbb4';c.stroke();c.fillStyle='#fff0d5';c.fillRect(-.18,-.055,.2,.11);
  for(const side of [-1,1]){c.strokeStyle='#fdd7be';c.lineWidth=.025;c.beginPath();c.moveTo(-.2,side*.38);c.lineTo(.3,side*.63);c.stroke();}
 }
 else if(kind==='lancer'){path(c,[[1.28,-.115],[.55,-.245],[-.7,-.24],[-1.08,-.17],[-1.12,0],[-1.08,.17],[-.7,.24],[.55,.245],[1.28,.115]],fill,accent+'a0');for(const side of [-1,1])rail(-.9,side*.25-.055,1.36,.11);rail(-.38,-.060,1.76,.12);c.fillStyle='#f8eeff';c.fillRect(.29,-.037,1.04,.074);}
 else if(kind==='cyclone'){path(c,[[.9,0],[.55,-.36],[.12,-.52],[-.56,-.55],[-1.02,-.3],[-1.02,.3],[-.56,.55],[.12,.52],[.55,.36]],fill,accent+'a0');for(const side of [-1,1])rail(-.66,side*.36-.085,1.21,.17);rail(-.46,-.1,1.48,.2);path(c,[[-.64,-.12],[-.43,-.19],[-.25,0],[-.43,.19],[-.64,.12]],'#1b2230',accent+'80');}
 else if(kind==='bastion'){path(c,[[.72,-.38],[.4,-.66],[-.82,-.66],[-1,-.34],[-1,.34],[-.82,.66],[.4,.66],[.72,.38]],fill,accent+'a0');for(const side of [-1,1]){rail(-.54,side*.48-.13,1.3,.26);c.fillStyle=accent+'65';c.fillRect(-.65,side*.26-.06,.44,.12);}path(c,[[.42,0],[.12,-.2],[-.43,-.15],[-.43,.15],[.12,.2]],'#122a30',accent);}
 else if(kind==='tank'){path(c,[[.8,-.35],[.35,-.62],[-.85,-.62],[-1,-.35],[-1,.35],[-.85,.62],[.35,.62],[.8,.35]],fill,accent+'65');rail(-.62,-.28,1.15,.56);for(const side of [-1,1])rail(-.35,side*.45-.07,.55,.14);c.fillStyle=accent;c.fillRect(.57,-.13,.22,.26);}
 else if(kind==='gunner'){path(c,[[.45,-.65],[-.8,-.65],[-1,-.4],[-1,.4],[-.8,.65],[.45,.65],[.73,.28],[.73,-.28]],fill,accent+'65');for(const side of [-1,1])rail(-.35,side*.5-.09,1.15,.18);rail(-.5,-.12,1.45,.24);}
 else if(kind==='hunter'){path(c,[[.5,-.28],[-.95,-.38],[-1.12,-.2],[-1.12,.2],[-.95,.38],[.5,.28],[.8,0]],fill,accent+'65');for(const side of [-1,1])rail(-.62,side*.48-.1,1.6,.2);c.fillStyle=accent;c.fillRect(-.7,-.08,.7,.16);}
 else if(kind==='scout'){
  path(c,[[1.02,0],[.45,-.28],[-.35,-.48],[-.92,-.43],[-1,-.23],[-.67,0],[-1,.23],[-.92,.43],[-.35,.48],[.45,.28]],fill,'#ffc29c');
  for(const side of [-1,1]){
   path(c,[[-.84,side*.36],[-.51,side*.45],[.36,side*.23],[-.08,side*.18]],'#cb6f55','#ffc295');
   c.fillStyle='#fff0cd';c.fillRect(-.94,side*.29-.045,.1,.09);
  }
  rail(-.42,-.10,1.27,.20);
 }
 else if(kind==='player'){
  // The broad fork and pointed bow frame one armored fuselage; the two aft nacelles stay distinct.
  if(hullShape==='delta'){
   c.beginPath();c.moveTo(1.34,0);c.lineTo(.25,-.29);c.lineTo(-.59,-.52);
   c.lineTo(-1.02,-.34);c.lineTo(-1.02,-.20);c.lineTo(-.55,0);
   c.lineTo(-1.02,.20);c.lineTo(-1.02,.34);c.lineTo(-.59,.52);c.lineTo(.25,.29);
  }else{
  c.beginPath();c.moveTo(1.16,0);c.quadraticCurveTo(.60,-.08,.26,-.33);c.quadraticCurveTo(-.15,-.57,-.57,-.48);
  c.quadraticCurveTo(-.98,-.48,-1.02,-.27);c.lineTo(-.95,-.16);c.lineTo(-.56,0);
  c.lineTo(-.95,.16);c.lineTo(-1.02,.27);c.quadraticCurveTo(-.98,.48,-.57,.48);
  c.quadraticCurveTo(-.15,.57,.26,.33);c.quadraticCurveTo(.60,.08,1.16,0);
  }
  c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=accent+'a0';c.stroke();
  for(const side of [-1,1]){
   rail(-.78,side*.32-.075,1.36,.15);
   c.fillStyle='#0d1c2e';c.fillRect(-.97,side*.27-.077,.19,.154);
   c.fillStyle=accent;c.fillRect(-1.00,side*.27-.044,.082,.088);
  }
  path(c,[[-.61,0],[.16,-.17],[.77,0],[.16,.17]],fill,accent+'68');
  // Faceted glacis and recessed cannon housings read at the 28 px flight scale.
  for(const side of [-1,1]){
   const cheek=[[-.70,side*.40],[-.27,side*.43],[.30,side*.33],[.76,side*.12],[.22,side*.21],[-.57,side*.26]];
   path(c,cheek,side<0?'#a6b9c9':'#536b82','#bacddb60');
   path(c,[[.34,side*.27],[.69,side*.16],[.93,side*.11],[.51,side*.23]],'#132334','#b7d7e677');
   c.fillStyle='#effbff';c.fillRect(-1.00,side*.27-.037,.045,.074);
  }

 }
 else{path(c,[[1.01,-.10],[.68,-.33],[.21,-.43],[-.62,-.42],[-1.0,-.25],[-1.0,.25],[-.62,.42],[.21,.43],[.68,.33],[1.01,.10]],fill,accent+'80');for(const side of [-1,1])rail(-.79,side*(kind==='assault'?.38:.34)-.083,1.58,.166);rail(-.68,-.07,1.42,.14);c.fillStyle='#edfaff';c.fillRect(.64,-.034,.14,.068);}
 // Surface hardware is legible in the hangar and collapses to highlights in flight.
 if(['player','assault','lancer','cyclone','bastion'].includes(kind)){
   if(kind!=='lancer'){path(c,[[-.66,-.12],[.18,-.17],[.39,0],[.18,.17],[-.66,.12]],'#0b1525','#7696ac70');path(c,[[.04,-.09],[.24,-.065],[.32,0],[.24,.065],[.04,.09]],'#102e49','#bbf5ff90');c.fillStyle='#defaffaa';c.fillRect(.12,-.032,.12,.016);}
   for(const side of [-1,1]){c.fillStyle='#0b1322';c.fillRect(-.94,side*.2-.06,.14,.12);c.fillStyle=kind==='player'?'#415263':accent;c.fillRect(-.96,side*.2-.033,.06,.066);c.strokeStyle='#ddefff30';c.lineWidth=.01;c.beginPath();c.moveTo(-.65,side*.22);c.lineTo(-.25,side*.22);c.stroke();for(let i=0;i<3;i++){c.fillStyle='#bad3e155';c.fillRect(-.71+i*.08,side*.28-.011,.026,.022);}}
 }
 // Distinct fabricated components and lighting: hull orientation remains +X.
 const hostile=['scout','hunter','gunner','tank','boss'].includes(kind);
 const panel=(pts,tone)=>path(c,pts,tone,'#dce9fa38');
 if(!['interceptor','guardian'].includes(kind)){
  const wide=kind==='boss'?.77:kind==='tank'||kind==='bastion'?.48:kind==='lancer'?.17:kind==='hunter'?.36:.30;
  for(const side of [-1,1]){
   const y=side*wide;
   panel([[-.70,y],[-.43,y*.70],[.28,y*.63],[.47,y*.91],[-.18,y*1.08]],side<0?'#bbc6d47c':'#0a1526b8');
   c.strokeStyle='#edf4ff72';c.lineWidth=.013;c.beginPath();c.moveTo(-.63,y*.93);c.lineTo(-.36,y*.78);c.lineTo(.22,y*.72);c.stroke();
   for(let i=0;i<4;i++){c.fillStyle=i%2?'#72849b':'#122237';c.fillRect(-.64+i*.085,y*.86-.018,.038,.036);}
   c.fillStyle=accent;c.fillRect(.16,y*.77-.023,.07,.046);
   if(kind==='gunner'||kind==='tank'||kind==='boss'){panel([[-.43,y*1.03],[.30,y*1.03],[.54,y*.84],[.26,y*.75],[-.49,y*.78]],'#344255');c.fillStyle=accent;c.fillRect(.33,y*.88-.028,.16,.056);}
  }
  if(kind!=='boss'&&kind!=='lancer'){
   const cockpit=c.createLinearGradient(-.2,-.13,.45,.14);
   cockpit.addColorStop(0,'#c5f5ff');cockpit.addColorStop(.27,hostile?'#c66a41':'#477fa9');cockpit.addColorStop(1,'#081321');
   path(c,[[-.24,0],[.04,-.10],[.34,-.065],[.43,0],[.34,.065],[.04,.10]],cockpit,'#d2edff8a');
  }
 }
 if(kind==='hunter'){for(const side of [-1,1])panel([[-.76,side*.38],[-.20,side*.44],[.37,side*.37],[-.08,side*.22]],'#687d94');}
 if(kind==='tank'){for(const side of [-1,1]){c.fillStyle='#172234';c.fillRect(-.28,side*.36-.1,.42,.20);c.fillStyle='#eac49d';c.fillRect(-.19,side*.36-.025,.22,.05);}}
 // Procedural hull components also reflect the functional armor/speed variant.
 if(geometry==='plate'){for(const side of [-1,1]){c.fillStyle=metal;c.fillRect(-.65,side*.55-.07,.5,.14);}}
 if(geometry==='needle'){c.strokeStyle=accent;c.beginPath();c.moveTo(.8,0);c.lineTo(1.3,0);c.stroke();}
 if(geometry==='split'){c.strokeStyle=accent;c.beginPath();c.moveTo(-.9,-.7);c.lineTo(.15,-.7);c.moveTo(-.9,.7);c.lineTo(.15,.7);c.stroke();}
 c.restore();
}

// Art study: fighter-only shapes. Do not route turret or allied calls here.
const ENEMY_ART={"comum":{"juncao":"round","terminacao":"butt","bordaCasco":"#f1cfcb","bordaPainel":"#cfadb0","larguraBordas":0.03,"corPainel":"#3c3243","bocais":"M-.98 -.30v.07 M-.98 .23v.07","larguraTracoBocais":0.06},"scout":{"corCasco":"#cfa28f","corLuz":"#ffa682","casco":"M.98 -.10 .12 -.18 -.37 -.39 -.79 -.39 -.45 -.18 -.98 -.15 -1.01 -.29 -.83 -.36 -1.03 -.35 -1.03 .35 -.83 .36 -1.01 .29 -.98 .15 -.45 .18 -.79 .39 -.37 .39 .12 .18 .98 .10Z","painel":"M.82 0 -.31 -.09 -.60 0 -.31 .09Z","luz":"M-.42 -.13 -.14 -.08 .11 0 -.24 -.02Z"},"hunter":{"corCasco":"#c28480","corLuz":"#ffab83","casco":"M1.12 -.53 .80 -.52 .15 -.39 -.31 -.24 -.56 -.13 -.56 .13 -.31 .24 .15 .39 .80 .52 1.12 .53 .58 .23 .29 .16 .87 .20 1.17 .37 .90 .12 .32 .03 -.10 0 .32 -.03 .90 -.12 1.17 -.37 .87 -.20 .29 -.16 .58 -.23Z","painel":"M-1.01 -.32 -.66 -.38 -.20 -.21 .11 0 -.20 .21 -.66 .38 -1.01 .32 -.78 0Z","luz":"M-.54 -.07 -.27 -.05 -.16 0 -.27 .05 -.54 .07Z"},"gunner":{"corCasco":"#ba97a3","corLuz":"#ff8b79","casco":"M.54 -.19 .22 -.25 .09 -.78 .67 -.82 .74 -1.04 -.34 -1.04 -.58 -.86 -.41 -.45 -.70 -.25 -.99 -.32 -.99 .32 -.70 .25 -.41 .45 -.58 .86 -.34 1.04 .74 1.04 .67 .82 .09 .78 .22 .25 .54 .19Z","painel":"M-.74 0 -.46 -.17 .26 -.15 .48 0 .26 .15 -.46 .17Z","luz":"M.24 -.97 .63 -.97 .60 -.89 .25 -.89Z M.24 .97 .63 .97 .60 .89 .25 .89Z"},"tank":{"corCasco":"#a594ac","corLuz":"#ffbd82","casco":"M.68 -.56 .38 -.76 -.48 -.76 -.84 -.57 -.84 -.34 -1.02 -.31 -1.02 .31 -.84 .34 -.84 .57 -.48 .76 .38 .76 .68 .56 .68 .30 .83 .20 .83 -.20 .68 -.30Z","painel":"M-.65 -.30 -.39 -.51 .33 -.51 .54 -.31 .54 .31 .33 .51 -.39 .51 -.65 .30Z","luz":"M.48 -.19 .64 -.14 .64 .14 .48 .19Z"}};
export const enemyCraftOutline=kind=>Object.hasOwn(ENEMY_ART,kind)&&kind!=='comum'?ENEMY_ART[kind].casco:null;
const enemyPaths=new Map();
export function drawEnemyCraft(c,size,kind,hit=0,geometry='rail'){
 const art=enemyCraftOutline(kind)&&ENEMY_ART[kind];
 if(!art||typeof Path2D!=='function')return drawCraft(c,size,kind,hit,geometry);
 if(!enemyPaths.has(kind)){
  enemyPaths.set(kind,[art.casco,art.painel,art.luz,ENEMY_ART.comum.bocais].map(d=>new Path2D(d)));
 }
 const [hull,panel,light,ports]=enemyPaths.get(kind);
 c.save();c.scale(size*craftVisualScale(kind)[0],size*craftVisualScale(kind)[1]);c.lineJoin='round';c.lineWidth=.03;
 const metal=c.createLinearGradient(-.35,-.8,.35,.8);
 metal.addColorStop(0,'#eed3d7');metal.addColorStop(.37,art.corCasco);metal.addColorStop(1,'#4b354e');
 c.fillStyle=hit>0?'#fff4ee':metal;c.fill(hull);c.strokeStyle='#f1cfcb';c.stroke(hull);
 c.fillStyle='#3c3243';c.fill(panel);c.strokeStyle='#cfadb0';c.stroke(panel);
 c.fillStyle=art.corLuz;c.fill(light);c.strokeStyle=art.corLuz;c.lineWidth=.065;c.stroke(ports);
 c.restore();
}

export function salvoLight(kind,muzzle,level=1,overload=false){
 if(!(muzzle>0))return null;
 const n=Math.max(1,Math.min(3,level|0));
 const ports=kind==='lancer'?[[16.8,0]]:kind==='cyclone'?[[13.3,0]]:kind==='bastion'?[[10.8,-7],[10.8,7]]:kind==='player'?[[10.5,-4.76],[10.5,4.76]].map(p=>p.map(v=>v*pilotHullScale(kind))):[[12.5,-5.6],[12.5,5.6]];
 const [,accent]=palettes[kind]||palettes.player;
 const pulse=Math.min(1,muzzle/.08);
 return {ports:kind==='player'?ports:ports.map(([x,y])=>[x*craftVisualScale(kind)[0],y*craftVisualScale(kind)[1]]),alpha:pulse*pulse,length:(overload?15:8)+n*1.8,accent:overload?'#ffd497':accent};
}
