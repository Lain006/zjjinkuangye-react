import * as THREE from 'three'
import type { Ground } from './ground'
import { quadVertex } from '../ink'

const noise = /* glsl */`
float hash21(vec2 p){
  p=fract(p*vec2(.1031,.11369));
  p+=dot(p,p.yx+19.19);
  return fract(p.x*p.y);
}
float n21(vec2 p){
  vec2 k=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash21(k),hash21(k+vec2(1,0)),f.x),
    mix(hash21(k+vec2(0,1)),hash21(k+1.),f.x),f.y);
}
float fbm(vec2 p){return .58*n21(p)+.28*n21(p*2.07)+.14*n21(p*4.03);}
float line(float x,float w){
  float d=abs(fract(x+.5)-.5);
  return 1.-smoothstep(w,w+max(.04,fwidth(x)*.64),d);
}
`

export function reliefMaterial(ground:Ground, canopy=false, pigmentScale:readonly [number,number,number]=[1,1,1]) {
  return new THREE.ShaderMaterial({
    glslVersion:THREE.GLSL3,
    uniforms:{
      surfaceMap:{value:ground.data}, geography:{value:ground.geography}, gridSize:{value:new THREE.Vector2(ground.widthUnits,ground.depthUnits)},
      pigmentScale:{value:new THREE.Vector3(...pigmentScale)},
      wash:{value:0}, origin:{value:new THREE.Vector2()}, selection:{value:0},
      pixels:{value:ground.data.image.width}, canopy:{value:canopy?1:0}, selectedQuarry:{value:0},
    },
    vertexShader:/* glsl */`
      out vec3 surface;
      out vec3 slope;
      out float viewDepth;
      void main(){
        vec4 location=vec4(position,1.);
        slope=normal;
        #ifdef USE_INSTANCING
          location=instanceMatrix*location;
          slope=normalize(mat3(instanceMatrix)*normal);
        #endif
        surface=location.xyz;
        vec4 eye=modelViewMatrix*location;
        viewDepth=-eye.z;
        gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader:/* glsl */`
      uniform sampler2D surfaceMap,geography;
      uniform vec2 gridSize,origin;
      uniform vec3 pigmentScale;
      uniform float wash,selection,pixels,canopy,selectedQuarry;
      in vec3 surface,slope;
      in float viewDepth;
      layout(location=0) out vec4 inkData;
      layout(location=1) out vec4 colorData;
      ${noise}

      vec3 pigment(float cover,float ragged){
        if(cover==1.)return mix(vec3(.12,.27,.21),vec3(.52,.60,.29),ragged);
        if(cover==2.||cover==3.)return mix(vec3(.36,.42,.24),vec3(.69,.68,.36),ragged);
        if(cover==4.)return mix(vec3(.49,.47,.25),vec3(.76,.67,.36),ragged);
        if(cover==5.)return mix(vec3(.39,.41,.43),vec3(.72,.61,.51),ragged);
        if(cover==6.)return mix(vec3(.56,.34,.19),vec3(.88,.66,.38),ragged);
        if(cover==8.)return mix(vec3(.16,.37,.43),vec3(.38,.57,.62),ragged);
        return vec3(.55,.58,.42);
      }

      float coverClass(vec2 uv){
        return floor(texture(surfaceMap,uv).b*255.+.5);
      }

      vec3 brushed(vec2 uv,float tone){
        vec2 samplePos=uv*pixels-.5;
        vec2 corner=(floor(samplePos)+.5)/pixels;
        vec2 mixValue=smoothstep(vec2(0.),vec2(1.),fract(samplePos));
        float d=1./pixels;
        vec3 a=mix(pigment(coverClass(corner),tone),pigment(coverClass(corner+vec2(d,0.)),tone),mixValue.x);
        vec3 b=mix(pigment(coverClass(corner+vec2(0.,d)),tone),pigment(coverClass(corner+vec2(d)),tone),mixValue.x);
        return mix(a,b,mixValue.y);
      }

      void main(){
        vec2 p=surface.xz;
        vec2 uv=p/gridSize+.5;
        float cover=coverClass(uv);
        vec2 layer=texture(geography,uv).rg;
        float road=layer.r;
        vec3 normal=normalize(slope);
        float light=clamp(dot(normal,normalize(vec3(-.66,.67,.31)))*.48+.64,.20,1.);
        float field=fbm(p*2.1), dry=n21(p*19.5);
        float washNoise=fbm(p*.33+vec2(8.,2.));
        float heightT=clamp(surface.y/3.0,0.,1.);
        float opacity=smoothstep(0.,.20,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y))+(field-.5)*.045);
        float lines=line(surface.y/.175+field*.09,.028)*.25;
        float strokes=line(dot(p,vec2(9.4,15.9))+field*1.7+normal.x*(p.x*.2),.048);
        float crossInk=line(dot(p,vec2(-12.2,21.8))+n21(p*4.)*.6,.022);
        float wood=step(.72,n21(p*31.+fbm(p*2.)*5.))*smoothstep(.17,.67,field);
        float engrave=(1.-light)*.76+lines+(strokes*.27+crossInk*.13)*(1.-light)*1.5;
        engrave+=wood*(cover==1.?.28:.045)+road*.32;
        if(canopy>.5){
          opacity*=1.-smoothstep(32.,42.,viewDepth);
          engrave=.16+(1.-light)*.66+strokes*.14;
        }
        float groundDistance=distance(p,origin*vec2(1.,.94));
        float wetDistance=min(groundDistance,distance(p,origin+vec2(5.,-4.))*1.14+.55);
        float front=smoothstep(.06,.95,wash)*19.2-wetDistance+(washNoise-.5)*5.7+(field-.5)*1.6;
        float soak=smoothstep(-.8,2.05,front)*smoothstep(0.,.065,wash);
        float rim=exp(-pow(front*.91,2.))*smoothstep(0.,.09,wash)*(1.-smoothstep(.88,1.,wash));
        if(wash>.997)soak=1.;
        vec2 bleed=vec2(fbm(p*7.3)-.5,fbm(p.yx*6.7+8.)-.5)*.014;
        float tone=clamp(field*.72+washNoise*.27,0.,1.);
        vec3 base=brushed(uv+bleed,tone);
        base=mix(base,brushed(uv-bleed*.8,tone),.34);
        vec3 air=vec3(.32,.44,.55);
        base=mix(base*.73+air*.27,base*1.28,light);
        base=mix(base,vec3(.56,.60,.47),heightT*.30*washNoise);
        base=mix(base,vec3(.80,.72,.54),road*.81);
        float veins=fbm(p*3.7+normal.xz*.9);
        base*=.82+veins*.26+dry*.10;
        if(canopy>.5)base=mix(vec3(.19,.29,.23),vec3(.64,.68,.36),light*(.55+field*.56));
        base*=pigmentScale*(1.-rim*.26);
        float trace=(1.-smoothstep(.00,.023,abs(groundDistance-.56)))*selection;
        engrave=clamp(engrave+trace*.32,0.,1.);
        inkData=vec4(opacity,engrave,clamp(viewDepth/55.,0.,1.),soak);
        colorData=vec4(base,layer.g*selectedQuarry);
      }`,
  })
}

export function printMaterial(target:THREE.WebGLRenderTarget) {
  return new THREE.ShaderMaterial({
    uniforms:{ink:{value:target.textures[0]},paint:{value:target.textures[1]},
      resolution:{value:new THREE.Vector2(1,1)}, dpr:{value:1}, wash:{value:0}, field:{value:0},
      aim:{value:new THREE.Vector2(.5,.5)}},
    depthWrite:false,
    depthTest:false,
    vertexShader:quadVertex,
    fragmentShader:/* glsl */`
      varying vec2 vUv;
      uniform sampler2D ink,paint;
      uniform vec2 resolution,aim;
      uniform float dpr,wash,field;
      ${noise}
      void main(){
        vec2 px=gl_FragCoord.xy/dpr;
        vec2 size=vec2(dpr)/resolution;
        vec2 jitter=vec2(n21(px*.29)-.5,n21(px.yx*.33)-.5)*size*.85;
        vec2 p=vUv+jitter;
        vec4 data=texture2D(ink,p);
        vec4 left=texture2D(ink,p-vec2(size.x,0.));
        vec4 right=texture2D(ink,p+vec2(size.x,0.));
        vec4 above=texture2D(ink,p+vec2(0.,size.y));
        vec4 below=texture2D(ink,p-vec2(0.,size.y));
        vec4 delta=abs(left-right)+abs(above-below);
        float contours=smoothstep(.006,.038,delta.b)*.52+smoothstep(.08,.35,delta.g)*.15;
        float engraving=clamp(data.g*.75+contours,0.,.91);
        float fibre=n21(px*vec2(.67,.19))*.12+n21(px*.83)*.11+hash21(px)*.11;
        float cloud=fbm(vUv*vec2(6.,9.)+vec2(12.,6.));
        float drawn=(fbm(px*vec2(.023,.015))-.5)*.08;
        float vignette=dot(vUv-.5,vUv-.5);
        vec3 paper=vec3(.959,.930,.855)+(fibre-.17)*.36+drawn-vignette*.04;
        float sceneWash=smoothstep(.0,.86,wash);
        float skyTone=field*smoothstep(.20,.96,vUv.y)*sceneWash;
        vec3 sky=mix(vec3(.56,.69,.73),vec3(.92,.91,.84), smoothstep(.20,.71,cloud));
        vec3 horizon=mix(paper,sky,skyTone*.64);
        float haze=field*smoothstep(.15,.43,data.b)*.73;
        vec3 inked=mix(paper,vec3(.23,.21,.15),engraving*(1.-haze*.56));
        vec4 paintData=texture2D(paint,vUv);
        vec3 pigments=paintData.rgb;
        float saturation=data.a;
        vec3 colored=mix(pigments,pigments*.54,engraving*.66);
        colored=mix(colored,horizon,haze*.73);
        inked=mix(inked,colored,saturation);
        float surveyed=paintData.a*(.10+.20*line(dot(vUv,vec2(211.,271.)),.055));
        inked=mix(inked,vec3(.58,.32,.24),surveyed);
        float tissue=(n21(px*.29)-.5)*.035;
        vec3 outColor=mix(horizon,inked+tissue,data.r);
        gl_FragColor=vec4(outColor,1.);
      }
    `,
  })
}

export const wetSimulation = /* glsl */`
uniform sampler2D seeds;
uniform float age,stepTime;
${noise}
void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  vec4 initial=texture2D(seeds,uv);
  vec4 live=texture2D(wetState,uv);
  float next=live.a-stepTime*(.42+initial.a*.6);
  vec2 flow=vec2(n21(live.xz*1.47+age*.14),n21(live.zx*2.11-age*.23))-.5;
  vec3 motion=live.xyz+vec3(flow.x,.31+initial.a*.47,flow.y)*stepTime;
  gl_FragColor=next>0.?vec4(motion,next):vec4(initial.xyz,1.);
}`

export const wetVertex = /* glsl */`
uniform sampler2D particles,seeds;
uniform float wash,pixelRatio;
uniform vec2 origin;
varying float alphaValue, tone, depthInView;
void main(){
  vec4 live=texture2D(particles,uv);
  vec4 start=texture2D(seeds,uv);
  tone=start.a;
  float distanceToFront=abs(smoothstep(.06,.95,wash)*19.2-distance(start.xz,origin));
  float visible=exp(-distanceToFront*.51);
  vec4 eye=modelViewMatrix*vec4(live.xyz,1.);
  depthInView=-eye.z/55.;
  gl_Position=projectionMatrix*eye;
  alphaValue=visible*sin(live.a*3.14159)*smoothstep(.015,.11,wash)*(1.-smoothstep(.76,.97,wash));
  gl_PointSize=pixelRatio*mix(1.7,6.,live.a)*clamp(9./(-eye.z),.64,2.);
}
`
export const wetFragment = /* glsl */`
uniform sampler2D occlusion;
uniform vec2 renderSize;
varying float alphaValue,tone,depthInView;
${noise}
void main(){
  vec4 terrain=texture2D(occlusion,gl_FragCoord.xy/renderSize);
  if(terrain.r>.21&&depthInView>terrain.b+.011)discard;
  vec2 p=gl_PointCoord-.5;
  float radius=length(p)+(n21(p*7.+tone*14.)-.5)*.18;
  float mask=1.-smoothstep(.17,.47,radius);
  vec3 color=mix(vec3(.16,.33,.32),vec3(.76,.48,.20),smoothstep(.26,.76,tone));
  if(mask*alphaValue<.02)discard;
  gl_FragColor=vec4(color,mask*alphaValue*.56);
}
`
