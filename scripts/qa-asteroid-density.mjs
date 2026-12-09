import {Game} from '../dist/engine.mjs';
import {refreshAsteroids} from '../dist/navigation.mjs';
import {updateAsteroidShowers} from '../dist/asteroid-showers.mjs';
const count=r=>r.filter(r=>r.r>=30).length;
let fieldTotal=0,fieldHard=0,showerTotal=0,showerHard=0,pressureHard=0,peakHard=0,interval=Infinity;
for(let seed=0;seed<32;seed++){
 const g=new Game({mode:'flight',worldSeed:'density-'+seed,random:()=>.51});
 let last=-Infinity;
 for(let cell=0;cell<30;cell++){
  g.player.x=cell*700+100;g.player.y=seed*700+100;refreshAsteroids(g);
  fieldTotal+=g.asteroids.filter(r=>!r.shower).length;fieldHard+=count(g.asteroids.filter(r=>!r.shower));
 }
 g.asteroids=[];g.rockShower={serial:0,next:0};
 const seen=new Set();
 for(let t=0;t<300;t+=.5){
  g.time=t;g.player.hp=t>=150?g.player.maxHp*.30:g.player.maxHp;
  g.asteroidTimer=.5;updateAsteroidShowers(g,.5);
  peakHard=Math.max(peakHard,count(g.asteroids));
  for(const r of g.asteroids)if(!seen.has(r.rockId)){
   seen.add(r.rockId);showerTotal++;
   if(r.r>=30){showerHard++;if(t>=150)pressureHard++;interval=Math.min(interval,t-last);last=t;}
  }
 }
}
console.log(JSON.stringify({fieldTotal,fieldHard,showerTotal,showerHard,pressureHard,peakHard,minInterval:Number.isFinite(interval)?interval:null}));
