import * as T from 'three'

export const quadVertex = /* glsl */`
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`

const grain = /* glsl */`
float hash(vec2 p){
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);
}
float gnoise(vec2 p){
  vec2 a=floor(p), f=fract(p), s=f*f*f*(f*(f*6.-15.)+10.);
  vec2 k=vec2(0.,1.);
  vec2 g0=vec2(cos(hash(a)*6.2832),sin(hash(a)*6.2832));
  vec2 g1=vec2(cos(hash(a+k.yx)*6.2832),sin(hash(a+k.yx)*6.2832));
  vec2 g2=vec2(cos(hash(a+k.xy)*6.2832),sin(hash(a+k.xy)*6.2832));
  vec2 g3=vec2(cos(hash(a+k.yy)*6.2832),sin(hash(a+k.yy)*6.2832));
  return mix(mix(dot(g0,f),dot(g1,f-k.yx),s.x),mix(dot(g2,f-k.xy),dot(g3,f-k.yy),s.x),s.y);
}
float stripe(float x,float width){
  float blur=max(fwidth(x),.04);
  return 1.-smoothstep(width,width+blur,abs(fract(x)-.5));
}
`

const dataVertex = /* glsl */`
varying vec3 world;
varying vec3 direction;
varying float depth;
void main(){
  vec4 p=vec4(position,1.);
  vec3 n=normal;
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    n=mat3(instanceMatrix)*n;
  #endif
  world=(modelMatrix*p).xyz;
  direction=normalize(mat3(modelMatrix)*n);
  vec4 view=viewMatrix*vec4(world,1.);
  depth=-view.z;
  gl_Position=projectionMatrix*view;
}
`

export function dataMaterial(maps: { height:T.Texture; ground:T.Texture; parcels:T.Texture }, extent:number, object=false) {
  return new T.ShaderMaterial({
    uniforms:{ topology:{value:maps.height}, features:{value:maps.ground}, fields:{value:maps.parcels},
      objectInk:{value:object?1:0}, extent:{value:extent} },
    vertexShader:dataVertex,
    fragmentShader:/* glsl */`
      uniform sampler2D topology, features, fields;
      uniform float objectInk, extent;
      varying vec3 world, direction;
      varying float depth;
      ${grain}
      void main(){
        vec2 uv=world.xz/extent+.5;
        vec4 top=texture2D(topology,uv);
        vec4 map=texture2D(features,uv);
        vec4 field=texture2D(fields,uv);
        float opacity=top.g;
        if(opacity<.008)discard;
        float jitter=gnoise(world.xz*15.);
        vec2 packedNormal=map.rg*2.-1.;
        vec3 n=normalize(vec3(packedNormal.x,1.,packedNormal.y));
        float slope=1.-clamp(dot(n,normalize(vec3(-.58,.75,.34))),0.,1.);
        float angle=field.b*3.14-1.57;
        float u=dot(world.xz,vec2(cos(angle),sin(angle)));
        float v=dot(world.xz,vec2(-sin(angle),cos(angle)));
        float tooth=.65+jitter*.56+gnoise(world.xz*44.)*.30;
        float rows=stripe(u*8.3+jitter*.12+sin(v*3.)*.13,.035)*tooth;
        float rows2=stripe(u*23.+v*.3+jitter*.3,.025)*.16;
        float lines=stripe(top.r*18.+jitter*.15,.033);
        float path=(1.-abs(map.b-.54)*7.)*.47;
        float fieldBorder=(1.-smoothstep(.02,.21,field.g))*.33;
        float hatching=(rows*.43+rows2)*smoothstep(.09,.56,field.g)*(1.-smoothstep(.25,.59,map.b));
        hatching+=max(lines*.22, path)+fieldBorder*.30;
        hatching+=slope*.21+(1.-map.a)*.57;
        if(objectInk>.5){
          float side=1.-abs(dot(normalize(direction),normalize(vec3(-.7,.7,.13))));
          float pencil=stripe(world.y*48.+(world.x-world.z)*20.+jitter*.18,.054);
          hatching=.18+side*.28+side*pencil*.24;
        }
        gl_FragColor=vec4(opacity,clamp(hatching,0.,1.),clamp(depth/55.,.01,.99),(objectInk*.48+slope*.18)*opacity);
      }`,
  })
}

export function highlightMaterial(parcels:T.Texture, extent:number) {
  return new T.ShaderMaterial({
    uniforms:{ fields:{value:parcels},plot:{value:0},origin:{value:new T.Vector2()},age:{value:0},extent:{value:extent} },
    vertexShader:dataVertex,
    depthTest:false,
    fragmentShader:/* glsl */`
      uniform sampler2D fields;
      uniform vec2 origin;
      uniform float plot, age, extent;
      varying vec3 world;
      ${grain}
      void main(){
        vec4 field=texture2D(fields,world.xz/extent+.5);
        float match=1.-step(.4,abs(floor(field.r*255.+.5)-plot));
        float distance=length((world.xz-origin)*vec2(.76,1.));
        float noise=gnoise(world.xz*2.2)*.88+gnoise(world.xz*7.)*.25;
        float edge=age*4.0-distance+noise;
        float body=smoothstep(-.45,.37,edge);
        float pooling=exp(-abs(edge)*6.)*.63+exp(-field.g*8.)*.35;
        float dilute=.60+gnoise(world.xz*4.7)*.47+gnoise(world.xz*20.)*.24;
        gl_FragColor=vec4(match*body*dilute,match*body*pooling,match,1.);
      }`,
  })
}

export function compositeMaterial(data: T.Texture, highlight:T.Texture) {
  return new T.ShaderMaterial({
    uniforms:{ dataInk:{value:data},wash:{value:highlight}, pixels:{value:new T.Vector2(1,1)},density:{value:1},
      layer:{value:0}, tint:{value:new T.Color('#a0432d')} },
    vertexShader:quadVertex,
    depthTest:false,
    depthWrite:false,
    fragmentShader:/* glsl */`
      uniform sampler2D dataInk,wash;
      uniform vec2 pixels;
      uniform float density,layer;
      uniform vec3 tint;
      varying vec2 vUv;
      ${grain}
      void main(){
        vec2 p=gl_FragCoord.xy/max(1.,density);
        vec2 texel=1./pixels;
        vec2 d=texel*max(1.,density*.84);
        vec2 scratch=vec2(gnoise(p*.21),gnoise(p.yx*.31))*d*.78;
        vec2 uv=vUv+scratch;
        vec4 raw=texture2D(dataInk,uv);
        vec4 xp=texture2D(dataInk,uv+vec2(d.x,0.));
        vec4 xm=texture2D(dataInk,uv-vec2(d.x,0.));
        vec4 yp=texture2D(dataInk,uv+vec2(0.,d.y));
        vec4 ym=texture2D(dataInk,uv-vec2(0.,d.y));
        if(layer>0.5){
          float value=layer<1.5?raw.r:layer<2.5?raw.g:(raw.b>0.?1.-raw.b:0.);
          gl_FragColor=vec4(vec3(value),1.);
          return;
        }
        vec4 delta=abs(xp-xm)+abs(yp-ym);
        float silhouette=smoothstep(.21,.92,delta.r)*.50;
        float outlines=smoothstep(.008,.081,delta.b)*.73;
        float edges=smoothstep(.075,.52,delta.g)*.17;
        float seam=smoothstep(.14,.50,delta.a)*.28;
        float fibre=gnoise(vec2(p.x*.74,p.y*.18))*.051+gnoise(p*.71)*.036+gnoise(p*.13)*.036;
        float pulp=gnoise(p*.023)*.057+gnoise(p*.0041)*.043;
        float mottling=fibre+pulp+(hash(floor(p*1.4))-.5)*.022;
        vec3 paper=vec3(.957,.931,.862)+mottling*.72;
        vec3 graphite=vec3(.245,.214,.164);
        float ink=(raw.g*.62+outlines+edges+seam)*raw.r+silhouette;
        ink*=clamp(.90+gnoise(p*.19)*.51+hash(floor(p))* .18,.50,1.);
        float fog=1.-smoothstep(.43,.88,raw.b)*.52;
        ink*=fog;
        vec3 paint=mix(paper,graphite,clamp(ink,0.,.91));
        vec3 wet=texture2D(wash,vUv).rgb;
        vec3 oxide=pow(max(tint,vec3(.001)),vec3(.4545));
        float deposit=wet.r*.48+wet.g*.15;
        paint=mix(paint,paint*(oxide*.54+.46),clamp(deposit,0.,.58));
        paint=mix(paint,oxide*.72,clamp(wet.b*wet.r*ink*.78,0.,.67));
        float vignette=dot(vUv-.5,vUv-.5);
        gl_FragColor=vec4(paint-vignette*.029,1.);
      }`,
  })
}

export const pigmentUpdate = /* glsl */`
uniform sampler2D originTexture, parcels;
uniform float deltaTime, elapsed, extent;
${grain}
void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  vec4 state=texture2D(pigmentState,uv);
  vec4 origin=texture2D(originTexture,uv);
  float life=state.w-deltaTime*(.48+hash(uv)*.48);
  vec2 c=state.xz;
  vec2 flow=vec2(gnoise(c*1.9+elapsed*.11),gnoise(c.yx*2.8-elapsed*.09));
  vec2 next=c+flow*deltaTime*.78;
  float parcel=floor(texture2D(parcels,next/extent+.5).r*255.+.5);
  if(life<0.||abs(parcel-origin.w)>.4){
    state.xyz=origin.xyz;
    life=1.;
  }else{
    state.xz=next;
    state.y=origin.y+(1.-life)*.16;
  }
  gl_FragColor=vec4(state.xyz,life);
}`

export const pigmentVertex = /* glsl */`
uniform sampler2D positions,origins;
uniform float dpr, plot, spread;
uniform vec2 impact;
varying float opacity,phase;
void main(){
  vec4 state=texture2D(positions,uv);
  vec4 origin=texture2D(origins,uv);
  float valid=1.-step(.35,abs(origin.w-plot));
  float arrived=smoothstep(-.38,.45,spread*3.9-distance(origin.xz,impact));
  vec4 eye=modelViewMatrix*vec4(state.xyz,1.);
  phase=state.w;
  opacity=valid*arrived*sin(state.w*3.14159);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=mix(2.1,6.2,state.w)*dpr*clamp(22./(-eye.z),.6,1.85);
}`

export const pigmentFragment = /* glsl */`
uniform vec3 tint;
varying float opacity,phase;
${grain}
void main(){
  vec2 d=gl_PointCoord-.5;
  float rough=gnoise(d*6.+phase*4.)*.1;
  float mask=1.-smoothstep(.12,.50,length(d)+rough);
  float at=mask*opacity*.41;
  if(at<.009)discard;
  gl_FragColor=vec4(pow(max(tint,vec3(.001)),vec3(.4545))*.68,at);
}`
