import {STAR_PLANES} from './scenery.mjs';

const VERTEX = `
attribute vec2 corner;
varying vec2 uv;
void main(){
 gl_Position=vec4(corner,0.,1.);
 uv=vec2(corner.x*.5+.5,.5-corner.y*.5);
}`;
const FRAGMENT = `
precision mediump float;
varying vec2 uv;
uniform sampler2D base,nebula,star0,star1,star2,star3,star4;
uniform vec4 cloud;
uniform vec2 shift0,shift1,shift2,shift3,shift4,wake;
uniform float effects,wakeAlpha;
vec3 over(vec3 under,vec4 layer,float alpha){
 return layer.rgb*alpha+under*(1.-layer.a*alpha);
}
void main(){
 vec3 color=texture2D(base,uv).rgb;
 if(effects>.5){
  vec2 q=(uv-cloud.xy)/cloud.zw;
  if(q.x>=0.&&q.y>=0.&&q.x<=1.&&q.y<=1.) color=over(color,texture2D(nebula,q),.8);
 }
 color=over(color,texture2D(star0,fract(uv+shift0)),1.);
 if(effects>.5) color=over(color,texture2D(star1,fract(uv+shift1)),1.);
 color=over(color,texture2D(star2,fract(uv+shift2)),1.);
 if(effects>.5) color=over(color,texture2D(star3,fract(uv+shift3)),1.);
 if(wakeAlpha>0.) color=over(color,texture2D(star4,fract(uv+shift4-wake)),wakeAlpha);
 color=over(color,texture2D(star4,fract(uv+shift4)),1.);
 gl_FragColor=vec4(color,1.);
}`;
const UNIFORMS=['base','nebula','star0','star1','star2','star3','star4','cloud','shift0','shift1','shift2','shift3','shift4','wake','effects','wakeAlpha'];
const wrap=x=>x-Math.floor(x);
export function skySize(w,h,dpr=1){
 const scale=Math.min(dpr,960/Math.max(w,h,1));
 return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))];
}
function compile(gl,type,source){
 const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);throw new Error('Sky shader unavailable');}
 return shader;
}
// Chromium may expose an emulated context even with failIfMajorPerformanceCaveat.
export function softwareWebGL(gl){
 try{
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const name=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'';
  return /swiftshader|llvmpipe|softpipe|lavapipe|microsoft basic render|software rasterizer|\bwarp\b/i.test(name||'');
 }catch{return false;}
}
export function createGpuSky(canvas){
 if(!canvas)return null;
 let gl;
 try{
  gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,failIfMajorPerformanceCaveat:true});
  if(!gl)return null;
  if(softwareWebGL(gl)){
   canvas.dataset.renderer='canvas2d';
   gl.getExtension('WEBGL_lose_context')?.loseContext();
   return null;
  }
  const v=compile(gl,gl.VERTEX_SHADER,VERTEX);
  const f=compile(gl,gl.FRAGMENT_SHADER,FRAGMENT);
  const program=gl.createProgram();
  gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);
  gl.deleteShader(v);gl.deleteShader(f);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const corner=gl.getAttribLocation(program,'corner');
  gl.enableVertexAttribArray(corner);gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const uniforms=Object.fromEntries(UNIFORMS.map(key=>[key,gl.getUniformLocation(program,key)]));
  const textures=UNIFORMS.slice(0,7).map((key,i)=>{
   const texture=gl.createTexture();
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
   gl.uniform1i(uniforms[key],i);return {texture,source:null};
  });
  let failed=false;
  const fail=()=>{failed=true;canvas.hidden=true;canvas.dataset.renderer='canvas2d';};
  canvas.addEventListener('webglcontextlost',fail);
  const upload=(i,source)=>{
   if(!source||textures[i].source===source)return;
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[i].texture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
   if(gl.getError()!==gl.NO_ERROR)throw new Error('Sky texture unavailable');
   textures[i].source=source;
  };
  return {
   resize(w,h,dpr){if(failed)return;const [px,py]=skySize(w,h,dpr);if(canvas.width!==px)canvas.width=px;if(canvas.height!==py)canvas.height=py;gl.viewport(0,0,px,py);},
   draw({w,h,base,nebula,stars,camera,effects,wake}){
    if(failed||gl.isContextLost()||!base||stars.length!==STAR_PLANES.length||stars.some(tile=>!tile)){fail();return false;}
    try{
     upload(0,base);upload(1,nebula);
     for(let i=0;i<STAR_PLANES.length;i++){
      upload(i+2,stars[i]);const factor=STAR_PLANES[i];
      gl.uniform2f(uniforms['shift'+i],wrap(camera.x*factor/w),wrap(camera.y*factor/h));
     }
     const n=Math.max(w,h)*1.15;
     gl.uniform4f(uniforms.cloud,.62-n*.5/w-Math.max(-.09,Math.min(.09,camera.x*.009/w)),.43-n*.5/h-Math.max(-.09,Math.min(.09,camera.y*.009/h)),n/w,n/h);
     gl.uniform1f(uniforms.effects,effects&&nebula?1:0);
     gl.uniform2f(uniforms.wake,(wake?.x||0)*.6/w,(wake?.y||0)*.6/h);
     gl.uniform1f(uniforms.wakeAlpha,(wake?.opacity||0)*.32);
     gl.drawArrays(gl.TRIANGLES,0,3);
     if(canvas.hidden){canvas.dataset.renderer='webgl';canvas.hidden=false;}
     return true;
    }catch{fail();return false;}
   }
  };
 }catch{return null;}
}
