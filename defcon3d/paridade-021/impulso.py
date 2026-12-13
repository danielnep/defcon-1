from pathlib import Path
import sys
root=Path(sys.argv[1])
def edit(name,*pairs):
 p=root/name;s=p.read_text()
 for a,b in pairs:
  if s.count(a)!=1: raise ValueError((name,a,s.count(a)))
  s=s.replace(a,b)
 p.write_text(s)
edit('fleet.mjs',*[("name:'"+old+"'","name:'"+new+"'") for old,new in [('Vanguarda','Vésper'),('Lança','Argent'),('Ciclone','Siroco'),('Bastião','Égide')] if ("name:'"+old+"'") in (root/'fleet.mjs').read_text()])
edit('engine.mjs',
 ('this.spawnTimer=.12;','this.spawnTimer=.12;this.nextUtilityPickup=7;'),
 ('dashTime:0,dashCd:0,pulseCd:0','dashTime:0,dashCd:0,boostCharge:100,pulseCd:0'),
 ("this.flightAwaiting||p.dashCd>0)return false;p.dashX","this.flightAwaiting||p.dashCd>0||p.boostCharge<34)return false;p.boostCharge-=34;p.dashX"),
 ("stepPickups(dt){const p=this.player;","""stepPickups(dt){const p=this.player;
    if(this.time>=this.nextUtilityPickup){
      this.nextUtilityPickup=this.time+18;
      const type=p.hp<p.maxHp*.78?'repair':'boost';
      if(!this.pickups.some(item=>item.life>0&&item.type===type)){
        const a=p.angle+.32;
        this.rewards.drop(this,p.x+Math.cos(a)*245,p.y+Math.sin(a)*245,type,type==='boost'?48:Math.ceil(p.maxHp*.24));
      }
    }"""),
 ("else if(loot.type==='repair')p.hp=Math.min(p.maxHp,p.hp+loot.value);","else if(loot.type==='repair')p.hp=Math.min(p.maxHp,p.hp+loot.value);\n        else if(loot.type==='boost'){p.boostCharge=Math.min(100,p.boostCharge+loot.value);p.dashCd=0;}"),
 ("p.dashCd=Math.max(0,p.dashCd-dt);p.pulseCd","p.dashCd=Math.max(0,p.dashCd-dt);p.boostCharge=Math.min(100,p.boostCharge+4.2*dt);p.pulseCd"))
edit('render.mjs',
 ('const PEARL_PALETTE={',"const PEARL_PALETTE={boost:['#eaffc6','#246649','#569e61','#b4ff6e'],"),
 ('const PEARL_MARK={','const PEARL_MARK={boost:[[[2,-7],[-4,1],[0,1],[-2,7],[5,-2],[1,-2],[2,-7]]],'))
edit('app.mjs',("hudText($('key-dash'),cd(p.dashCd));","hudText($('key-dash'),\x60\x24{Math.floor(p.boostCharge)}%\x60);"),
 ("hudProperty(button,'disabled',cd>0||game.state!=='playing');hudText(button.querySelector('small'),cd>0?", "hudProperty(button,'disabled',cd>0||game.state!=='playing'||id==='dash'&&p.boostCharge<34);hudText(button.querySelector('small'),id==='dash'?\x60\x24{Math.floor(p.boostCharge)}%\x60:cd>0?"))

