from pathlib import Path
import sys
root=Path(sys.argv[1])
def edit(name,*pairs):
 p=root/name;s=p.read_text()
 for a,b in pairs:
  if s.count(a)!=1: raise ValueError((name,a,s.count(a)))
  s=s.replace(a,b)
 p.write_text(s)
p=root/'reform-escalation.mjs'
s=p.read_text()
p.write_text(s[:s.index('export const createEscalation')]+"""export const DEFENSE_WAVES=Object.freeze([[0,4],[1,5],[2,6],[2,7],[3,8],[4,9],[4,10],[5,12]].map(([rank,quota])=>Object.freeze({rank,quota})));
export const createEscalation=()=>({wave:0,rank:0,kills:0,nextAt:null,mother:false});
export function countRankKill(state,rank,time){
 const wave=DEFENSE_WAVES[state.wave];
 if(!wave||state.mother||state.nextAt!==null||rank!==state.rank)return null;
 if(++state.kills<wave.quota)return null;
 state.nextAt=time+ESCALATION_SECONDS;
 const next=DEFENSE_WAVES[state.wave+1];
 return {mother:!next,next:next?HOSTILE_RANKS[next.rank].name:'Nêmesis',count:state.kills,wave:state.wave};
}
export function advanceRank(state,time){
 if(state.nextAt===null||time+1e-9<state.nextAt)return false;
 state.nextAt=null;state.kills=0;
 const next=DEFENSE_WAVES[state.wave+1];
 if(!next)state.mother=true;else{state.wave++;state.rank=next.rank;}
 return true;
}
""")
edit('engine.mjs',
 ('!this.escalation||this.escalation.nextAt===null||this.time+1e-9<this.escalation.nextAt','!this.escalation||this.state!==\'playing\'||this.orbitalDock?.hp<=0||this.escalation.nextAt===null||this.time+1e-9<this.escalation.nextAt'),
 ('this.reformNoticeDone(this.escalation.rank)','this.reformNoticeDone(this.escalation.wave)'),
 ("this.emit('reformRank',{rank:this.escalation.rank,name:","this.emit('reformRank',{wave:this.escalation.wave,rank:this.escalation.rank,name:"),
 ('const before=b.hp;b.hp=','''if(b.guard>0){b.guard=Math.max(0,b.guard-damage);b.hit=.12;
      if(b.guard===0){b.guardUntil=b.t+8;this.emit('bossGuardDown');}return;
    }
    const before=b.hp;b.hp='''))
edit('app.mjs',
 ("id:'reform:'+e.rank,source:'COMANDO ORBITAL'", "id:'reform:'+e.wave,source:'COMANDO ORBITAL'"),
 ("'Assinatura Nêmesis confirmada. Prepare-se.'","'A frota confirmou a perda dos caças. A Nêmesis vem em direção à Base Orbital.'"),
 ("banner('NÍVEL '+(e.rank+1)+' / '+e.name.toUpperCase())","banner('ONDA '+(e.wave+1)+' / '+e.name.toUpperCase())"))
edit('boss.mjs',
 ('maxHp,phase:1,','maxHp,guardMax:final&&game.escalation?.mother?Math.round(maxHp*.12):0,guard:final&&game.escalation?.mother?Math.round(maxHp*.12):0,guardUntil:Infinity,bank:0,phase:1,'),
 ('aimHull(b,Math.atan2(vy,vx),.82,dt);',"""const prevAngle=b.angle;
 aimHull(b,Math.atan2(vy,vx),.82,dt);
 const delta=Math.atan2(Math.sin(b.angle-prevAngle),Math.cos(b.angle-prevAngle));
 b.bank+=(clamp(delta/Math.max(dt,.001)*.25,-.23,.23)-b.bank)*(1-Math.exp(-dt*7));
 if(b.guardMax&&b.guard===0&&b.t>=b.guardUntil){b.guard=Math.round(b.guardMax*.55);b.guardMax=0;game.emit('bossGuardRestored');}"""),
 ('const entry=game.entryPoint(a+Math.PI+(i-(count-1)/2)*.34,-55);','const side=i%2===0?1:-1, entry=turretMount(b,side);'))
edit('reform-save.mjs',
 ('HOSTILE_RANKS,ESCALATION_SECONDS','HOSTILE_RANKS,DEFENSE_WAVES,ESCALATION_SECONDS'),
 ('const max=HOSTILE_RANKS.length-1;',"""const max=DEFENSE_WAVES.length-1;
const waveOf=s=>s.version===1?(s.phase==='mother'?max:DEFENSE_WAVES.findIndex(w=>w.rank===s.rank)):s.wave;
const quotaOf=s=>s.version===1?HOSTILE_RANKS[s.rank]?.quota:DEFENSE_WAVES[s.wave]?.quota;"""),
 ("s.version!==1||!int(s.rank,0,max)||!int(s.count,0,HOSTILE_RANKS[s.rank].quota)", "![1,2].includes(s.version)||!int(s.rank,0,HOSTILE_RANKS.length-1)||!int(waveOf(s),0,max)||DEFENSE_WAVES[waveOf(s)].rank!==s.rank||!int(s.count,0,quotaOf(s))"),
 ("s.rank!==max||s.count!==0","waveOf(s)!==max||s.count!==0"),
 ("s.phase==='alert'&&s.count!==HOSTILE_RANKS[s.rank].quota||s.phase==='wave'&&s.count===HOSTILE_RANKS[s.rank].quota","s.phase==='alert'&&s.count!==quotaOf(s)||s.phase==='wave'&&s.count===quotaOf(s)"),
 ("snapshot={version:1,","snapshot={version:2,wave:e.wave,"),
 ("e.rank=s.rank;e.kills=s.count;e.mother=s.phase==='mother';","e.wave=waveOf(s);e.rank=s.rank;e.kills=s.phase==='alert'?DEFENSE_WAVES[e.wave].quota:Math.min(s.count,DEFENSE_WAVES[e.wave].quota-1);e.mother=s.phase==='mother';"),
 ("{rank:s.rank,next:HOSTILE_RANKS[s.rank+1]?.name??'Nêmesis',mother:s.rank===max,count:s.count}","{wave:e.wave,rank:s.rank,next:HOSTILE_RANKS[DEFENSE_WAVES[e.wave+1]?.rank]?.name??'Nêmesis',mother:e.wave===max,count:e.kills}"))

edit('render.mjs',
 ('tilt:.46,roll:this.effects?Math.sin(game.time*.9)*.2:0,hit:b.hit','tilt:.46,roll:this.effects?(b.bank||0):0,hit:b.hit'),
 ("circle(c,0,0,54,null,'#ff725437');c.restore();}this.threat(b,p);","""circle(c,0,0,54,null,'#ff725437');
 if(b.guard>0){c.lineWidth=2.4;circle(c,0,0,59,null,'#7bddffd9');c.fillStyle='#bddfff';c.font='bold 9px system-ui';c.textAlign='center';c.fillText('ESCUDO',0,-67);}
 c.restore();}this.threat(b,p);"""))
edit('app.mjs',("else if(e.type==='reformDuel')","else if(e.type==='bossGuardDown')banner('ESCUDO CAIU / ATAQUE O CASCO');\n    else if(e.type==='bossGuardRestored')banner('ESCUDO RESERVA / ATIVO');\n    else if(e.type==='reformDuel')"))

edit('engine.mjs',
 ("if(order)this.emit('reformAdvance',{...order,rank:this.escalation.rank});",
 """if(order)this.escalation.pendingOrder=order;"""),
 ("""  advanceReform(){
    if(""","""  advanceReform(){
    const s=this.escalation;
    if(s?.pendingOrder){
      if(this.enemies.some(e=>!e.dead&&e.hp>0))return false;
      const order=s.pendingOrder;delete s.pendingOrder;
      s.nextAt=this.time+4.2;this.emit('reformAdvance',{...order,rank:s.rank});
    }
    if("""))
edit('live-notice.mjs',
 ('export function activeNotice(g){',"import {DEFENSE_WAVES} from './reform-escalation.mjs';\nexport function activeNotice(g){"),
 ("if(s?.nextAt!=null&&!s.mother)return {id:'next:'+s.rank,tone:'alert',title:s.rank>=5?'NAVE-MÃE EM APROXIMAÇÃO':'INIMIGO CHAMOU REFORÇOS',copy:s.rank>=5?'Prepare-se para a Nêmesis.':'Uma formação mais forte está a caminho.'};",
 """if(s?.nextAt!=null&&!s.mother&&!s.pendingOrder){
  const final=s.wave===DEFENSE_WAVES.length-1;
  return {id:'next:'+s.wave,tone:'alert',title:final?'NAVE-MÃE EM APROXIMAÇÃO':'INIMIGO CHAMOU REFORÇOS',copy:final?'A frota confirmou a perda dos caças. Prepare-se para a Nêmesis.':'Uma formação mais forte está a caminho.'};
 }"""))
edit('app.mjs',
 ("import {HOSTILE_RANKS","import {DEFENSE_WAVES,HOSTILE_RANKS"),
 ("resume.count+'/'+HOSTILE_RANKS[resume.rank].quota","resume.count+'/'+(DEFENSE_WAVES[resume.wave]?.quota??HOSTILE_RANKS[resume.rank].quota)"),
 ("kills:game?.kills??0,hostiles:","kills:game?.kills??0,boostCharge:game?.player?.boostCharge,escalation:game?.escalation?{wave:game.escalation.wave,rank:game.escalation.rank,mother:game.escalation.mother,nextAt:game.escalation.nextAt}:null,boss:game?.boss?{x:game.boss.x,y:game.boss.y,hp:game.boss.hp,guard:game.boss.guard,warning:game.boss.warning,bank:game.boss.bank}:null,hostiles:"))

edit('engine.mjs',
 ("const margin=roll<.87?130:roll<.97?4:-72;\n    return", """if(this.escalation&&!this.escalation.mother&&this.orbitalDock?.hp>0){
      const d=this.orbitalDock,radius=420+roll*170;
      return {x:d.x+Math.cos(angle)*radius,y:d.y+Math.sin(angle)*radius,arrival:'orbit'};
    }
    const margin=roll<.87?130:roll<.97?4:-72;
    return"""))

