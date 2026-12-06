const STANDARD = Object.freeze({name:'Padrão', detail:'Sem modificadores.', grip:1, pace:1, inherit:.27, cooldown:1});
export const FLIGHT_MODULES = Object.freeze({
 standard: STANDARD,
 vector: Object.freeze({name:'Vetor', detail:'Mais deslizamento; tiros carregam mais movimento, com cadência menor.', grip:.70, pace:1, inherit:.43, cooldown:1.15}),
 anchor: Object.freeze({name:'Âncora', detail:'Menos deslizamento e curva mais firme, com velocidade máxima menor.', grip:1.55, pace:.89, inherit:.20, cooldown:1}),
});
export const moduleSpec = key => Object.hasOwn(FLIGHT_MODULES,key)?FLIGHT_MODULES[key]:STANDARD;
export function bendProjectile(shot,field,dt){
 if (!field) return;
 const x=field.x-shot.x,y=field.y-shot.y,d=Math.hypot(x,y);
 if(d>=field.r || d<1)return;
 const impulse=field.force*(1-d/field.r)*dt;
 shot.vx+=x/d*impulse; shot.vy+=y/d*impulse;
}
