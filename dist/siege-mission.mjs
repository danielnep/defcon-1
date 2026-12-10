import {beforeMissionEvent} from './mission-notices.mjs';
// The route is anchored once to the sector entry, not to the camera or current heading.
export function createSiege(p,extended=false){
 const route=[{d:590,angle:p.angle},{d:715,angle:p.angle+.43}];
 if(extended)route.push({d:785,angle:p.angle-.72});
 let x=p.x,y=p.y;
 const gates=route.map(({d,angle})=>({x:x+=Math.cos(angle)*d,y:y+=Math.sin(angle)*d,angle,r:108}));
 return {gates,crossed:0,patrols:0,clearAt:null,extended,guards:[]};
}
// Validate the saved geometry before committing any part of the checkpoint.
export function decodeSiegeRoute(route,mission){
 if(!mission||!Array.isArray(route)||route.length!==mission.gates.length)return null;
 const valid=v=>Number.isFinite(v)&&Math.abs(v)<=1e7;
 if(!Array.from(route).every(q=>q&&valid(q.x)&&valid(q.y)&&valid(q.angle)&&q.r===108))return null;
 return route.map(({x,y,angle,r})=>({x,y,angle,r}));
}
const remaining=m=>m.extended?m.guards.filter(e=>!e.dead&&e.hp>0).length:0;
export function siegeGate(g){const m=g.siegeMission;return m&&!remaining(m)?m.gates[m.crossed]??null:null;}
export function siegeStatus(g){
 const m=g.siegeMission;
 const count=remaining(m);
 return m.clearAt!==null?'Rota aberta para Ruptura':count?'Limpe o bloqueio · '+count+' hostis': 'Sinais da rota · '+m.crossed+'/'+m.gates.length;
}
function launch(g,gate,index){
 const p=g.player,heading=gate.angle+(index===0?1.05:-1.10),count=index+3;
 for(let i=0;i<count;i++){
  const slot=i-(count-1)/2,point=g.entryPoint(heading+slot*.28,100);
  const e=g.spawnEnemy(i===0?'hunter':index>=1&&i===count-1?'gunner':'scout',point.x,point.y);
  g.siegeMission.guards.push(e);e.siegePatrol=index+1;e.fire=1.7+i*.21;
  e.squad={id:'siege-'+index,heading:Math.atan2(point.y-p.y,point.x-p.x),slot,count,pattern:index===0?'arc':'pincer',started:g.time,fireAt:g.time+3.3+i*.22};
 }
}
export function stepSiege(g){
 const m=g.siegeMission;
 if(!m||g.state!=='playing')return false;
 if(m.clearAt!==null)return g.time-m.clearAt>=1.45;
 const gate=m.gates[m.crossed];
 if(m.patrols===m.crossed&&(m.crossed>0||g.stageTime>=.8)){
  if(!beforeMissionEvent(g,'siege:patrol:'+m.crossed,{title:m.crossed===0?'Atravesse o bloqueio':'Próxima patrulha · '+(m.crossed+1)+'/'+m.gates.length,copy:'Limpe os hostis e cruze o sinal verde no radar.',tone:'intel'}))return false;
  launch(g,gate,m.crossed);m.patrols++;if(m.crossed===0)g.emit('siegeStart');
 }
 if(remaining(m)>0||Math.hypot(g.player.x-gate.x,g.player.y-gate.y)>gate.r)return false;
 m.crossed++;m.guards=[];
 if(m.extended)g.rewards.drop(g,gate.x,gate.y,['guard','capacitor','core'][m.crossed-1],[g.player.maxShield*.5,27,5][m.crossed-1]);
 if(m.crossed===m.gates.length){m.clearAt=g.time;g.emit('siegeClear');}
 else g.emit('siegeCrossed',{crossed:m.crossed,total:m.gates.length});
 return false;
}
