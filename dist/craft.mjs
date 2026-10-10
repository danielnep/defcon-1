const palettes={player:['#d9e8f0','#80e8ff'],assault:['#bdcedf','#9ef2ff'],scout:['#827687','#ff8171'],hunter:['#ada0a5','#ffa568'],gunner:['#81778b','#ff756b'],tank:['#a3949b','#ffc27d'],boss:['#9c8f9d','#ff7866'],interceptor:['#b4a9cb','#cfb2ff'],guardian:['#b0c7c7','#81ffd8']};
const path=(c,points,fill,stroke)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke();}};
// Small fabricated hulls. Silhouette, moving hardware and light identify each role.
export function drawCraft(c,size,kind='player',hit=0,geometry='rail'){
 const [metal,accent]=palettes[kind]||palettes.scout;c.save();c.scale(size,size);c.lineWidth=.035;const g=c.createLinearGradient(0,-.75,0,.7);g.addColorStop(0,metal);g.addColorStop(.25,'#3b4354');g.addColorStop(.55,'#161d2c');g.addColorStop(1,metal);const fill=hit>0?'#f3fbff':g;
 const rail=(x,y,w,h)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);c.strokeStyle=accent+'85';c.strokeRect(x,y,w,h);c.fillStyle=accent;c.fillRect(x+w-.14,y+.035,.09,h-.07);};
 if(kind==='interceptor'||kind==='guardian'){path(c,[[.45,0],[.12,-.5],[-.45,-.35],[-.45,.35],[.12,.5]],fill,accent);c.fillStyle=accent;c.fillRect(-.22,-.1,.38,.2);}
 else if(kind==='boss'){path(c,[[1.05,0],[.6,-.83],[-.65,-.85],[-1.05,-.4],[-1.05,.4],[-.65,.85],[.6,.83]],fill,accent+'65');for(const side of [-1,1]){rail(-.72,side*.6-.13,1.05,.26);rail(.3,side*.38-.12,.9,.24);}c.beginPath();c.arc(-.13,0,.38,0,Math.PI*2);c.fillStyle='#080816';c.fill();c.strokeStyle=accent;c.lineWidth=.06;c.stroke();c.fillStyle=accent;c.fillRect(-.33,-.06,.4,.12);}
 else if(kind==='tank'){path(c,[[.8,-.35],[.35,-.62],[-.85,-.62],[-1,-.35],[-1,.35],[-.85,.62],[.35,.62],[.8,.35]],fill,accent+'65');rail(-.62,-.28,1.15,.56);for(const side of [-1,1])rail(-.35,side*.45-.07,.55,.14);c.fillStyle=accent;c.fillRect(.57,-.13,.22,.26);}
 else if(kind==='gunner'){path(c,[[.45,-.65],[-.8,-.65],[-1,-.4],[-1,.4],[-.8,.65],[.45,.65],[.73,.28],[.73,-.28]],fill,accent+'65');for(const side of [-1,1])rail(-.35,side*.5-.09,1.15,.18);rail(-.5,-.12,1.45,.24);}
 else if(kind==='hunter'){path(c,[[.5,-.28],[-.95,-.38],[-1.12,-.2],[-1.12,.2],[-.95,.38],[.5,.28],[.8,0]],fill,accent+'65');for(const side of [-1,1])rail(-.62,side*.48-.1,1.6,.2);c.fillStyle=accent;c.fillRect(-.7,-.08,.7,.16);}
 else if(kind==='scout'){path(c,[[1.07,0],[.43,-.34],[-.78,-.33],[-1,-.14],[-1,.14],[-.78,.33],[.43,.34]],fill,accent+'80');rail(-.33,-.09,1.02,.18);}
 else{path(c,[[.83,-.22],[.48,-.36],[-.83,-.29],[-1,-.1],[-1,.1],[-.83,.29],[.48,.36],[.83,.22]],fill,accent+'80');for(const side of [-1,1])rail(-.63,side*(kind==='assault'?.4:.48)-.09,1.78,.18);rail(-.65,-.075,1.3,.15);c.fillStyle='#edfaff';c.fillRect(.32,-.1,.17,.2);}
 // Procedural hull components also reflect the functional armor/speed variant.
 if(geometry==='plate'){for(const side of [-1,1]){c.fillStyle=metal;c.fillRect(-.65,side*.55-.07,.5,.14);}}
 if(geometry==='needle'){c.strokeStyle=accent;c.beginPath();c.moveTo(.8,0);c.lineTo(1.3,0);c.stroke();}
 if(geometry==='split'){c.strokeStyle=accent;c.beginPath();c.moveTo(-.9,-.7);c.lineTo(.15,-.7);c.moveTo(-.9,.7);c.lineTo(.15,.7);c.stroke();}
 c.restore();
}
