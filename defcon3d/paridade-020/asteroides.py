from pathlib import Path
import sys
target=Path(sys.argv[1])
def edit(name,f):
 p=target/name;s=p.read_text();t=f(s);assert t!=s;p.write_text(t)
def engine(s):
 old=s[s.index('    const hostileTarget=this.forwardTarget()'):s.index('    this.trailTimer',s.index('    const hostileTarget=this.forwardTarget()'))]
 s=s.replace(old,'    const target=this.forwardTarget();p.targetId=target?.id??null;\n',1)
 a=s.index('    if(rock){const point=projectileContact(rock,shot);'); b=s.index('for(const e of this.enemies)',a)
 s=s[:a]+"""    if(rock){this.emit('visualContact',{material:'stone',...projectileContact(rock,shot)});this.emit('rock:shotBlocked',{rockId:rock.rockId??null});shot.life=0;continue;}"""+s[b:]
 needle="    const p=this.player;if(this.state!=='playing'||p.invul>0)return false;"
 new="""    const p=this.player;if(this.state!=='playing')return false;
    if(source==='asteroid'){
      const loss=Math.min(p.hp,Math.max(1,Math.min(6,Math.round(damage))));
      p.hp=Math.max(0,p.hp-loss);this.damageImpact=noteImpact(this.damageImpact,'hull',this.time,loss);
      this.shake=Math.max(this.shake,3);this.flash=Math.max(this.flash,.1);
      this.director.noteHurt();this.emit('hurt',{damage:loss,source});this.resolvePlayerDefeat(source);return true;
    }
    if(p.invul>0)return false;"""
 assert needle in s
 s=s.replace(needle,new,1)
 return s
edit('engine.mjs',engine)
def rock(s):
 a=s.index(" let removed=false;",s.index("function hullRockContacts"))
 b=s.index("   const state=rockState",a)
 s=s[:a]+s[a:b].replace(" let removed=false;\n","").replace("if(isBrokenRock(game,rock)){removed=true;continue;}","if(isBrokenRock(game,rock))continue;")+s[b:]
 a=s.index("   const state=rockState",a);b=s.index("  }else if(d<sum)",a)
 s=s[:a]+"""   // Rocks are obstacles: depenetrate and rebound, never melt under repeated contact.
   const impulse=closing*1.08;
   p.vx+=nx*impulse;p.vy+=ny*impulse;
   const offset=Math.max(0,sum-d+.02);p.x+=nx*offset;p.y+=ny*offset;
   if(rock.shower){const m=Math.min(.65,(hullR/rock.r)**2);rock.vx-=nx*impulse*m;rock.vy-=ny*impulse*m;}
   if(owner==='player')game.noteFlightCollision?.(impulse);
   if(closing>8&&game.time-(p.lastRockDamageAt??-Infinity)>=.46){
    p.lastRockDamageAt=game.time;
    const amount=Math.max(1,Math.min(6,Math.round(closing/Math.max(24,cruise)*3.4)));
    game.emit('visualContact',{material:'stone',x:rock.x+nx*rock.r,y:rock.y+ny*rock.r,nx,ny});
    if(owner==='player')game.hurt(amount,'asteroid',{x:rock.x,y:rock.y});
    else if(p===game.boss)game.damageBoss(amount);
    else game.damageEnemy(p,amount);
   }
"""+s[b:]
 return s.replace(" if(removed)game.asteroids=game.asteroids.filter(r=>!isBrokenRock(game,r));\n","")
edit('asteroid-impact.mjs',rock)
def laser(s):
 a=s.index("   if(hit.rock){")
 b=s.index("   return;",a)
 return s[:a]+"""   if(hit.rock){game.emit('visualContact',{material:'stone',x:hit.x,y:hit.y,nx:-Math.cos(charge.angle),ny:-Math.sin(charge.angle)});game.emit('rock:shotBlocked',{rockId:rockKey(hit.rock),laser:true});}
"""+s[b:]
edit('rock-laser.mjs',laser)
def cable(s):
 s=s.replace("Laser Anti-Asteroide","Laser de Proximidade").replace("Seu laser mineral já vem equipado desde a saída. Não dispara em naves.","Sinaliza asteroides próximos com um feixe curto. Não destrói rochas nem dispara em naves.")
 s=s.replace("    damageRock(g,r,rockState(g,r).hp,{source:'cable',owner:'player',nx:Math.cos(p.angle),ny:Math.sin(p.angle)});\n    g.asteroids=g.asteroids.filter(o=>o!==r);","    r.vx=(a.vx||0)*.33;r.vy=(a.vy||0)*.33; // stops the cable, not the obstacle")
 return s
edit('hangar-arsenal.mjs',cable)
def app(s):
 s=s.replace('let shotsObserved=0;', 'let shotsObserved=0,rocksBlocked=0,rockHullHits=0;')
 s=s.replace("if(e.type==='shot')shotsObserved+=e.count||1;","if(e.type==='shot')shotsObserved+=e.count||1;\n    if(e.type==='rock:shotBlocked')rocksBlocked++;\n    if(e.type==='hurt'&&e.source==='asteroid')rockHullHits++;")
 s=s.replace('shotsObserved,bullets:','shotsObserved,rocksBlocked,rockHullHits,rocks:game?.asteroids?.filter(r=>r.collidable!==false).sort((a,b)=>Math.hypot(a.x-game.player.x,a.y-game.player.y)-Math.hypot(b.x-game.player.x,b.y-game.player.y)).slice(0,10).map(r=>({x:r.x,y:r.y,r:r.r,id:r.rockId??null,hp:r.hp??null}))??[],bullets:')
 return s.replace("'LASER ANTI-ASTEROIDE'","'LASER DE PROXIMIDADE'")
edit('app.mjs',app)

