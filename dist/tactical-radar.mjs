import {projectRadarContact,RADAR_RANGE} from './orbital-view.mjs';
const TAU=Math.PI*2;
const palette={pilot:'#ecfaff',ally:'#81dcff',strike:'#c7afff',hostile:'#ffae9d',capital:'#f294c8',objective:'#ffdf99',earth:'#7cb9ff',hazard:'#e2c0ff'};
export function radarFrame(point,pilot,w,h){return projectRadarContact(point,pilot,w,h);}
export function radarContacts(g,{objective=null,courier=null,hazard=null,earth=null}={}){
 const pilot=g.player,dock=g.orbitalDock,host=g.hostileCarrier,contacts=[];
 const add=(body,kind,color,label='',count=0)=>{if(body&&Number.isFinite(body.x)&&Number.isFinite(body.y)&&!body.dead&&body.hp!==0)contacts.push({body,kind,color,label,count});};
 if(earth)add(earth,'earth',palette.earth,'TERRA');
 if(dock)add(dock,'friendlyCapital',dock.hp>0?palette.ally:'#9dabbf','BAIA');
 if(host&&!host.dead)add(host,'capital',palette.capital,'VESPEIRO');
 if(g.boss?.hp>0)add(g.boss,'capital',palette.capital,'NÊMESIS');
 const squads=new Map(),singles=[];
 for(const e of g.enemies||[]){
  if(e.dead||e.hp<=0||e.interceptCourier)continue;
  const d=Math.hypot(e.x-pilot.x,e.y-pilot.y);
  if(e.openingRaider){add(e,'hostile',palette.hostile);continue;}
  if(e.squad?.id||e.hiveWing){
   const key=e.squad?.id??'hive',cell=squads.get(key)||{x:0,y:0,n:0};
   cell.x+=e.x;cell.y+=e.y;cell.n++;squads.set(key,cell);
  }else if(d<=RADAR_RANGE)singles.push({e,d});
 }
 singles.sort((a,b)=>a.d-b.d);for(const {e} of singles.slice(0,14))add(e,'hostile',palette.hostile);
 for(const cell of [...squads.values()].slice(0,8))add({x:cell.x/cell.n,y:cell.y/cell.n},'squad',palette.hostile,'',cell.n);
 for(const wing of dock?.wings||[])if(!wing.dead&&wing.hp>0)add(wing,'ally',wing.assignment==='strike'?palette.strike:palette.ally);
 for(const escort of g.escorts||[])if(escort.hp>0)add(escort,'ally',palette.ally);
 if(hazard)add(hazard.field,'hazard',hazard.color||palette.hazard);
 if(courier?.hp>0)add(courier,'courier',palette.objective,'MENSAGEIRO');
 if(objective)add(objective,'objective',palette.objective);
 return contacts;
}
export function radarObjectiveText(pilot,objective){
 if(!objective)return 'ALCANCE '+RADAR_RANGE+' u';
 const distance=Math.round(Math.hypot(objective.x-pilot.x,objective.y-pilot.y));
 return 'ALVO '+distance+' u'+(distance>RADAR_RANGE?' · FORA':'');
}
export function drawTacticalRadar(c,w,h,pilot,contacts,time=0){
 const cx=w/2,cy=h/2,radius=Math.min(w,h)/2-17,loc=p=>radarFrame(p,pilot,w,h);
 const line=(x1,y1,x2,y2)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();};
 c.clearRect(0,0,w,h);c.save();
 // Discrete rings correspond to the nonlinear tactical projection, not fictitious distances.
 c.lineWidth=1;c.strokeStyle='#749ec744';
 for(const d of [450,900,1500]){
  const rr=loc({x:pilot.x+d,y:pilot.y}).x-cx;
  c.beginPath();c.arc(cx,cy,rr,0,TAU);c.stroke();
 }
 c.strokeStyle='#769ec32f';line(cx-radius,cy,cx+radius,cy);line(cx,cy-radius,cx,cy+radius);
 for(let i=0;i<24;i++){
  const a=i*TAU/24,inner=radius-(i%6===0?9:4);
  c.strokeStyle=i%6===0?'#a4ceefb0':'#6a94b55c';
  line(cx+Math.cos(a)*inner,cy+Math.sin(a)*inner,cx+Math.cos(a)*radius,cy+Math.sin(a)*radius);
 }
 c.font='700 13px monospace';c.textAlign='center';c.fillStyle='#98b2ce';c.fillText('N',cx,cy-radius-5);c.fillText('S',cx,cy+radius+11);
 c.fillText('O',cx-radius-10,cy+3);c.fillText('L',cx+radius+10,cy+3);
 c.textAlign='left';c.font='600 11px monospace';c.fillStyle='#7999bc';c.fillText('450',cx+radius*.45+2,cy+11);c.fillText('1500',cx+radius-23,cy+radius*.72);
 // A faint scanning sector is purely decorative and does not hide live contacts.
 const sweep=(time*.72)%TAU;c.globalAlpha=.18;c.fillStyle='#498acc';c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,radius,sweep-.32,sweep);c.closePath();c.fill();c.globalAlpha=1;
 const heading=Number.isFinite(pilot.angle)?pilot.angle:0;
 c.strokeStyle='#b7e6ff80';c.lineWidth=1.5;line(cx,cy,cx+Math.cos(heading)*radius*.28,cy+Math.sin(heading)*radius*.28);
 const speed=Math.hypot(pilot.vx||0,pilot.vy||0);
 if(speed>25){const a=Math.atan2(pilot.vy,pilot.vx),len=Math.min(radius*.38,10+speed*.025);c.strokeStyle='#b6a5ffb0';c.setLineDash([3,3]);line(cx,cy,cx+Math.cos(a)*len,cy+Math.sin(a)*len);c.setLineDash([]);}
 const labels=[];
 for(const contact of contacts){
  const {body,kind,color,label,count}=contact,q=loc(body),x=q.x,y=q.y;
  c.save();c.translate(x,y);c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2;
  if(q.out){c.save();c.rotate(q.angle);c.beginPath();c.moveTo(8,-4);c.lineTo(13,0);c.lineTo(8,4);c.stroke();c.restore();}
  c.beginPath();
  switch(kind){
   case 'earth':c.arc(0,0,8,0,TAU);c.stroke();c.beginPath();c.ellipse(0,0,3.5,8,0,0,TAU);c.stroke();line(-7,0,7,0);break;
   case 'friendlyCapital':case 'capital':
    c.moveTo(-10,-5);c.lineTo(5,-7);c.lineTo(10,0);c.lineTo(5,7);c.lineTo(-10,5);c.closePath();c.stroke();line(-7,0,6,0);break;
   case 'ally':c.moveTo(0,-5);c.lineTo(5,4);c.lineTo(0,2);c.lineTo(-5,4);c.closePath();c.stroke();break;
   case 'hostile':c.moveTo(0,-5);c.lineTo(6,0);c.lineTo(0,5);c.lineTo(-6,0);c.closePath();c.stroke();break;
   case 'squad':c.moveTo(-7,-5);c.lineTo(0,1);c.lineTo(7,-5);c.moveTo(-7,1);c.lineTo(0,7);c.lineTo(7,1);c.stroke();c.font='700 12px monospace';c.textAlign='left';c.fillText(String(count),9,3);break;
   case 'courier':c.moveTo(-7,-5);c.lineTo(0,0);c.lineTo(-7,5);c.moveTo(0,-5);c.lineTo(7,0);c.lineTo(0,5);c.stroke();break;
   case 'hazard':c.arc(0,0,7,0,TAU);c.stroke();c.beginPath();c.arc(0,0,3,0,TAU);c.stroke();break;
   case 'objective':for(const sx of [-1,1])for(const sy of [-1,1]){c.moveTo(sx*12,sy*6);c.lineTo(sx*12,sy*12);c.lineTo(sx*6,sy*12);}c.stroke();break;
  }
  c.restore();
  if(label)labels.push({x,y,label,color});
 }
 // Reserve the center and prevent label collisions. Never draw text outside the canvas.
 const occupied=[{l:cx-13,r:cx+13,t:cy-13,b:cy+13}];
 c.font='700 13px monospace';c.textAlign='left';
 for(const p of labels.sort((a,b)=>(a.label==='MENSAGEIRO'?-1:b.label==='MENSAGEIRO'?1:0))){
  const width=c.measureText(p.label).width;
  for(const [dx,dy] of [[12,-4],[-width-12,-4],[12,14],[-width-12,14]]){
   const x=Math.max(3,Math.min(w-width-3,p.x+dx)),y=Math.max(15,Math.min(h-3,p.y+dy)),box={l:x-2,r:x+width+2,t:y-14,b:y+4};
   if(occupied.some(q=>box.l<q.r&&box.r>q.l&&box.t<q.b&&box.b>q.t))continue;
   c.strokeStyle='#07101d';c.lineWidth=3;c.strokeText(p.label,x,y);c.fillStyle=p.color;c.fillText(p.label,x,y);occupied.push(box);break;
  }
 }
 c.translate(cx,cy);c.rotate(heading);c.fillStyle=palette.pilot;c.strokeStyle='#102439';c.lineWidth=1.5;
 c.beginPath();c.moveTo(11,0);c.lineTo(-7,-6);c.lineTo(-4,0);c.lineTo(-7,6);c.closePath();c.stroke();c.fill();
 c.restore();
}
