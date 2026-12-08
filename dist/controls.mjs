export const JOYSTICK_SIZE = 64;
export const JOYSTICK_RADIUS = 22;
export const JOYSTICK_DEADZONE = 3;

export function joystickVector(dx, dy) {
  const length = Math.hypot(dx, dy);
  if (length <= JOYSTICK_DEADZONE) return { x: 0, y: 0, dx, dy };
  const travel = Math.min(length, JOYSTICK_RADIUS);
  const strength = (travel - JOYSTICK_DEADZONE) / (JOYSTICK_RADIUS - JOYSTICK_DEADZONE);
  return {
    x: dx / length * strength,
    y: dy / length * strength,
    dx: dx / length * travel,
    dy: dy / length * travel
  };
}

const centerBand=.115;
export function startTouchPilot(mode,x,y,width,now){
 const part=x/Math.max(1,width);
 const zone=part<.5-centerBand?-1:part>.5+centerBand?1:0;
 return {mode,x,y,started:now,zone,dx:0,dy:0,drag:false,boost:false};
}
export function moveTouchPilot(s,x,y,now){
 if(s.boost)return false;
 s.dx=x-s.x;s.dy=y-s.y;
 const distance=Math.hypot(s.dx,s.dy);
 if(distance>12)s.drag=true;
 const rise=-s.dy;
 if(now-s.started<=270&&rise>=49&&rise>=1.65*Math.abs(s.dx)){
  s.boost=true;return true;
 }
 return false;
}
const neutral=()=>({steer:0,x:0,y:0,brake:false});
export function touchPilotInput(s){
 if(!s||s.boost)return neutral();
 const brake=s.zone===0&&!s.drag;
 if(s.mode==='sides')return {...neutral(),steer:s.zone,brake};
 if(brake)return {...neutral(),brake:true};
 const v=joystickVector(s.dx,s.dy);
 return {...neutral(),x:v.x,y:v.y};
}
export function releaseTouchPilot(s,now){
 if(!s||s.boost||s.drag||now-s.started>180)return null;
 const p=touchPilotInput(s);
 return p.brake||p.steer?p:null;
}
export function mobileBriefing(mode,count){
 const training=count<3;
 const description=(mode==='joystick'?'Arraste o joystick para virar.':'Toque à esquerda ou à direita para virar.')+' Virar o bico não freia. Segure no centro para corrigir a deriva. Deslize para cima para dar impulso.';
 return {training,seconds:training?6.8:3,description,mode};
}
