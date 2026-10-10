const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const ESCORT_NAMES={assault:'Vórtex',interceptor:'Prisma',guardian:'Égide'};
export class Escort {
  constructor(role,level,p){this.role=role;this.level=level;this.x=p.x;this.y=p.y;this.angle=p.angle;this.cooldown=0;this.flash=0;this.trail=[];this.charges=role==='guardian'?level:0;this.recharge=0;this.beams=[];}
  upgrade(level){if(this.role==='guardian')this.charges=Math.min(level,this.charges+level-this.level);this.level=level;}
  get chargeMax(){return this.level;}
  get rechargeMax(){return 14-this.level*2;}
  update(dt,game){
    const p=game.player,slot={assault:[-22,-53],interceptor:[-42,53],guardian:[-68,0]}[this.role],fx=Math.cos(p.angle),fy=Math.sin(p.angle),tx=p.x+fx*slot[0]-fy*slot[1],ty=p.y+fy*slot[0]+fx*slot[1];
    const follow=1-Math.exp(-dt*12);this.x+=(tx-this.x)*follow;this.y+=(ty-this.y)*follow;this.angle=p.angle;this.cooldown=Math.max(0,this.cooldown-dt);this.flash=Math.max(0,this.flash-dt);this.beams=this.beams.filter(b=>(b.life-=dt)>0);
    this.trail.unshift({x:this.x,y:this.y});if(this.trail.length>14)this.trail.pop();
    if(this.role==='assault'&&this.cooldown<=0){
      let target=null,best=300+this.level*40;
      for(const e of [...game.enemies,...(game.boss?[game.boss]:[])]){if(e.dead||e.hp<=0||e.warning>0)continue;const d=distance(e,this);if(d<best){target=e;best=d;}}
      if(target){const a=Math.atan2(target.y-this.y,target.x-this.x),velocity=840;this.angle=a;for(let i=0;i<this.level;i++){const offset=(i-(this.level-1)/2)*7;const x=this.x+Math.cos(a)*18-Math.sin(a)*offset,y=this.y+Math.sin(a)*18+Math.cos(a)*offset;game.bullets.push({x,y,px:x,py:y,vx:Math.cos(a)*velocity,vy:Math.sin(a)*velocity,r:3,life:.65,damage:19+this.level*4,escort:true});}this.cooldown=.72-this.level*.1;this.flash=.15;game.emit('escortShot',{role:this.role,x:this.x,y:this.y});}
    }
    if(this.role==='interceptor'&&this.cooldown<=0){
      const targets=game.hostile.filter(s=>s.life>0&&distance(s,p)<115+this.level*25).sort((a,b)=>distance(a,p)-distance(b,p)).slice(0,this.level);
      if(targets.length){for(const s of targets){s.life=0;this.beams.push({x:s.x,y:s.y,life:.22});}this.flash=.25;this.cooldown=2.8-this.level*.4;game.emit('escortBlock',{role:this.role,count:targets.length});}
    }
    if(this.role==='guardian'&&this.charges<this.chargeMax){this.recharge+=dt;while(this.recharge>=this.rechargeMax&&this.charges<this.chargeMax){this.recharge-=this.rechargeMax;this.charges++;game.emit('guardianReady',{charges:this.charges});}if(this.charges===this.chargeMax)this.recharge=0;}
  }
  absorb(game){if(this.role!=='guardian'||this.charges<=0)return false;this.charges--;this.flash=.35;game.player.guardianFlash=.35;game.player.invul=Math.max(game.player.invul,.7);game.rings.push({x:game.player.x,y:game.player.y,r:0,max:65,life:.35,total:.35,color:'#81ffd8'});game.emit('guardianBlock',{charges:this.charges});return true;}
}
