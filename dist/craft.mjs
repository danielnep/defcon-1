const palettes={lancer:['#d9d4ef','#cdb3ff'],cyclone:['#e5d5c3','#ffcb87'],bastion:['#c4ded7','#81ffd8'],player:['#d9e8f0','#80e8ff'],assault:['#bdcedf','#9ef2ff'],scout:['#827687','#ff8171'],hunter:['#ada0a5','#ffa568'],gunner:['#81778b','#ff756b'],tank:['#a3949b','#ffc27d'],boss:['#9c8f9d','#ff7866'],interceptor:['#b4a9cb','#cfb2ff'],guardian:['#b0c7c7','#81ffd8']};
const path=(c,points,fill,stroke)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke();}};
// Small fabricated hulls. Silhouette, moving hardware and light identify each role.
export function drawCraft(c,size,kind='player',hit=0,geometry='rail'){
 const [metal,accent]=palettes[kind]||palettes.scout;c.save();c.scale(size,size);c.lineWidth=.018;const g=c.createLinearGradient(0,-.75,0,.7);g.addColorStop(0,metal);g.addColorStop(.25,'#3b4354');g.addColorStop(.55,'#161d2c');g.addColorStop(1,metal);const fill=hit>0?'#f3fbff':g;
 const rail=(x,y,w,h)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);c.strokeStyle=accent+'85';c.strokeRect(x,y,w,h);c.fillStyle='#0a1325';c.fillRect(x+.045,y+.035,w-.22,Math.max(.015,h-.07));c.strokeStyle='#e3f5ff55';c.lineWidth=.012;c.beginPath();c.moveTo(x+.03,y+.018);c.lineTo(x+w-.04,y+.018);c.stroke();c.fillStyle='#b8d1e5';c.fillRect(x+.065,y+h*.45,.12,.025);c.fillStyle=accent;c.fillRect(x+w-.14,y+.035,.09,h-.07);};
 if(['player','assault','lancer','cyclone'].includes(kind)){for(const side of [-1,1]){path(c,[[-.77,side*.16],[-.35,side*.2],[-.18,side*.5],[-.54,side*.5]],fill,'#98bed52c');}}
 if(kind==='interceptor'||kind==='guardian'){path(c,[[.45,0],[.12,-.5],[-.45,-.35],[-.45,.35],[.12,.5]],fill,accent);c.fillStyle=accent;c.fillRect(-.22,-.1,.38,.2);}
 else if(kind==='boss'){
  // Twin armored nacelles surround a exposed magnetic reactor, not a scaled fighter.
  for(const side of [-1,1]){const y=side*.68;path(c,[[-.86,y-.23],[.64,y-.23],[1.03,y-.1],[1.03,y+.1],[.64,y+.23],[-.86,y+.23],[-1.05,y+.09],[-1.05,y-.09]],fill,accent+'b0');rail(-.58,y-.09,1.12,.18);c.fillStyle='#ffd9aa';for(let i=0;i<3;i++)c.fillRect(-.82+i*.18,y-.18,.07,.045);}
  path(c,[[-.68,-.27],[.32,-.48],[.7,-.22],[.7,.22],[.32,.48],[-.68,.27]],fill,accent+'70');
  c.fillStyle='#080b16';c.beginPath();c.arc(-.08,0,.37,0,Math.PI*2);c.fill();c.lineWidth=.045;c.strokeStyle=accent;c.stroke();c.beginPath();c.arc(-.08,0,.24,0,Math.PI*2);c.strokeStyle='#ffdbb4';c.stroke();c.fillStyle='#fff0d5';c.fillRect(-.18,-.055,.2,.11);
  for(const side of [-1,1]){c.strokeStyle='#fdd7be';c.lineWidth=.025;c.beginPath();c.moveTo(-.2,side*.38);c.lineTo(.3,side*.63);c.stroke();}
 }
 else if(kind==='lancer'){path(c,[[1.2,-.12],[.7,-.25],[-1,-.23],[-1.18,0],[-1,.23],[.7,.25],[1.2,.12]],fill,accent+'a0');for(const side of [-1,1]){rail(-.8,side*.35-.07,1.55,.14);c.strokeStyle=accent;c.beginPath();c.moveTo(-.7,side*.5);c.lineTo(.55,side*.35);c.stroke();}rail(-.4,-.055,1.85,.11);c.fillStyle='#f8eeff';c.fillRect(.2,-.045,1.2,.09);}
 else if(kind==='cyclone'){path(c,[[.8,0],[.47,-.56],[-.68,-.66],[-1.03,-.25],[-1.03,.25],[-.68,.66],[.47,.56]],fill,accent+'a0');for(const side of [-1,1])rail(-.35,side*.52-.09,1.3,.18);rail(-.5,-.09,1.6,.18);c.beginPath();c.arc(-.45,0,.26,0,Math.PI*2);c.strokeStyle=accent;c.stroke();}
 else if(kind==='bastion'){path(c,[[.72,-.38],[.4,-.66],[-.82,-.66],[-1,-.34],[-1,.34],[-.82,.66],[.4,.66],[.72,.38]],fill,accent+'a0');for(const side of [-1,1]){rail(-.54,side*.48-.13,1.3,.26);c.fillStyle=accent+'65';c.fillRect(-.65,side*.26-.06,.44,.12);}path(c,[[.42,0],[.12,-.2],[-.43,-.15],[-.43,.15],[.12,.2]],'#122a30',accent);}
 else if(kind==='tank'){path(c,[[.8,-.35],[.35,-.62],[-.85,-.62],[-1,-.35],[-1,.35],[-.85,.62],[.35,.62],[.8,.35]],fill,accent+'65');rail(-.62,-.28,1.15,.56);for(const side of [-1,1])rail(-.35,side*.45-.07,.55,.14);c.fillStyle=accent;c.fillRect(.57,-.13,.22,.26);}
 else if(kind==='gunner'){path(c,[[.45,-.65],[-.8,-.65],[-1,-.4],[-1,.4],[-.8,.65],[.45,.65],[.73,.28],[.73,-.28]],fill,accent+'65');for(const side of [-1,1])rail(-.35,side*.5-.09,1.15,.18);rail(-.5,-.12,1.45,.24);}
 else if(kind==='hunter'){path(c,[[.5,-.28],[-.95,-.38],[-1.12,-.2],[-1.12,.2],[-.95,.38],[.5,.28],[.8,0]],fill,accent+'65');for(const side of [-1,1])rail(-.62,side*.48-.1,1.6,.2);c.fillStyle=accent;c.fillRect(-.7,-.08,.7,.16);}
 else if(kind==='scout'){path(c,[[1.07,0],[.43,-.34],[-.78,-.33],[-1,-.14],[-1,.14],[-.78,.33],[.43,.34]],fill,accent+'80');rail(-.33,-.09,1.02,.18);}
 else{path(c,[[.83,-.22],[.48,-.36],[-.83,-.29],[-1,-.1],[-1,.1],[-.83,.29],[.48,.36],[.83,.22]],fill,accent+'80');for(const side of [-1,1])rail(-.63,side*(kind==='assault'?.4:.48)-.09,1.78,.18);rail(-.65,-.075,1.3,.15);c.fillStyle='#edfaff';c.fillRect(.32,-.1,.17,.2);}
 // Surface hardware is legible in the hangar and collapses to highlights in flight.
 if(['player','assault','lancer','cyclone','bastion'].includes(kind)){
   if(kind!=='lancer'){path(c,[[-.66,-.12],[.18,-.17],[.39,0],[.18,.17],[-.66,.12]],'#0b1525','#7696ac70');path(c,[[.04,-.09],[.24,-.065],[.32,0],[.24,.065],[.04,.09]],'#102e49','#bbf5ff90');c.fillStyle='#defaffaa';c.fillRect(.12,-.032,.12,.016);}
   for(const side of [-1,1]){c.fillStyle='#0b1322';c.fillRect(-.94,side*.2-.06,.14,.12);c.fillStyle=accent;c.fillRect(-.96,side*.2-.033,.06,.066);c.strokeStyle='#ddefff30';c.lineWidth=.01;c.beginPath();c.moveTo(-.65,side*.22);c.lineTo(-.25,side*.22);c.stroke();for(let i=0;i<3;i++){c.fillStyle='#bad3e155';c.fillRect(-.71+i*.08,side*.28-.011,.026,.022);}}
 }
 // Procedural hull components also reflect the functional armor/speed variant.
 if(geometry==='plate'){for(const side of [-1,1]){c.fillStyle=metal;c.fillRect(-.65,side*.55-.07,.5,.14);}}
 if(geometry==='needle'){c.strokeStyle=accent;c.beginPath();c.moveTo(.8,0);c.lineTo(1.3,0);c.stroke();}
 if(geometry==='split'){c.strokeStyle=accent;c.beginPath();c.moveTo(-.9,-.7);c.lineTo(.15,-.7);c.moveTo(-.9,.7);c.lineTo(.15,.7);c.stroke();}
 c.restore();
}
