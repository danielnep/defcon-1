import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {Game} from '../dist/engine.mjs';
import {Renderer} from '../dist/render.mjs';
const require=createRequire(import.meta.url),{createCanvas}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/@napi-rs/canvas');
const c=createCanvas(430,820),r=new Renderer(c);r.resize(430,820,1);r.draw(null,1/60);writeFileSync('/workspace/scratch/9dfe8de776b6/defcon-menu-canvas.png',c.toBuffer('image/png'));
const g=new Game({stage:3,random:()=>.66});g.player.invul=999;g.setInput(.8,-.35);
for(let i=0;i<170;i++){if(i===5){for(let k=0;k<6;k++){const a=k*Math.PI/3;g.spawnEnemy(['scout','hunter','gunner','tank'][k%4],Math.cos(a)*220,Math.sin(a)*300);}}g.update(1/60);r.draw(g,1/60);}
g.bombs.push({x:g.player.x-100,y:g.player.y+20,r:105,fuse:1.2,total:2.2});for(let k=0;k<12;k++)g.fireHostile(g.player.x-120+k*25,g.player.y-230,Math.PI/2+.2,150);r.draw(g,1/60);writeFileSync('/workspace/scratch/9dfe8de776b6/defcon-game-canvas.png',c.toBuffer('image/png'));console.log('Canvas menu and combat rendered at 430 × 820.');
