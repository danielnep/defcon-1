// World coordinates, seconds; call sample at simulation ticks, not draw ticks.
export class Trail {
 constructor(life=.25){this.life=life;this.lanes=[[],[]]}
 sample(t,nozzles,active=true){this.prune(t);if(!active)return;for(let i=0;i<2;i++){const a=this.lanes[i],p=nozzles[i];if(p&&(!a.length||t-a[0].t>=1/60-1e-6)){a.unshift({x:p.x,y:p.y,t});if(a.length>32)a.pop()}}}
 prune(t){for(const a of this.lanes)while(a.length&&t-a.at(-1).t>=this.life)a.pop()}
 clear(){for(const a of this.lanes)a.length=0}
 draw(c,t,project=p=>p){this.prune(t);c.save();c.lineCap='round';for(const a of this.lanes)for(let i=1;i<a.length;i++){const p=project(a[i-1]),q=project(a[i]),f=Math.max(0,1-(t-a[i].t)/this.life);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.strokeStyle='#74c9ff';c.globalAlpha=.85*f;c.lineWidth=3.5*f+.35;c.stroke();c.strokeStyle='#e5f5ff';c.globalAlpha=.75*f;c.lineWidth=1.1*f+.25;c.stroke()}c.restore()}
}
