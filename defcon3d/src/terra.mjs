import * as T from 'three';
export function makeEarth(){
 const world=new T.Group();
 const texture=new T.TextureLoader().load(import.meta.env.BASE_URL+'terra-orbital.webp');
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const sphere=new T.SphereGeometry(3.8,44,26);
 const body=new T.Mesh(sphere,new T.ShaderMaterial({
  uniforms:{map:{value:texture}},
  vertexShader:`varying vec2 coord;varying vec3 localNormal,wn,wp;
   void main(){coord=uv;localNormal=normal;wn=mat3(modelMatrix)*normal;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`uniform sampler2D map;varying vec2 coord;varying vec3 localNormal,wn,wp;
   void main(){vec3 n=normalize(wn),v=normalize(cameraPosition-wp),sun=normalize(vec3(-.73,.64,.24));
    float light=smoothstep(-.19,.79,dot(n,sun)), rim=pow(1.-max(0.,dot(n,v)),3.1);
    vec3 terrain=texture2D(map,coord).rgb;
    vec3 day=terrain*vec3(.86,.94,1.11);
    vec3 color=day*(.14+.86*light)+rim*vec3(.035,.22,.46)*(.25+.75*light);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 }));
 world.add(body);
 const air=new T.Mesh(new T.SphereGeometry(3.8,34,21),new T.ShaderMaterial({
  side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 wn,wp;void main(){wn=mat3(modelMatrix)*normal;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying vec3 wn,wp;void main(){vec3 n=normalize(wn),v=normalize(cameraPosition-wp);float r=pow(1.-abs(dot(n,v)),9.);gl_FragColor=vec4(.11,.43,.85,r*.44);}`
 }));
 air.scale.setScalar(1.038);world.add(air);world.scale.setScalar(2.27);
 return world;
}

