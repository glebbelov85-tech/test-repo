// «Паук» — a small spider in Alexandr's real children's room (photos 19.11.2026).
// Room is built in real metres. The spider walks on any surface (floor, walls, ceiling) using ray probes
// against box colliders, shoots web to zip to a point or to pull things, and a cat hunts it.
// Graphics (v0.2): static room geometry is merged per material and lit by a baked lightmap (sky through the
// windows + bounces, see tools/bake), moving things are lit by a baked ambient-cube volume, the sun is a
// real-time shadow-mapped light, reflections come from a box-projected cube map of the room.
'use strict';
const $=id=>document.getElementById(id);
const VERSION='0.3.1 от 05.12.2026'; // bump on every release so testers can tell builds apart
const VTAG=VERSION.split(' ')[0];
document.querySelectorAll('.ver').forEach(e=>e.textContent='Версия '+VERSION);
document.title='Паук · '+VTAG;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const UP=V3(0,1,0);
const rnd=(a,b)=>a+Math.random()*(b-a);
// seeded random for building the scene: the baked lightmap needs the same room on every load
let _sd=20261119;
function R(){_sd=_sd+0x6D2B79F5|0;let t=Math.imul(_sd^_sd>>>15,1|_sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
const R2=(a,b)=>a+R()*(b-a);
const URLP=new URLSearchParams(location.search);
const BAKING=URLP.has('bake');           // tools/bake opens the page with ?bake=1 to export geometry

/* ---------- Saved settings ---------- */
const KEY='pauk.v1';
const COARSE=matchMedia('(pointer:coarse)').matches;
const DEF={cat:'2',skin:'black',sens:1,camd:0.3,q:'1',snd:'1',best:null,bestH:null,secret:false,qAuto:true,qv:0};
let S=Object.assign({},DEF);
let FIRST=true;try{const sv=JSON.parse(localStorage.getItem(KEY)||'{}');FIRST=sv.q==null;Object.assign(S,sv);}catch(e){}
// first start: medium everywhere, high only on a computer with a real graphics card; then the game lowers it by itself if it is slow.
// qv<3: v0.3.1 picks again for everyone who never chose a level by hand (the house made "high" too heavy for laptops)
function strongGPU(){try{const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl');const e=gl&&gl.getExtension('WEBGL_debug_renderer_info');
  const r=e?String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)):'';const le=gl&&gl.getExtension('WEBGL_lose_context');if(le)le.loseContext();
  return /GeForce (RTX|GTX)|Radeon (RX|Pro)|Apple M\d|Arc\(TM\) [AB]\d/i.test(r)&&!/GTX (6|7|9)\d\dM?\b|GTX 10[1-5]0/i.test(r);}catch(e){return false;}}
if(FIRST||(S.qAuto&&(S.qv|0)<3)){S.q=!COARSE&&strongGPU()?'2':'1';S.qv=3;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
if(URLP.has('q')){S.q=URLP.get('q');S.qAuto=false;}

/* ---------- Renderer, scene, camera ---------- */
const Q=BAKING?1:clamp(+S.q|0,0,2);      // 0 low (weak phones), 1 medium, 2 high
const renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,stencil:false,powerPreference:'high-performance'});
const GL2=renderer.capabilities.isWebGL2;
// can we render into a half-float target? (needed for the HDR pipeline: bloom, tone mapping after the fact)
const HDR_OK=(function(){try{const gl=renderer.getContext();if(!GL2)return false;
  if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return false;
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,4,4,0,gl.RGBA,gl.HALF_FLOAT,null);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);gl.deleteFramebuffer(f);gl.deleteTexture(t);renderer.state.reset();return ok;}catch(e){return false;}})();
const PR=Math.min(devicePixelRatio||1,[1,COARSE?1.5:1.25,1.75][Q]);let PRK=1;   // PRK: render-resolution scale, lowered on the fly when frames get slow
renderer.setPixelRatio(PR);
if(HDR_OK){renderer.outputEncoding=THREE.LinearEncoding;renderer.toneMapping=THREE.NoToneMapping;}   // tone mapping happens in the final pass
else{renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;}
const SHADOWS=Q>0;                        // real-time sun shadow map; on low the sun is baked into the lightmap
renderer.shadowMap.enabled=SHADOWS;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.physicallyCorrectLights=false;
$('game').appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x0b0d10);
const camera=new THREE.PerspectiveCamera(72,1,0.004,30);
const ANISO=Math.min(Q>1?8:4,renderer.capabilities.getMaxAnisotropy());

/* ---------- Shader patches: baked light for everything ----------
   lightmapped (static) materials read the lightmap; everything else reads the ambient-cube volume by world position.
   The sun (directional light 0) also gets a sharp «hero» shadow map that follows the spider.
   Reflections: the room cube map is box-projected so the windows reflect in the floor where they should. */
const PKU={
  pkVol:{value:null},pkVolMin:{value:V3(0,0,0)},pkVolInv:{value:V3(1,1,1)},pkVolN:{value:V3(1,1,1)},pkVolK:{value:1},
  pkHeroMap:{value:null},pkHeroMat:{value:new THREE.Matrix4()},pkHeroOn:{value:0},
  pkEnvMin:{value:V3(0,0,0)},pkEnvMax:{value:V3(1,1,1)},pkEnvPos:{value:V3(.5,.5,.5)},pkSpecRef:{value:0.35},
};
(function patchChunks(){
  const C=THREE.ShaderChunk;
  const PARS=`
#ifndef PK_HERO_SIZE
#define PK_HERO_SIZE 512
#endif
vec3 pkWorldPos; vec3 pkWorldN; float pkDv=0.5;
uniform sampler2D pkDetail; uniform vec3 pkDetailP; uniform vec3 pkDetailM;
uniform sampler2D pkVol; uniform vec3 pkVolMin; uniform vec3 pkVolInv; uniform vec3 pkVolN; uniform float pkVolK;
uniform sampler2D pkHeroMap; uniform mat4 pkHeroMat; uniform float pkHeroOn;
uniform vec3 pkEnvMin; uniform vec3 pkEnvMax; uniform vec3 pkEnvPos; uniform float pkSpecRef;
vec3 pkS2L(vec3 c){return c*(c*(c*0.305306011+0.682171111)+0.012522878);}
vec3 pkVolTap(vec3 g,float slot){
  float y0=floor(g.y),fy=g.y-y0;float y1=min(y0+1.0,pkVolN.y-1.0);
  float u=(g.x+0.5+slot*pkVolN.x)/(pkVolN.x*7.0);
  vec3 a=texture2D(pkVol,vec2(u,1.0-(g.z+0.5+y0*pkVolN.z)/(pkVolN.z*pkVolN.y))).rgb;
  vec3 b=texture2D(pkVol,vec2(u,1.0-(g.z+0.5+y1*pkVolN.z)/(pkVolN.z*pkVolN.y))).rgb;
  return pkS2L(mix(a,b,fy));}
vec3 pkVolGrid(vec3 p){return clamp((p-pkVolMin)*pkVolInv,vec3(0.0),pkVolN-1.0);}
vec3 pkVolume(vec3 p,vec3 n){
  vec3 g=pkVolGrid(p+n*0.04);vec3 n2=n*n;
  return (n2.x*pkVolTap(g,n.x>0.0?0.0:1.0)+n2.y*pkVolTap(g,n.y>0.0?2.0:3.0)+n2.z*pkVolTap(g,n.z>0.0?4.0:5.0))*pkVolK;}
float pkVolSun(vec3 p,vec3 n){return pkVolTap(pkVolGrid(p+n*0.04),6.0).r;}
float pkHeroTap(vec2 uv,float z){return step(z,unpackRGBAToDepth(texture2D(pkHeroMap,uv)));}
float pkHero(vec3 p,vec3 n){
  if(pkHeroOn<0.5)return 1.0;
  vec4 c=pkHeroMat*vec4(p+n*0.0012,1.0);
  if(c.x<0.01||c.x>0.99||c.y<0.01||c.y>0.99||c.z<0.0||c.z>1.0)return 1.0;
  float z=c.z-0.0006;vec2 t=vec2(1.0/float(PK_HERO_SIZE));
  float s=pkHeroTap(c.xy,z)*2.0+pkHeroTap(c.xy+t*vec2(1.0,0.4),z)+pkHeroTap(c.xy+t*vec2(-0.4,1.0),z)+pkHeroTap(c.xy+t*vec2(-1.0,-0.4),z)+pkHeroTap(c.xy+t*vec2(0.4,-1.0),z);
  vec2 e=min(c.xy,1.0-c.xy);float fade=smoothstep(0.01,0.08,min(e.x,e.y));
  return mix(1.0,s/6.0,fade);}
`;
  for(const k of ['standard','physical']){const L=THREE.ShaderLib[k];if(L.fragmentShader.indexOf('pkWorldPos')<0)L.fragmentShader=L.fragmentShader.replace('#include <lightmap_pars_fragment>','#include <lightmap_pars_fragment>\n'+PARS);}
  // detail texture: a small tiling pattern (wood fibre / weave / plaster) that keeps surfaces crisp at spider distance
  C.map_fragment+=`
#if defined( PK_DETAIL ) && defined( USE_UV )
	pkDv = dot( texture2D( pkDetail, vUv * pkDetailP.x ).rgb, pkDetailM );
	diffuseColor.rgb *= 1.0 + ( pkDv - 0.5 ) * 2.0 * pkDetailP.y;
#endif`;
  C.roughnessmap_fragment+=`
#if defined( PK_DETAIL ) && defined( USE_UV )
	roughnessFactor = clamp( roughnessFactor * ( 1.0 + ( 0.5 - pkDv ) * pkDetailP.z ), 0.04, 1.0 );
#endif`;
  C.lights_fragment_begin=C.lights_fragment_begin
    .replace('IncidentLight directLight;',`IncidentLight directLight;
pkWorldPos=cameraPosition+(vec4(-vViewPosition,0.0)*viewMatrix).xyz;
pkWorldN=normalize((vec4(normal,0.0)*viewMatrix).xyz);`)
    // sun: hero shadow on top of the normal shadow map; on low quality the sun is baked for static things
    .replace(/(directionalLightShadow = directionalLightShadows\[ i \];[\s\S]*?#endif\s*)RE_Direct\( directLight, geometry, material, reflectedLight \);/,
`$1
		#if defined( PK_BAKED_SUN )
			#ifndef USE_LIGHTMAP
				directLight.color *= pkVolSun(pkWorldPos,pkWorldN);
				RE_Direct( directLight, geometry, material, reflectedLight );
			#endif
		#else
			#if defined( PK_HERO ) && ( UNROLLED_LOOP_INDEX == 0 )
				directLight.color *= pkHero(pkWorldPos,pkWorldN);
			#endif
			RE_Direct( directLight, geometry, material, reflectedLight );
		#endif`);
  if(C.lights_fragment_begin.indexOf('pkVolSun')<0)console.warn('shader patch: sun');
  C.lights_fragment_maps=`
#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel= texture2D( lightMap, vUv2 );
		irradiance += lightMapTexelToLinear( lightMapTexel ).rgb * lightMapIntensity * PI;
	#else
		irradiance += pkVolume(pkWorldPos,pkWorldN) * PI;
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	// reflections fade where the baked light is dark (under the bed, inside the backpack)
	float pkOcc = clamp( dot( irradiance, vec3( 0.3333 ) ) / ( PI * pkSpecRef ), 0.0, 1.0 );
	radiance += getLightProbeIndirectRadiance( geometry.viewDir, geometry.normal, material.specularRoughness, maxMipLevel ) * pkOcc;
	#ifdef CLEARCOAT
		clearcoatRadiance += getLightProbeIndirectRadiance( geometry.viewDir, geometry.clearcoatNormal, material.clearcoatRoughness, maxMipLevel ) * pkOcc;
	#endif
#endif`;
  C.envmap_physical_pars_fragment=C.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',
`reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
		{ vec3 rb=max((pkEnvMax-pkWorldPos)/reflectVec,(pkEnvMin-pkWorldPos)/reflectVec);
		  float fa=min(min(rb.x,rb.y),rb.z);
		  reflectVec=normalize(pkWorldPos+reflectVec*fa-pkEnvPos); }`);
})();
const HERO_SIZE=Q>1?1024:512;
function patchMat(m){
  m.defines=Object.assign(m.defines||{},{PK_HERO_SIZE:HERO_SIZE});
  if(Q===0)m.defines.PK_BAKED_SUN=1;else if(HDR_OK||true)m.defines.PK_HERO=1;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,PKU);
    const fz=m.userData.fuzz;if(fz){sh.uniforms.pkFuzz={value:fz};   // short hairs: a soft rim that catches whatever light falls on the surface
      sh.fragmentShader=sh.fragmentShader.replace('void main() {','uniform vec4 pkFuzz;\nvoid main() {').replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
        'float pkF=pow(1.0-saturate(dot(normalize(vViewPosition),normal)),pkFuzz.w);outgoingLight+=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(0.03))*pkFuzz.rgb*pkF;\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );');}
    const d=m.userData.detail;if(d){sh.uniforms.pkDetail=PKD;sh.uniforms.pkDetailP={value:V3(d[1],d[2],d[3]||0)};sh.uniforms.pkDetailM={value:V3(d[0]===0?1:0,d[0]===1?1:0,d[0]===2?1:0)};}};
  return m;}
const lin=(hex)=>new THREE.Color(hex).convertSRGBToLinear();   // colours are written as sRGB hex, the renderer works in linear
const PKD={value:null};   // the shared detail texture
// std({... tile: metres per texture repeat (or [u,v]), detail:[channel 0 wood|1 weave|2 plaster, repeats per uv unit, colour strength, roughness strength]})
const std=(o)=>{o=o||{};const tile=o.tile,detail=o.detail,fuzz=o.fuzz;delete o.tile;delete o.detail;delete o.fuzz;if(typeof o.color==='number')o.color=lin(o.color);if(typeof o.emissive==='number')o.emissive=lin(o.emissive);const m=patchMat(new THREE.MeshStandardMaterial(Object.assign({roughness:.8,metalness:0},o)));if(fuzz){m.userData.fuzz=new THREE.Vector4(fuzz[0],fuzz[1],fuzz[2],fuzz[3]||2.5);m.defines.PK_FUZZ=1;}if(tile)m.userData.tile=tile;if(detail&&Q>0){m.userData.detail=detail;m.defines.PK_DETAIL=1;}return m;};
const phys=(o)=>patchMat(new THREE.MeshPhysicalMaterial(o));
// DY(mat): the same material for things that are not in the lightmap (moving or tiny)
function DY(m){if(!m.isMeshStandardMaterial)return m;if(!m.userData.dyn){const c=m.clone();c.userData=Object.assign({},m.userData,{dyn:c,isDyn:true});patchMat(c);if(c.userData.detail)c.defines.PK_DETAIL=1;if(c.userData.fuzz)c.defines.PK_FUZZ=1;c.lightMap=null;m.userData.dyn=c;}return m.userData.dyn;}

/* ---------- Textures ---------- */
const loader=new THREE.TextureLoader();
let loading=0;const onReady=[];
function doneLoad(){if(--loading<=0){loading=0;onReady.splice(0).forEach(f=>f());}}
function photo(name,rep,o){o=o||{};loading++;const t=loader.load('tex/'+name+(name.indexOf('.')<0?'.jpg':'')+'?v='+VTAG,doneLoad,undefined,doneLoad);
  t.encoding=o.lin?THREE.LinearEncoding:THREE.sRGBEncoding;t.anisotropy=ANISO;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep.length)t.repeat.set(rep[0],rep[1]);}return t;}
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=ANISO;
  if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep.length)t.repeat.set(rep[0],rep[1]);}return t;}
function noiseFill(g,w,h,base,n,a){g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<n;i++){const v=R()<.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${R()*a})`;g.fillRect(R()*w,R()*h,1+R()*2,1+R()*2);}}

/* ---------- Colliders: oriented boxes in real metres ----------
   Every surface the spider can walk on is a box. Rays against them drive walking, zipping, aiming and the camera. */
const SOL=[];
function solidC(cx,cy,cz,hx,hy,hz,q,tag){const b={c:[cx,cy,cz],h:[hx,hy,hz],q:q||null,qi:q?q.clone().invert():null,tag:tag||''};SOL.push(b);return b;}
function solid(x0,x1,y0,y1,z0,z1,tag){return solidC((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,Math.abs(x1-x0)/2,Math.abs(y1-y0)/2,Math.abs(z1-z0)/2,null,tag);}
const _ro=new THREE.Vector3(),_rd=new THREE.Vector3(),_rn=new THREE.Vector3();
const HIT={t:0,p:new THREE.Vector3(),n:new THREE.Vector3(),b:null};
function rayLocal(o,d,c,h,maxT){ // slab test in the box frame; returns t of entry and the entry face (axis, sign) or -1
  let tmin=-1e9,tmax=1e9,ax=-1,sg=0;
  for(let a=0;a<3;a++){const oa=o[a]-c[a],da=d[a];
    if(Math.abs(da)<1e-9){if(oa<-h[a]||oa>h[a])return -1;continue;}
    let t1=(-h[a]-oa)/da,t2=(h[a]-oa)/da;if(t1>t2){const s=t1;t1=t2;t2=s;}
    if(t1>tmin){tmin=t1;ax=a;sg=da>0?-1:1;}
    if(t2<tmax)tmax=t2;if(tmin>tmax)return -1;}
  if(tmin<1e-6||tmin>maxT||ax<0)return -1;
  rayLocal.ax=ax;rayLocal.sg=sg;return tmin;}
const _o=[0,0,0],_d=[0,0,0],_c0=[0,0,0];
function castRay(o,d,maxT,skip){ // o,d Vector3 (d normalized). Fills HIT; returns true on hit
  let best=maxT,found=null,bax=0,bsg=0;
  for(let i=0;i<SOL.length;i++){const b=SOL[i];if(b.off||(skip&&skip(b)))continue;
    let t;
    if(b.q){_ro.set(o.x-b.c[0],o.y-b.c[1],o.z-b.c[2]).applyQuaternion(b.qi);_rd.copy(d).applyQuaternion(b.qi);
      _o[0]=_ro.x;_o[1]=_ro.y;_o[2]=_ro.z;_d[0]=_rd.x;_d[1]=_rd.y;_d[2]=_rd.z;t=rayLocal(_o,_d,_c0,b.h,best);}
    else{_o[0]=o.x;_o[1]=o.y;_o[2]=o.z;_d[0]=d.x;_d[1]=d.y;_d[2]=d.z;t=rayLocal(_o,_d,b.c,b.h,best);}
    if(t>=0&&t<best){best=t;found=b;bax=rayLocal.ax;bsg=rayLocal.sg;}}
  if(!found)return false;
  HIT.t=best;HIT.b=found;HIT.p.copy(d).multiplyScalar(best).add(o);
  HIT.n.set(0,0,0);HIT.n.setComponent(bax,bsg);if(found.q)HIT.n.applyQuaternion(found.q);
  return true;}
// sphere vs boxes: pushes p out, returns the sum of contact normals (length 0 when free)
const _sn=new THREE.Vector3(),_sl=new THREE.Vector3(),_cp=new THREE.Vector3();
function sphereResolve(p,r){_sn.set(0,0,0);
  for(const b of SOL){if(b.off)continue;
    if(b.q)_sl.set(p.x-b.c[0],p.y-b.c[1],p.z-b.c[2]).applyQuaternion(b.qi);else _sl.set(p.x-b.c[0],p.y-b.c[1],p.z-b.c[2]);
    _cp.set(clamp(_sl.x,-b.h[0],b.h[0]),clamp(_sl.y,-b.h[1],b.h[1]),clamp(_sl.z,-b.h[2],b.h[2]));
    const dx=_sl.x-_cp.x,dy=_sl.y-_cp.y,dz=_sl.z-_cp.z,d2=dx*dx+dy*dy+dz*dz;
    if(d2>=r*r)continue;
    let n;
    if(d2>1e-12){const d=Math.sqrt(d2);n=V3(dx/d,dy/d,dz/d);const push=r-d;if(b.q)n.applyQuaternion(b.q);p.addScaledVector(n,push);}
    else{ // centre inside: push out along the smallest overlap axis
      const ox=b.h[0]-Math.abs(_sl.x),oy=b.h[1]-Math.abs(_sl.y),oz=b.h[2]-Math.abs(_sl.z);
      if(oy<=ox&&oy<=oz)n=V3(0,Math.sign(_sl.y)||1,0);else if(ox<=oz)n=V3(Math.sign(_sl.x)||1,0,0);else n=V3(0,0,Math.sign(_sl.z)||1);
      const push=Math.min(ox,oy,oz)+r;if(b.q)n.applyQuaternion(b.q);p.addScaledVector(n,push);}
    _sn.add(n);}
  return _sn;}

/* ---------- Geometry helpers ---------- */
// box with rounded edges (one smooth-shaded bevel ring): edges catch the light instead of being razor sharp
function rboxGeo(w,h,d,r){
  r=Math.min(r,w/2-1e-4,h/2-1e-4,d/2-1e-4);
  if(!(r>2e-4))return new THREE.BoxGeometry(w,h,d).toNonIndexed();
  const H=[w/2,h/2,d/2],pos=[],nor=[],uv=[];
  const P=[0,0,0],I=[0,0,0];
  const vert=(ax,sg,a,b,ua,ub)=>{const u=(ax+1)%3,v=(ax+2)%3;P[ax]=sg*H[ax];P[u]=a;P[v]=b;
    let l=0;for(let i=0;i<3;i++){I[i]=clamp(P[i],-(H[i]-r),H[i]-r);const dd=P[i]-I[i];l+=dd*dd;}l=Math.sqrt(l)||1;
    for(let i=0;i<3;i++){const n=(P[i]-I[i])/l;pos.push(I[i]+n*r);nor.push(n);}uv.push(ua,ub);};
  for(let ax=0;ax<3;ax++){const u=(ax+1)%3,v=(ax+2)%3;
    const cu=[-H[u],-H[u]+r,H[u]-r,H[u]],cv=[-H[v],-H[v]+r,H[v]-r,H[v]];
    for(const sg of [-1,1])for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const q=[[cu[i],cv[j]],[cu[i+1],cv[j]],[cu[i+1],cv[j+1]],[cu[i],cv[j+1]]];
      const order=sg>0?[0,1,2,0,2,3]:[0,2,1,0,3,2];
      for(const k of order)vert(ax,sg,q[k][0],q[k][1],(q[k][0]+H[u])/(2*H[u]),(q[k][1]+H[v])/(2*H[v]));}}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  return g;}

/* ---------- Static geometry: collected, unwrapped for the lightmap, merged per material ---------- */
const world=new THREE.Group();scene.add(world);
const STAT=[];
const _m4s=new THREE.Matrix4(),_qs=new THREE.Quaternion(),_es=new THREE.Euler(),_one=V3(1,1,1);
// o: {ry,rx,rz | q, noCast, noLM, lm (force), lmK (texel density factor), tile, uvRot, noBake}
function addS(geo,mat,x,y,z,o){o=o||{};
  if(o.q)_qs.copy(o.q);else _qs.setFromEuler(_es.set(o.rx||0,o.ry||0,o.rz||0,'YXZ'));
  const m=new THREE.Matrix4().compose(V3(x,y,z),_qs,o.s?V3(o.s[0],o.s[1],o.s[2]):_one);
  const g=geo.index?geo.toNonIndexed():geo;
  if(!g.attributes.normal)g.computeVertexNormals();
  g.computeBoundingBox();const bb=g.boundingBox,dg=Math.hypot(bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z);
  const lm=o.lm!=null?o.lm:(!o.noLM&&dg>=0.12&&mat.isMeshStandardMaterial&&!mat.transparent);
  const e={g,m,mat,lm,cast:!o.noCast,recv:o.recv!==false,lmK:o.lmK||1,tile:o.tile!=null?o.tile:(mat.userData.tile||0),uvRot:!!o.uvRot,uvOff:o.uvOff||null,noBake:!!o.noBake,zone:o.zone||''};
  STAT.push(e);return e;}
function boxV(x0,x1,y0,y1,z0,z1,mat,o){o=o||{};const r=o.r!=null?o.r:0.003;
  return addS(rboxGeo(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0),r),mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,o);}
function box(x0,x1,y0,y1,z0,z1,mat,o){o=o||{};if(mat&&!o.noVis)boxV(x0,x1,y0,y1,z0,z1,mat,o);
  if(o.sol!==false)solid(x0,x1,y0,y1,z0,z1,o.tag);}
function deco(x0,x1,y0,y1,z0,z1,mat,o){return boxV(x0,x1,y0,y1,z0,z1,mat,o);}
function plane(w,h,mat,x,y,z,ry,rx,o){return addS(new THREE.PlaneGeometry(w,h),mat,x,y,z,Object.assign({ry,rx,noCast:true},o||{}));}

// Lightmap atlas. Every lightmapped piece is unwrapped by projecting its triangles on the 6 local axis planes
// («box unwrap»); each projection is a rectangular chart, charts are shelf-packed. The same code runs when baking
// (tools/bake reads LM.charts) and in the game (only uv2 is kept), so the layout always matches the baked image.
const LM={size:(window.BAKE&&!BAKING?BAKE.lm.size:+(URLP.get('lm')||2048)),dens:(window.BAKE&&!BAKING?BAKE.lm.dens:+(URLP.get('dens')||90)),charts:[],hash:0,tex:null};
function finalizeStatic(){
  const v=new THREE.Vector3(),n=new THREE.Vector3(),nm=new THREE.Matrix3();
  const charts=[];
  for(const e of STAT){
    const P=e.g.attributes.position.array,N=e.g.attributes.normal.array,cnt=P.length/3;
    e.uv2=null;
    if(e.lm){ // charts in local space
      const gr=[[],[],[],[],[],[]];
      for(let t=0;t<cnt;t+=3){const a=t*3;
        const ux=P[a+3]-P[a],uy=P[a+4]-P[a+1],uz=P[a+5]-P[a+2],vx=P[a+6]-P[a],vy=P[a+7]-P[a+1],vz=P[a+8]-P[a+2];
        const fx=uy*vz-uz*vy,fy=uz*vx-ux*vz,fz=ux*vy-uy*vx,ax=Math.abs(fx),ay=Math.abs(fy),az=Math.abs(fz);
        if(ax+ay+az<1e-14)continue;
        // rounded pieces: use the averaged vertex normal so a bevel goes to the face it belongs to
        const sx=N[a]+N[a+3]+N[a+6],sy=N[a+1]+N[a+4]+N[a+7],sz=N[a+2]+N[a+5]+N[a+8],bx=Math.abs(sx),by=Math.abs(sy),bz=Math.abs(sz);
        let k;if(bx>=by-1e-6&&bx>=bz-1e-6)k=sx>0?0:1;else if(by>=bz-1e-6)k=sy>0?2:3;else k=sz>0?4:5;
        gr[k].push(t);}
      e.uv2=new Float32Array(cnt*2);
      const sc=e.m.getMaxScaleOnAxis();
      for(let k=0;k<6;k++){if(!gr[k].length)continue;const ax=k>>1,iu=(ax+1)%3,iv=(ax+2)%3;
        let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
        for(const t of gr[k])for(let j=0;j<3;j++){const u=P[(t+j)*3+iu],w=P[(t+j)*3+iv];if(u<u0)u0=u;if(u>u1)u1=u;if(w<v0)v0=w;if(w>v1)v1=w;}
        charts.push({e,k,tris:gr[k],iu,iv,u0,v0,w:(u1-u0)*sc,h:(v1-v0)*sc,lw:(u1-u0)||1e-6,lh:(v1-v0)||1e-6});}
    }
  }
  // chart size in texels; faces that look outside the room get the minimum
  for(const c of charts){const e=c.e;
    let k=LM.dens*e.lmK;
    // chart centre in world space
    let cx=0,cy=0,cz=0,nn=0;const P=e.g.attributes.position.array;
    for(const t of c.tris)for(let j=0;j<3;j++){cx+=P[(t+j)*3];cy+=P[(t+j)*3+1];cz+=P[(t+j)*3+2];nn++;}
    v.set(cx/nn,cy/nn,cz/nn).applyMatrix4(e.m);c.cw=v.clone();
    c.out=(typeof lmOutside==='function')&&lmOutside(v);
    c.iw=c.out?2:clamp(Math.ceil(c.w*k)+1,2,LM.size-4);c.ih=c.out?2:clamp(Math.ceil(c.h*k)+1,2,LM.size-4);}
  const order=charts.map((c,i)=>i).sort((a,b)=>charts[b].ih-charts[a].ih||charts[b].iw-charts[a].iw||a-b);
  let x=1,y=1,rowH=0,hash=0;
  for(const i of order){const c=charts[i];
    if(x+c.iw+1>LM.size){x=1;y+=rowH+1;rowH=0;}
    c.x0=x;c.y0=y;x+=c.iw+1;if(c.ih>rowH)rowH=c.ih;
    hash=(hash*31+c.x0*7+c.y0*13+c.iw*17+c.ih)|0;}
  LM.used=y+rowH+1;LM.hash=hash;LM.n=charts.length;
  if(LM.used>LM.size)console.warn('LIGHTMAP ATLAS OVERFLOW',LM.used,'>',LM.size);
  if(window.BAKE&&!BAKING&&BAKE.lm.hash!==hash)console.warn('lightmap layout differs from the baked one: rebake',hash,BAKE.lm.hash);
  for(const c of charts){const e=c.e,P=e.g.attributes.position.array;
    for(const t of c.tris)for(let j=0;j<3;j++){const i=t+j;
      const u=(P[i*3+c.iu]-c.u0)/c.lw,w=(P[i*3+c.iv]-c.v0)/c.lh;
      e.uv2[i*2]=(c.x0+0.5+u*(c.iw-1))/LM.size;e.uv2[i*2+1]=(c.y0+0.5+w*(c.ih-1))/LM.size;}}
  // world transform + world-scale UVs, then merge by material
  const groups=new Map();
  for(const e of STAT){
    const P=e.g.attributes.position.array,N=e.g.attributes.normal.array,cnt=P.length/3;
    const wp=new Float32Array(cnt*3),wn=new Float32Array(cnt*3);let uv=e.g.attributes.uv?e.g.attributes.uv.array:new Float32Array(cnt*2);
    nm.getNormalMatrix(e.m);
    if(e.tile){const nu=new Float32Array(cnt*2),itu=1/(e.tile.length?e.tile[0]:e.tile),itv=1/(e.tile.length?e.tile[1]:e.tile),ox=e.uvOff?e.uvOff[0]:0,oy=e.uvOff?e.uvOff[1]:0;
      for(let t=0;t<cnt;t+=3){const a=t*3;
        const sx=N[a]+N[a+3]+N[a+6],sy=N[a+1]+N[a+4]+N[a+7],sz=N[a+2]+N[a+5]+N[a+8],bx=Math.abs(sx),by=Math.abs(sy),bz=Math.abs(sz);
        let iu,iv;if(bx>=by-1e-6&&bx>=bz-1e-6){iu=2;iv=1;}else if(by>=bz-1e-6){iu=0;iv=2;}else{iu=0;iv=1;}
        for(let j=0;j<3;j++){const i=t+j;let a2=P[i*3+iu],b2=P[i*3+iv];if(e.uvRot){const s=a2;a2=b2;b2=s;}nu[i*2]=a2*itu+ox;nu[i*2+1]=b2*itv+oy;}}
      uv=nu;}
    for(let i=0;i<cnt;i++){v.set(P[i*3],P[i*3+1],P[i*3+2]).applyMatrix4(e.m);wp[i*3]=v.x;wp[i*3+1]=v.y;wp[i*3+2]=v.z;
      n.set(N[i*3],N[i*3+1],N[i*3+2]).applyMatrix3(nm).normalize();wn[i*3]=n.x;wn[i*3+1]=n.y;wn[i*3+2]=n.z;}
    e.wp=wp;e.wn=wn;e.uv=uv;
    const mat=e.lm?e.mat:DY(e.mat);
    const key=mat.uuid+(e.cast?'c':'n')+(e.recv?'r':'x')+e.zone;   // one mesh per material and room: rooms out of view are culled
    let gp=groups.get(key);if(!gp){gp={mat,cast:e.cast&&(!e.zone||e.zone==='det'),recv:e.recv,lm:e.lm,list:[],n:0};groups.set(key,gp);}
    gp.list.push(e);gp.n+=cnt;}
  let tris=0;
  for(const gp of groups.values()){
    const p=new Float32Array(gp.n*3),nn=new Float32Array(gp.n*3),u=new Float32Array(gp.n*2),u2=gp.lm?new Float32Array(gp.n*2):null;let o=0;
    for(const e of gp.list){p.set(e.wp,o*3);nn.set(e.wn,o*3);u.set(e.uv,o*2);if(u2)u2.set(e.uv2,o*2);o+=e.wp.length/3;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nn,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));
    if(u2)g.setAttribute('uv2',new THREE.BufferAttribute(u2,2));
    const mesh=new THREE.Mesh(g,gp.mat);mesh.castShadow=gp.cast&&SHADOWS;mesh.receiveShadow=gp.recv&&SHADOWS;mesh.matrixAutoUpdate=false;g.computeBoundingSphere();world.add(mesh);gp.mesh=mesh;tris+=gp.n/3;
    if(gp.lm)gp.mat.userData.wantLM=true;}
  LM.groups=groups.size;LM.tris=tris;
  if(BAKING)LM.charts=charts;else for(const e of STAT){e.g=null;e.wp=e.wn=e.uv=e.uv2=null;}
}
function setLightmap(tex){LM.tex=tex;world.traverse(o=>{if(o.isMesh&&o.material.userData.wantLM&&o.geometry.attributes.uv2){o.material.lightMap=tex;o.material.needsUpdate=true;}});}

/* ---------- Dynamic mesh helper (moving things: spider, cat, items) ---------- */
// bakeGroup(root, skip): fuse all plain meshes under root (except inside the «skip» sub-objects, which stay animated) into one mesh per material
function bakeGroup(root,skip){const by=new Map(),rm=[];root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert();
  (function walk(o){for(const c of o.children){if(skip&&skip.indexOf(c)>=0)continue;if(c.isMesh&&!c.isInstancedMesh){const m=new THREE.Matrix4().multiplyMatrices(inv,c.matrixWorld);
      if(!by.has(c.material))by.set(c.material,[]);by.get(c.material).push([c.geometry,m]);rm.push(c);}if(!c.isSprite)walk(c);}})(root);
  if(rm.length<2)return;
  rm.forEach(c=>{if(c.parent)c.parent.remove(c);});
  for(const [mat,list] of by){let n=0;const gs=list.map(([g,m])=>{const t=(g.index?g.toNonIndexed():g.clone());t.applyMatrix4(m);n+=t.attributes.position.count;return t;});
    const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
    for(const t of gs){P.set(t.attributes.position.array,o*3);if(t.attributes.normal)N.set(t.attributes.normal.array,o*3);if(t.attributes.uv)U.set(t.attributes.uv.array,o*2);o+=t.attributes.position.count;t.dispose();}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));
    const me=new THREE.Mesh(g,mat);me.castShadow=me.receiveShadow=SHADOWS;root.add(me);}}
function mesh(geo,mat,par,x,y,z){const m=new THREE.Mesh(geo,DY(mat));if(x!=null)m.position.set(x,y,z);m.castShadow=SHADOWS;m.receiveShadow=SHADOWS;if(par)par.add(m);return m;}

/* ---------- Textures and materials ----------
   Almost every image is made offline by tools/textures.py (procedural surfaces coloured after the photos of the room,
   plus pieces cut from the photos). Only tiny helper sprites are still drawn here. */
const _tx={};
function TX(name,lin){const k=name+(lin?'L':'');if(!_tx[k])_tx[k]=photo(name,true,{lin:!!lin});return _tx[k];}
const NM=name=>TX(name,true);
if(Q>0){PKD.value=photo('detail.png',true,{lin:true});}
const texGlow=canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,240,200,.5)');r.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=r;g.fillRect(0,0,128,128);});
const texBlob=canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(0,0,0,.75)');r.addColorStop(.6,'rgba(0,0,0,.3)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);});
const texSecret=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#1a0f2e';g.fillRect(0,0,w,h);g.font='bold 54px "Russo One",Arial';g.textAlign='center';g.textBaseline='middle';
  g.shadowColor='#ffcc33';g.shadowBlur=18;g.fillStyle='#ffe27a';g.fillText('СЕКРЕТНАЯ ЗОНА',w/2,h/2+2);});
const texIcon=canvasTex(64,80,(g,w,h)=>{g.fillStyle='#b8902e';g.fillRect(0,0,w,h);g.fillStyle='#6b3b1c';g.fillRect(8,8,w-16,h-16);g.fillStyle='#d9b45a';g.beginPath();g.arc(32,30,12,0,7);g.fill();});
// grey tabby fur: stripes run around the body so a sphere's UV gives rings
const texTabby=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#8b8580';g.fillRect(0,0,w,h);
  for(let i=0;i<2600;i++){g.fillStyle=`rgba(${R()<.5?40:200},${R()<.5?36:190},30,${R2(.05,.15)})`;g.fillRect(R()*w,R()*h,1,R2(3,8));}
  g.fillStyle='rgba(40,34,30,.75)';for(let x=10;x<w;x+=R2(26,40)){g.beginPath();g.moveTo(x,0);for(let y=0;y<=h;y+=16)g.lineTo(x+Math.sin(y*.05+x)*8+R2(-3,3),y);for(let y=h;y>=0;y-=16)g.lineTo(x+10+Math.sin(y*.05+x)*8,y);g.fill();}
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.75,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(235,230,220,.85)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
const ns=(v)=>new THREE.Vector2(v,v);
const M={
  floor:std({tile:2.316,map:TX('floor_a'),normalMap:NM('floor_n'),normalScale:ns(.7),roughnessMap:NM('floor_r'),roughness:1,detail:[0,24,.16,.5]}),
  paint:std({tile:0.6,color:0xc6cad6,normalMap:NM('paint_n'),normalScale:ns(.35),roughness:.93,detail:[2,9,.07,0]}),
  ceil:std({tile:0.8,color:0xf2f2ef,normalMap:NM('paint_n'),normalScale:ns(.15),roughness:.95}),
  graffiti:std({tile:[2.05,1.025],map:TX('graffiti_a'),normalMap:NM('graffiti_n'),normalScale:ns(.3),roughness:.88,detail:[2,30,.08,0]}),
  clouds:std({tile:1.0,map:TX('clouds_a'),normalMap:NM('paint_n'),normalScale:ns(.2),roughness:.88,detail:[2,16,.06,0]}),
  white:std({tile:0.5,color:0xf0efea,roughness:.42,normalMap:NM('paint_n'),normalScale:ns(.05),detail:[2,7,.035,.25]}),      // melamine furniture
  whiteG:std({tile:0.5,color:0xe4eadf,roughness:.42,normalMap:NM('paint_n'),normalScale:ns(.05),detail:[2,7,.035,.25]}),     // big bed frame (pale green-white)
  frame:std({color:0xf4f5f3,roughness:.28}),                                                                                 // PVC window frames
  sill:std({color:0xf1f2ef,roughness:.22}),
  glass:std({color:0xe8f4ff,roughness:.03,metalness:0,transparent:true,opacity:.12,depthWrite:false,envMapIntensity:1.6}),
  outside:new THREE.MeshBasicMaterial({map:TX('outside'),color:new THREE.Color(5.2,5.4,5.6)}),
  blind:std({tile:0.06,color:0x8c6c7e,normalMap:NM('weave_n'),normalScale:ns(.5),roughness:.95}),
  green:std({tile:0.5,color:0xcfe4a6,roughness:.4,normalMap:NM('paint_n'),normalScale:ns(.05),detail:[2,7,.03,.2]}),         // drawer unit
  blueD:std({tile:0.5,color:0x79aede,roughness:.4,normalMap:NM('paint_n'),normalScale:ns(.05),detail:[2,7,.03,.2]}),
  blueSlide:std({tile:0.5,color:0x6c9dd2,roughness:.4,normalMap:NM('paint_n'),normalScale:ns(.05),detail:[2,7,.03,.2]}),
  rug:std({map:TX('rug_a'),roughness:.96,detail:[1,60,.1,0]}),
  rugBody:std({color:0xa9c97c,roughness:1}),
  blanket:std({tile:0.7,color:0x868d88,normalMap:NM('cloth_n'),normalScale:ns(.9),roughness:1,detail:[1,40,.12,0]}),
  sheet:std({tile:0.45,map:TX('sheet_a'),normalMap:NM('cloth_n'),normalScale:ns(.5),roughness:1,detail:[1,30,.06,0]}),
  pink:std({tile:0.6,color:0xe7c6d4,normalMap:NM('cloth_n'),normalScale:ns(1.1),roughness:1,detail:[1,36,.08,0]}),
  mattress:std({tile:0.42,color:0xefece2,normalMap:NM('quilt_n'),normalScale:ns(.6),roughness:.95,detail:[1,28,.06,0]}),
  pillow:std({tile:0.36,map:TX('pillow_a'),normalMap:NM('cloth_n'),normalScale:ns(.7),roughness:1,detail:[1,24,.06,0]}),
  pillowW:std({tile:0.5,color:0xf1f0ec,normalMap:NM('cloth_n'),normalScale:ns(.8),roughness:1,detail:[1,34,.06,0]}),
  sequin:std({tile:0.02,color:0xb8242c,normalMap:NM('weave_n'),normalScale:ns(1.5),roughness:.25,metalness:.75}),
  chairFab:std({tile:0.16,map:TX('seat_a'),normalMap:NM('weave_n'),normalScale:ns(.5),roughness:1}),
  chairWood:std({tile:0.5,map:TX('wood_a'),color:0x8a7468,normalMap:NM('wood_n'),normalScale:ns(.5),roughness:.45}),
  knit:std({tile:0.11,map:TX('knit_a'),normalMap:NM('knit_n'),normalScale:ns(1.2),roughness:1}),
  metal:std({color:0xb4babf,roughness:.32,metalness:.9}),
  metalG:std({color:0x9aa39c,roughness:.5,metalness:.6}),                                                                     // grey-green painted frame of the kneeling chair
  black:std({color:0x161719,roughness:.45}),
  rubber:std({color:0x1c1c1e,roughness:.9}),
  bag:std({tile:0.03,color:0x1b2740,normalMap:NM('weave_n'),normalScale:ns(.6),roughness:.72}),
  bagIn:std({color:0xe07a2a,roughness:.9}),
  zip:std({color:0xd9b44a,roughness:.3,metalness:.8}),
  door:std({tile:0.6,map:TX('wood_a'),normalMap:NM('wood_n'),normalScale:ns(.6),roughness:.42}),
  card:std({tile:0.25,map:TX('card_a'),normalMap:NM('card_n'),normalScale:ns(.5),roughness:.92}),
  posters:std({map:photo('postery'),roughness:.55}),
  omsk:std({map:photo('omsk'),roughness:.6}),
  mir:std({map:photo('mir'),roughness:.6}),
  risunok:std({map:photo('risunok'),roughness:.8}),
  paper:std({color:0xf4f2ea,roughness:.85}),
  desk:std({map:TX('desk_a'),roughness:.2}),
  icon:std({map:texIcon,roughness:.5,metalness:.3}),
  skirt:std({tile:0.6,map:TX('floor_a'),color:0xe8d9c0,roughness:.5}),
  beige:std({color:0xdccdaa,roughness:.6}),
  radiator:std({color:0xf3f3f1,roughness:.3}),
  plasticBox:std({color:0xf2f6f8,roughness:.12,transparent:true,opacity:.32,depthWrite:false}),
  lamp:std({color:0xf6f3ea,roughness:.35,emissive:0x2a2822}),
  led:new THREE.MeshBasicMaterial({color:new THREE.Color(9,7.6,5.6)}),
  book:std({color:0xf1ecdc,roughness:.8}),
  secret:new THREE.MeshBasicMaterial({map:texSecret}),
  crystal:std({color:0x9b7bff,emissive:0x6a3cff,emissiveIntensity:2.2,roughness:.1,metalness:.2,transparent:true,opacity:.9}),
  gold:std({color:0xffcc44,emissive:0x7a5200,emissiveIntensity:.5,roughness:.25,metalness:1}),
  red:std({color:0xd8342e,roughness:.4}),
  laptop:std({color:0x222428,roughness:.4,metalness:.4}),
  astro:std({color:0xf4f4f2,roughness:.3}),
  visor:std({color:0x08090c,roughness:.05,metalness:.9}),
};
const mcol=(hex,o)=>std(Object.assign({color:hex,roughness:.5},o||{}));
M.desk.map.repeat.set(4.5,2);
// flat things stuck on a wall or lying on a surface: pull them toward the camera a little so they never flicker
for(const k of ['graffiti','clouds','mir','posters','omsk','risunok','paper','desk','rug','icon']){M[k].polygonOffset=true;M[k].polygonOffsetFactor=-2;M[k].polygonOffsetUnits=-4;}

/* ---------- The room (measured by Alexandr 19.11.2026) ----------
   x: west (door, world map) 0 → east (wardrobe, Omsk map) 4.7 — the window wall is 4.7 m.
   z: north (two windows, desk) 0 → south (graffiti wallpaper, beds) 4.1 — 3.3 m from the wardrobe to that wall + the 0.8 m wardrobe.
   y: floor 0 → ceiling 2.6 (not measured, typical).
   Colliders (solid/box) are plain boxes and decide where the spider can walk; the visible meshes are built next to them
   with rounded edges and details. Keep both in step: a visible thing the spider could touch needs a collider. */
const W=4.7, D=4.1, H=2.6;
const RUG={x0:1.9,x1:3.5,z0:1.85,z1:3.15};          // «сэйф зона»: the city rug with the construction set
const PACK={x0:0.66,x1:0.98,y0:0.48,y1:0.90,z0:0.39,z1:0.56,t:0.025}; // backpack on the chair by the left window (secret zone inside)
const FOOT=[];   // floor rectangles the cat cannot walk through
const PLAT=[];   // tops the cat can jump onto: {x0,x1,z0,z1,y,name}
function foot(x0,x1,z0,z1){FOOT.push({x0,x1,z0,z1});}
function plat(name,x0,x1,z0,z1,y){PLAT.push({name,x0,x1,z0,z1,y});}
function lmOutside(v){if(v.x<-0.305||v.z>D+0.305)return false;                                  // the rest of the house (2c_house): built from inward-facing pieces
  if(v.x<0&&v.x>-0.3&&v.z>3.1&&v.z<3.9&&v.y<2.06)return false;                                  // the open doorway
  return v.x<-0.02||v.x>W+0.02||v.y<-0.02||v.y>H+0.02||v.z>D+0.02||v.z<-0.262;}

/* geometry helpers for the room */
function cyl(x,y,z,r,h,mat,o){o=o||{};return addS(new THREE.CylinderGeometry(o.rt!=null?o.rt:r,r,h,o.seg||16,1),mat,x,y,z,o);}
function tube(a,b,r,mat,o){o=o||{};const d=V3().subVectors(b,a),l=d.length();const q=new THREE.Quaternion().setFromUnitVectors(UP,d.normalize());
  return addS(new THREE.CylinderGeometry(r,r,l,o.seg||10,1),mat,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,Object.assign({q},o));}
function ball(x,y,z,r,mat,o){o=o||{};return addS(new THREE.SphereGeometry(r,o.seg||16,o.seg2||12),mat,x,y,z,o);}
function rrShape(w,h,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;r=Math.min(r,w/2,h/2);
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-Math.PI/2,0,false);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,Math.PI/2,false);
  s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI,false);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5,false);return s;}
// a board cut out of a 2D outline (x right, y up), thickness along z, centred
function ext(shape,depth,bev){const b=bev==null?0.003:bev;const g=new THREE.ExtrudeGeometry(shape,{depth:depth-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1,curveSegments:10});g.translate(0,0,-(depth-2*b)/2);return g;}
// pillow-like shape: a sphere pushed toward a box (e→0 box, 1 ellipsoid)
function cushion(w,h,d,e,seg){const g=new THREE.SphereGeometry(1,seg||28,seg?Math.round(seg*.7):18),p=g.attributes.position;e=e||0.5;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    p.setXYZ(i,Math.sign(x)*Math.pow(Math.abs(x),e)*w/2,Math.sign(y)*Math.pow(Math.abs(y),Math.min(1,e*1.6))*h/2,Math.sign(z)*Math.pow(Math.abs(z),e)*d/2);}
  g.computeVertexNormals();return g;}
// soft cover lying on a box: a height field that rolls off at the edges. fn(u,v)→ extra height in metres (u,v in 0..1)
function softSlab(w,d,h,fn,nx,nz,edge){nx=nx||36;nz=nz||36;edge=edge||0.04;const g=new THREE.PlaneGeometry(w,d,nx,nz);g.rotateX(-Math.PI/2);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),u=x/w+.5,v=z/d+.5;
    const ex=Math.min(x+w/2,w/2-x),ez=Math.min(z+d/2,d/2-z),em=Math.min(ex,ez);
    const k=em>=edge?1:Math.sqrt(Math.max(0,1-Math.pow(1-em/edge,2)));
    p.setY(i,(h+(fn?fn(u,v):0))*k);}
  g.computeVertexNormals();return g;}
// cheap smooth noise for cloth folds
function fold(u,v,s){return (Math.sin(u*7.3+v*3.1+s)+Math.sin(u*3.7-v*9.2+s*2.1)*0.7+Math.sin((u+v)*13.1+s*0.7)*0.4+Math.sin(u*21.0+s)*Math.sin(v*17.0-s)*0.3)/2.4;}

/* Duplo-like bricks: instanced, one mesh per brick size (so the rounded edges are not stretched) + one for the studs */
const BR=[];const BRC=[0xe53935,0x1e88e5,0xfdd835,0x43a047,0xfb8c00,0xf48fb1,0x8e24aa,0xf5f5f5,0x26c6da,0x7cb342];
const BRM=[];
function brick(x,y,z,lx,lz,col){const hgt=0.038;BR.push({x,y,z,lx,lz,col:col!=null?col:BRC[(R()*BRC.length)|0],h:hgt});
  solid(x-lx/2,x+lx/2,y,y+hgt,z-lz/2,z+lz/2,'brick');return y+hgt;}
function studGeo(){ // a stud with a rounded top edge
  const pts=[[0,0.0096],[0.0080,0.0096],[0.0092,0.0088],[0.0096,0.0074],[0.0096,0]].map(p=>new THREE.Vector2(p[0],p[1]));
  return new THREE.LatheGeometry(pts.reverse(),16);}
function buildBricks(){
  if(!BR.length)return;
  const pm=std({roughness:.28});pm.envMapIntensity=1.2;
  const by=new Map();BR.forEach(b=>{const k=Math.round(b.lx*1000)+'x'+Math.round(b.lz*1000);if(!by.has(k))by.set(k,[]);by.get(k).push(b);});
  const m=new THREE.Matrix4(),c=new THREE.Color();let studs=0;BR.forEach(b=>studs+=Math.round(b.lx/0.032)*Math.round(b.lz/0.032));
  for(const list of by.values()){const b0=list[0];const g=rboxGeo(b0.lx-0.0012,b0.h-0.0006,b0.lz-0.0012,0.0028);g.translate(0,b0.h/2,0);
    const im=new THREE.InstancedMesh(g,pm,list.length);list.forEach((b,i)=>{m.makeTranslation(b.x,b.y,b.z);im.setMatrixAt(i,m);c.setHex(b.col).convertSRGBToLinear();im.setColorAt(i,c);});
    im.castShadow=im.receiveShadow=SHADOWS;world.add(im);}
  const sm=new THREE.InstancedMesh(studGeo(),pm,studs);let si=0;
  BR.forEach(b=>{c.setHex(b.col).convertSRGBToLinear();const nx=Math.round(b.lx/0.032),nz=Math.round(b.lz/0.032);
    for(let a=0;a<nx;a++)for(let k=0;k<nz;k++){m.makeTranslation(b.x-b.lx/2+0.016+a*0.032,b.y+b.h-0.0006,b.z-b.lz/2+0.016+k*0.032);sm.setMatrixAt(si,m);sm.setColorAt(si,c);si++;}});
  sm.castShadow=sm.receiveShadow=SHADOWS;world.add(sm);}

function buildRoom(){
  for(const c of BRC)BRM.push(std({color:c,roughness:.3}));
  const T=0.3,PI2=Math.PI/2;
  /* ---- shell: walls are real boxes so window recesses get depth and the sun comes through the holes ---- */
  addS(new THREE.PlaneGeometry(W,D),M.floor,W/2,0,D/2,{rx:-PI2,noCast:true});solid(-T,W+T,-0.3,0,-T,D+T,'floor');
  addS(new THREE.PlaneGeometry(W,D),M.ceil,W/2,H,D/2,{rx:PI2,lmK:0.6});solid(-T,W+T,H,H+0.3,-T,D+T,'ceil');
  const WL=WIN[0],WR=WIN[1],SILL=0.86,TOP=2.3,R0={r:0};
  // north wall with two window holes
  box(-T,WL.x0,0,H,-T,0,M.paint,R0);box(WL.x1,WR.x0,0,H,-T,0,M.paint,R0);box(WR.x1,W+T,0,H,-T,0,M.paint,R0);
  [WL,WR].forEach((w,wi)=>{box(w.x0,w.x1,0,SILL-0.03,-T,0,M.paint,R0);box(w.x0,w.x1,TOP,H,-T,0,M.paint,R0);
    const mx=(w.x0+w.x1)/2;
    // sill board with a rounded nose
    box(w.x0-0.08,w.x1+0.08,SILL-0.03,SILL,-0.26,0.08,M.sill,{r:0.012});
    // glass, outer frame, mullion and two sashes with glazing beads
    box(w.x0,w.x1,SILL,TOP,-0.25,-0.24,M.glass,{noCast:true,noLM:true,noBake:true,r:0});
    const F={r:0.005};
    deco(w.x0,w.x1,SILL,SILL+0.065,-0.245,-0.185,M.frame,F);deco(w.x0,w.x1,TOP-0.065,TOP,-0.245,-0.185,M.frame,F);
    deco(w.x0,w.x0+0.065,SILL,TOP,-0.245,-0.185,M.frame,F);deco(w.x1-0.065,w.x1,SILL,TOP,-0.245,-0.185,M.frame,F);deco(mx-0.04,mx+0.04,SILL,TOP,-0.245,-0.185,M.frame,F);
    for(const s of [[w.x0+0.065,mx-0.04],[mx+0.04,w.x1-0.065]]){const a=s[0],b=s[1],y0=SILL+0.065,y1=TOP-0.065,t=0.04;
      deco(a,b,y0,y0+t,-0.238,-0.172,M.frame,F);deco(a,b,y1-t,y1,-0.238,-0.172,M.frame,F);deco(a,a+t,y0,y1,-0.238,-0.172,M.frame,F);deco(b-t,b,y0,y1,-0.238,-0.172,M.frame,F);}
    // handle on the opening sash
    const hx=wi?mx+0.06:mx-0.06;deco(hx-0.012,hx+0.012,1.48,1.54,-0.172,-0.162,M.frame,{r:0.003,noLM:true});deco(hx-0.009,hx+0.009,1.40,1.53,-0.162,-0.138,M.frame,{r:0.006,noLM:true});
    plane(w.x1-w.x0+1.8,(TOP-SILL)+1.6,M.outside,mx,(SILL+TOP)/2+0.05,-0.95,0,0,{noBake:true,noLM:true});
    // roller blind: cassette, cloth lowered a little, bottom bar, bead chain
    deco(w.x0+0.02,w.x1-0.02,TOP-0.055,TOP,-0.07,-0.012,M.frame,{r:0.012});
    deco(w.x0+0.04,w.x1-0.04,LIGHT.blindY,TOP-0.05,-0.036,-0.032,M.blind,{r:0});
    deco(w.x0+0.04,w.x1-0.04,LIGHT.blindY-0.016,LIGHT.blindY,-0.041,-0.027,M.frame,{r:0.005});
    tube(V3(w.x1-0.05,TOP-0.05,-0.02),V3(w.x1-0.05,1.25,-0.02),0.0016,M.frame,{noLM:true,seg:5,noCast:true});});
  // east wall, south wall (graffiti), west wall with the door
  box(W,W+T,0,H,-T,D+T,M.paint,R0);
  box(-T,W+T,0,H,D,D+T,M.paint,R0);plane(W,H,M.graffiti,W/2,H/2,D-0.003,Math.PI,0,{lm:true});
  const DZ0=3.1,DZ1=3.9,DH=2.05;
  box(-T,0,0,H,-T,DZ0,M.paint,R0);box(-T,0,0,H,DZ1,D+T,M.paint,R0);box(-T,0,DH,H,DZ0,DZ1,M.paint,R0);
  // door: it stands open into the corridor (the leaf is built in 2c_house); here only the casing on the room side
  deco(-0.02,0.012,0,DH+0.07,DZ0-0.075,DZ0,M.door,{r:0.005,uvRot:true});deco(-0.02,0.012,0,DH+0.07,DZ1,DZ1+0.075,M.door,{r:0.005,uvRot:true});deco(-0.02,0.012,DH,DH+0.075,DZ0-0.075,DZ1+0.075,M.door,{r:0.005});
  // wallpaper strip with clouds between the window wall and the map, the world map
  plane(1.0,H,M.clouds,0.003,H/2,0.5,PI2,0,{lm:true,noCast:true});
  plane(1.6,0.92,M.mir,0.006,1.42,1.95,PI2,0,{lm:true});deco(0,0.012,1.875,1.89,1.14,2.76,M.frame,{r:0.003,noLM:true});
  // skirting boards (not along the door)
  const SK={r:0.006};
  deco(0,WL.x0+2,0,0.065,0,0.014,M.skirt,SK);deco(WL.x0+2,W,0,0.065,0,0.014,M.skirt,SK);deco(0,W,0,0.065,D-0.014,D,M.skirt,SK);deco(W-0.014,W,0,0.065,0,D,M.skirt,SK);deco(0,0.014,0,0.065,0,DZ0-0.075,M.skirt,SK);
  // ceiling lamp: a flat opal plate on a white base
  cyl(2.35,H-0.012,2.05,0.2,0.024,M.white,{seg:40,noLM:true});
  addS(new THREE.LatheGeometry([[0,-0.066],[0.12,-0.062],[0.215,-0.05],[0.238,-0.03],[0.235,-0.012],[0.205,0]].map(p=>new THREE.Vector2(p[0],p[1])),40),M.lamp,2.35,H-0.012,2.05,{noCast:true,noLM:true});
  solid(2.13,2.57,H-0.06,H,1.83,2.27,'lamp');
  // sockets and the light switch
  const sock=(x,y,z,ax)=>{if(ax==='x'){deco(x-0.009,x,y-0.04,y+0.04,z-0.04,z+0.04,M.frame,{r:0.004,noLM:true});cyl(x-0.011,y,z,0.022,0.004,M.white,{rz:PI2,noLM:true,noCast:true});}
    else{deco(x-0.04,x+0.04,y-0.04,y+0.04,z,z+0.009,M.frame,{r:0.004,noLM:true});cyl(x,y,z+0.011,0.022,0.004,M.white,{rx:PI2,noLM:true,noCast:true});}};
  sock(W,0.99,1.66,'x');sock(W,0.99,1.75,'x');sock(2.95,0.3,0,'z');
  deco(0,0.009,1.0,1.08,2.92,3.0,M.frame,{r:0.004,noLM:true});deco(0.009,0.013,1.01,1.07,2.94,2.98,M.white,{r:0.002,noLM:true});

  /* ---- desk between the windows: green drawer unit, white top, hutch with the LED lamp, posters above ---- */
  box(1.65,2.95,0.72,0.75,0.02,0.62,M.white,{r:0.006});
  plane(1.26,0.56,M.desk,2.3,0.7515,0.32,0,-PI2,{lm:true,noCast:true});       // oilcloth
  box(1.67,2.07,0,0.72,0.05,0.60,M.green,{r:0.004});foot(1.62,2.12,0,0.65);
  for(let i=0;i<5;i++){const y0=0.028+i*0.138;deco(1.676,2.064,y0,y0+0.132,0.598,0.612,M.green,{r:0.005,noLM:true});          // drawer fronts with a grip slot
    deco(1.80,1.94,y0+0.112,y0+0.124,0.611,0.6135,M.black,{r:0.003,noLM:true,noCast:true});}
  for(const z of [0.07,0.57]){cyl(2.9,0.36,z,0.017,0.72,M.white,{rt:0.02,seg:14,lm:true});cyl(2.9,0.004,z,0.021,0.008,M.metal,{noLM:true});solid(2.88,2.92,0,0.72,z-0.02,z+0.02);}
  const HT={r:0.003};
  box(1.75,2.85,0.75,1.25,0.02,0.04,M.white,HT);box(1.75,1.77,0.75,1.25,0.02,0.30,M.white,HT);box(2.83,2.85,0.75,1.25,0.02,0.30,M.white,HT);
  box(1.75,2.85,1.23,1.25,0.02,0.30,M.white,HT);box(2.35,2.37,0.75,1.23,0.02,0.30,M.white,HT);box(2.37,2.83,0.99,1.01,0.02,0.30,M.white,HT);
  deco(1.8,2.32,1.212,1.229,0.2,0.26,M.frame,{r:0.004,noLM:true,noCast:true});deco(1.81,2.31,1.2105,1.2125,0.205,0.255,M.led,{noCast:true,noLM:true,noBake:true,r:0});
  // posters above the desk (from the photo), with a paper border
  plane(0.76,0.74,M.paper,2.3,1.68,0.003,0,0,{noCast:true,lm:true});plane(0.72,0.7,M.posters,2.3,1.68,0.006,0,0,{noCast:true,lm:true});
  // things on the desk: an open textbook with curved pages, notebooks, a box of pencils, a cup
  box(1.85,2.15,0.75,0.77,0.32,0.55,null);
  for(const s of [-1,1]){const g=new THREE.PlaneGeometry(0.148,0.22,10,1);const p=g.attributes.position;for(let i=0;i<p.count;i++){const u=(p.getX(i)/0.148+.5);p.setZ(i,0.004+Math.sin(u*Math.PI)*0.011*(s<0?1:1)+ (s<0?(1-u):u)*0.003);}g.computeVertexNormals();
    addS(g,M.book,2.0+s*0.075,0.752,0.435,{rx:-PI2,lm:true,lmK:1.5});}
  deco(1.852,2.148,0.75,0.756,0.322,0.548,mcol(0x3f8f6a,{roughness:.6}),{r:0.002});
  box(1.87,2.12,0.77,0.785,0.34,0.52,null);
  box(2.4,2.62,0.75,0.765,0.36,0.58,mcol(0x74c79a,{roughness:.55}),{r:0.002});deco(2.415,2.6,0.765,0.772,0.37,0.565,mcol(0xe8b4c8,{roughness:.55}),{r:0.002,ry:0.0});
  box(2.62,2.68,0.75,0.86,0.05,0.12,null);cyl(2.65,0.805,0.085,0.03,0.11,mcol(0x4f8fd8,{roughness:.35}),{rt:0.034,seg:20});
  for(let i=0;i<4;i++)cyl(2.64+i*0.007,0.9,0.08+((i*7)%3)*0.006,0.0035,0.13,BRM[i],{seg:6,rz:(i-1.5)*0.06,noLM:true});
  box(2.47,2.6,0.75,0.8,0.08,0.16,mcol(0xe6e6e2,{roughness:.5}),{r:0.006});
  // shelf things: trophy cup, small boxes, a toy
  cyl(2.0,1.262,0.16,0.022,0.024,M.gold,{noLM:true});cyl(2.0,1.29,0.16,0.006,0.035,M.gold,{noLM:true});addS(new THREE.LatheGeometry([[0.006,0],[0.02,0.012],[0.03,0.04],[0.032,0.06]].map(p=>new THREE.Vector2(p[0],p[1])),16),M.gold,2.0,1.305,0.16,{noLM:true});
  solid(1.965,2.035,1.25,1.365,0.125,0.195);
  box(2.45,2.62,1.01,1.07,0.08,0.22,mcol(0xf2c94c,{roughness:.6}),{r:0.004});box(2.66,2.78,1.01,1.11,0.08,0.2,mcol(0x5b8def,{roughness:.6}),{r:0.004});
  plat('desk',1.7,2.92,0.33,0.6,0.75);

  /* ---- kneeling chair at the desk: grey knitted pads on a grey-green tube frame ---- */
  box(2.42,2.78,0.5,0.56,0.84,1.1,null);addS(cushion(0.37,0.075,0.27,0.4),M.knit,2.6,0.527,0.97);
  box(2.42,2.78,0.3,0.36,1.16,1.34,null);addS(cushion(0.37,0.07,0.19,0.4),M.knit,2.6,0.328,1.25,{rx:0.12});
  box(2.45,2.75,0.7,0.95,0.76,0.81,null);addS(cushion(0.31,0.26,0.06,0.4),M.knit,2.6,0.825,0.785);
  const FR=0.014;
  for(const x of [2.46,2.74]){tube(V3(x,0.02,0.7),V3(x,0.02,1.4),FR,M.metalG);tube(V3(x,0.02,1.36),V3(2.6+(x-2.6)*0.5,0.3,1.25),FR,M.metalG);ball(x,0.02,0.7,FR*1.1,M.rubber,{noLM:true});ball(x,0.02,1.4,FR*1.1,M.rubber,{noLM:true});}
  tube(V3(2.46,0.02,1.0),V3(2.74,0.02,1.0),FR,M.metalG);tube(V3(2.6,0.02,1.0),V3(2.6,0.5,0.97),FR*1.2,M.metalG);tube(V3(2.6,0.5,0.9),V3(2.6,0.82,0.80),FR,M.metalG);
  solid(2.58,2.62,0.0,0.5,0.95,0.99);solid(2.44,2.48,0,0.04,0.7,1.4);solid(2.72,2.76,0,0.04,0.7,1.4);solid(2.58,2.62,0.56,0.76,0.8,0.84);
  plat('kneel',2.44,2.76,0.86,1.08,0.56);

  /* ---- old dark chair by the left window with the backpack on it ---- */
  box(0.6,1.05,0.44,0.48,0.35,0.8,M.chairWood,{r:0.008});deco(0.615,1.035,0.474,0.487,0.365,0.785,M.chairFab,{r:0.006,lm:true});
  box(0.6,1.05,0.48,0.95,0.33,0.37,null);
  for(const x of [0.62,1.03]){deco(x-0.017,x+0.017,0.44,0.95,0.332,0.368,M.chairWood,{r:0.006});}
  deco(0.637,1.013,0.86,0.94,0.336,0.364,M.chairWood,{r:0.008});deco(0.637,1.013,0.6,0.84,0.340,0.360,M.chairFab,{r:0.008});deco(0.637,1.013,0.53,0.58,0.338,0.362,M.chairWood,{r:0.006});
  for(const [x,z] of [[0.62,0.37],[1.03,0.37],[0.62,0.78],[1.03,0.78]])box(x-0.016,x+0.016,0,0.44,z-0.016,z+0.016,M.chairWood,{r:0.005});
  for(const x of [0.62,1.03])box(x-0.01,x+0.01,0.16,0.19,0.386,0.764,M.chairWood,{r:0.004});
  box(0.636,1.014,0.2,0.23,0.565,0.585,M.chairWood,{r:0.004});
  plat('chair',0.62,1.03,0.6,0.78,0.48);
  // radiator under the left window: sections, top bar, pipes
  box(0.55,1.35,0.12,0.7,0.02,0.11,null);
  for(let i=0;i<10;i++){const x=0.59+i*0.08;deco(x-0.034,x+0.034,0.13,0.69,0.035,0.105,M.radiator,{r:0.014,lm:true});deco(x-0.012,x+0.012,0.16,0.66,0.02,0.04,M.radiator,{r:0.006});}
  tube(V3(0.56,0.66,0.07),V3(1.34,0.66,0.07),0.022,M.radiator);tube(V3(0.56,0.16,0.07),V3(1.34,0.16,0.07),0.022,M.radiator);
  tube(V3(1.36,0.16,0.07),V3(1.36,0.0,0.07),0.009,M.radiator,{noLM:true});tube(V3(1.36,0.66,0.07),V3(1.42,0.66,0.07),0.009,M.radiator,{noLM:true});tube(V3(1.42,0.66,0.07),V3(1.42,0.0,0.07),0.009,M.radiator,{noLM:true});
  plat('sillL',0.24,1.64,-0.22,0.06,0.86);
  // a little yellow night-lamp dome on the left sill (from the photo)
  addS(new THREE.SphereGeometry(0.05,20,10,0,Math.PI*2,0,PI2),mcol(0xf2c230,{roughness:.35}),0.42,SILL,-0.1);cyl(0.42,SILL+0.006,-0.1,0.056,0.012,M.white,{seg:20,noLM:true});solid(0.365,0.475,SILL,SILL+0.05,-0.155,-0.045);

  /* ---- right window: beige panel heater, transparent toy box, Duplo robot and astronaut lamp on the sill ---- */
  box(3.2,3.85,0.25,0.6,0.0,0.03,M.beige,{r:0.008});tube(V3(3.22,0.3,0.015),V3(3.0,0.3,0.012),0.003,M.white,{noLM:true,seg:5});
  box(3.3,3.85,0,0.2,0.18,0.5,null);foot(3.26,3.89,0.14,0.54);plat('toys',3.3,3.85,0.18,0.5,0.2);
  for(const [a,b,c,d,e,f] of [[3.3,3.85,0,0.004,0.18,0.5],[3.3,3.304,0,0.2,0.18,0.5],[3.846,3.85,0,0.2,0.18,0.5],[3.3,3.85,0,0.2,0.18,0.184],[3.3,3.85,0,0.2,0.496,0.5]])deco(a,b,c,d,e,f,M.plasticBox,{r:0,noLM:true,noCast:true,noBake:true});
  deco(3.29,3.86,0.2,0.212,0.17,0.51,mcol(0x4f8fd8,{roughness:.4}),{r:0.004,lm:true});
  for(let i=0;i<16;i++){const lx=R()<.5?0.064:0.032,x=R2(3.33,3.80),z=R2(0.21,0.46),y=0.005+R()*0.11;addS(rboxGeo(lx,0.038,0.032,0.003),BRM[i%BRC.length],x,y+0.019,z,{ry:R()*3,rx:R2(-.5,.5),rz:R2(-.5,.5),noLM:true});}
  // Duplo robot on the sill (colliders are bricks)
  let ry=SILL;ry=brick(3.87,ry,-0.07,0.064,0.064,0x1e88e5);ry=brick(3.87,ry,-0.07,0.064,0.064,0xe53935);ry=brick(3.87,ry,-0.07,0.064,0.064,0x43a047);ry=brick(3.87,ry,-0.07,0.064,0.064,0x1e88e5);ry=brick(3.87,ry,-0.07,0.064,0.064,0xfdd835);brick(3.87,ry,-0.07,0.096,0.032,0xfdd835);
  brick(3.82,SILL+0.076,-0.03,0.032,0.032,0x1e88e5);brick(3.92,SILL+0.076,-0.03,0.032,0.032,0x1e88e5);
  // astronaut night-lamp: round base, body, helmet with a black visor, arms, backpack
  cyl(3.18,SILL+0.008,-0.08,0.045,0.016,M.black,{seg:24,noLM:true});
  addS(cushion(0.06,0.075,0.05,0.55,16),M.astro,3.18,SILL+0.075,-0.08,{noLM:true});ball(3.18,SILL+0.145,-0.08,0.04,M.astro,{seg:20,seg2:14,noLM:true});
  addS(new THREE.SphereGeometry(0.031,18,12),M.visor,3.18,SILL+0.147,-0.062,{noLM:true,s:[1,0.85,0.75]});
  addS(cushion(0.045,0.055,0.03,0.5,12),M.astro,3.18,SILL+0.085,-0.112,{noLM:true});
  for(const s of [-1,1]){addS(cushion(0.022,0.06,0.024,0.6,10),M.astro,3.18+s*0.04,SILL+0.075,-0.078,{rz:s*0.35,noLM:true});addS(cushion(0.026,0.05,0.03,0.6,10),M.astro,3.18+s*0.017,SILL+0.03,-0.08,{noLM:true});}
  solid(3.14,3.22,SILL,SILL+0.19,-0.12,-0.04);
  box(3.35,3.65,SILL,SILL+0.03,-0.2,-0.02,mcol(0xc84070,{roughness:.6}),{r:0.003});                         // tablet box
  deco(3.38,3.62,SILL+0.03,SILL+0.036,-0.18,-0.04,mcol(0x2a2c31,{roughness:.2,metalness:.3}),{r:0.004,noLM:true});
  plat('sillR',2.94,3.75,-0.22,0.06,0.86);

  /* ---- wardrobe in the north-east corner: two doors, two drawers, a storage box on top ---- */
  box(4.15,4.7,0,2.0,0.05,0.85,M.white,{r:0.004});foot(4.1,4.7,0,0.9);
  const gap=mcol(0x3a3a3c,{roughness:.9});
  deco(4.1475,4.151,0.44,1.985,0.448,0.452,gap,{r:0,noLM:true,noCast:true});deco(4.1475,4.151,0.425,0.435,0.06,0.84,gap,{r:0,noLM:true,noCast:true});deco(4.1475,4.151,0.225,0.233,0.06,0.84,gap,{r:0,noLM:true,noCast:true});deco(4.1475,4.151,0.035,0.043,0.06,0.84,gap,{r:0,noLM:true,noCast:true});
  box(4.25,4.65,2.0,2.15,0.15,0.75,M.white,{r:0.012});deco(4.244,4.656,2.12,2.155,0.144,0.756,M.frame,{r:0.008});
  /* ---- east wall above the big bed: Omsk region map on rails, a small icon ---- */
  plane(0.62,0.86,M.omsk,W-0.006,1.55,3.0,-PI2,0,{lm:true});
  deco(W-0.012,W,1.975,1.99,2.68,3.32,M.black,{r:0.003,noLM:true});deco(W-0.012,W,1.11,1.125,2.68,3.32,M.black,{r:0.003,noLM:true});
  deco(W-0.012,W,2.055,2.185,2.9,3.0,M.gold,{r:0.004,noLM:true});plane(0.085,0.115,M.icon,W-0.0135,2.12,2.95,-PI2,0,{noLM:true,noCast:true});

  /* ---- big bed along the east wall, head at the graffiti wall: raised frame, space under it ---- */
  box(3.75,4.7,0.18,0.38,2.0,4.1,M.whiteG,{r:0.008});
  for(const [x,z] of [[3.78,2.03],[4.67,2.03],[3.78,4.0],[4.67,4.0]])box(x-0.03,x+0.03,0,0.18,z-0.03,z+0.03,M.whiteG,{r:0.006});
  box(3.77,4.68,0.38,0.5,2.02,4.03,M.sheet,{r:0.03});
  box(3.76,4.69,0.5,0.53,2.02,3.3,null);
  addS(softSlab(0.95,1.32,0.03,(u,v)=>fold(u,v,1.3)*0.007-0.002,40,48,0.035),M.blanket,4.225,0.5,2.66,{lm:true,lmK:1.3});
  addS(softSlab(0.93,0.2,0.012,(u,v)=>fold(u*2,v,4.1)*0.004,30,8,0.03),M.sheet,4.225,0.527,3.25,{lm:true});   // turned-back edge of the sheet
  box(3.85,4.6,0.5,0.6,3.6,3.98,null);addS(cushion(0.76,0.115,0.4,0.42),M.pillow,4.225,0.552,3.79,{lm:true});
  box(3.75,4.7,0,0.85,4.03,4.1,M.whiteG,{r:0.01});deco(3.83,4.62,0.45,0.78,4.024,4.032,M.whiteG,{r:0.006});
  foot(3.7,4.7,1.95,4.1);plat('bedA',3.8,4.65,2.05,3.55,0.53);

  /* ---- children's bed with blue drawers along the graffiti wall, slide at its west end ---- */
  box(2.15,3.7,0,0.32,3.25,4.1,M.white,{r:0.006});foot(2.1,3.75,3.2,4.1);
  for(const x0 of [2.25,2.95]){deco(x0,x0+0.65,0.035,0.285,3.238,3.252,M.blueD,{r:0.012,lm:true});ball(x0+0.325,0.2,3.232,0.014,M.metal,{noLM:true});}
  box(2.18,3.67,0.32,0.44,3.28,4.04,M.mattress,{r:0.03});
  box(2.38,3.42,0.44,0.465,3.3,4.02,null);
  addS(softSlab(1.06,0.74,0.024,(u,v)=>fold(u*1.3,v*1.2,7.7)*0.009-0.003,44,32,0.04),M.pink,2.9,0.44,3.66,{lm:true,lmK:1.3});
  box(2.24,2.56,0.44,0.53,3.5,3.86,null);addS(cushion(0.33,0.1,0.37,0.45),M.pillowW,2.4,0.485,3.68,{ry:0.12,lm:true});
  box(3.4,3.64,0.44,0.53,3.72,4.0,null);addS(cushion(0.25,0.1,0.29,0.45),M.sequin,3.52,0.485,3.86,{ry:-0.2,lm:true});
  // side boards with big rounded corners (from the photos)
  box(2.15,2.18,0.32,0.82,3.25,4.1,null);addS(ext(rrShape(0.85,0.52,0.07),0.03),M.white,2.165,0.57,3.675,{ry:PI2});
  box(3.67,3.7,0.32,0.78,3.25,4.1,null);addS(ext(rrShape(0.85,0.48,0.07),0.03),M.white,3.685,0.55,3.675,{ry:PI2});
  box(2.18,3.67,0.32,0.72,4.04,4.1,null);addS(ext(rrShape(1.49,0.42,0.09),0.05),M.white,2.925,0.52,4.068);
  box(3.1,3.67,0.44,0.62,3.25,3.28,null);addS(ext(rrShape(0.57,0.34,0.08),0.03),M.white,3.385,0.46,3.265);
  plane(0.7,0.55,M.risunok,2.95,1.45,D-0.008,Math.PI,0,{lm:true});
  plat('bedK',2.22,3.62,3.32,4.0,0.44);
  // slide: an inclined white board between blue side boards
  const ang=Math.atan2(0.55,0.95),len=Math.hypot(0.95,0.55),qS=new THREE.Quaternion().setFromAxisAngle(V3(0,0,1),ang);
  addS(rboxGeo(len,0.03,0.42,0.006),M.white,1.675,0.275,3.575,{q:qS});solidC(1.675,0.275,3.575,len/2,0.015,0.21,qS,'slide');
  for(const z of [3.35,3.8]){addS(ext(rrShape(len+0.02,0.165,0.06),0.025),M.blueSlide,1.675,0.33,z,{q:qS});solidC(1.675,0.33,z,len/2,0.08,0.0125,qS,'slide');}
  box(2.1,2.15,0,0.56,3.34,3.81,M.blueSlide,{r:0.006});foot(1.15,2.15,3.3,3.85);

  /* ---- rug = safe zone, with a Duplo castle on it ---- */
  box(RUG.x0,RUG.x1,0,0.006,RUG.z0,RUG.z1,null);
  boxV(RUG.x0,RUG.x1,0,0.0045,RUG.z0,RUG.z1,M.rugBody,{r:0.002,noCast:true,lm:true});
  plane(RUG.x1-RUG.x0,RUG.z1-RUG.z0,M.rug,(RUG.x0+RUG.x1)/2,0.006,(RUG.z0+RUG.z1)/2,0,-PI2,{lm:true});
  const cx=2.3,cz=2.6;
  for(let lv=0;lv<5;lv++){const y=0.006+lv*0.038,off=lv%2?0.032:0;
    for(let i=0;i<4;i++){brick(cx-0.16+off+i*0.064+0.032,y,cz-0.16,0.064,0.032);brick(cx-0.16+off+i*0.064+0.032,y,cz+0.16,0.064,0.032);}
    for(let i=0;i<3;i++){brick(cx-0.16,y,cz-0.112+off+i*0.064+0.032-0.016,0.032,0.064);brick(cx+0.16,y,cz-0.112+off+i*0.064+0.032-0.016,0.032,0.064);}}
  brick(cx,0.006,cz,0.064,0.064);brick(cx,0.044,cz,0.064,0.064);brick(cx,0.082,cz,0.032,0.032,0xfdd835);
  for(let i=0;i<9;i++){const x=R2(2.0,2.9),z=R2(2.0,3.05);if(Math.hypot(x-cx,z-cz)<0.26)continue;brick(x,0.006,z,R()<.5?0.064:0.032,0.032);}

  /* ---- cardboard toy house by the west wall: walls, gable roof (two sloped colliders), printed windows ---- */
  box(0.05,0.33,0,0.26,1.0,1.26,M.card,{r:0.003});foot(0,0.38,0.95,1.3);
  const ra=Math.atan2(0.1,0.15),rl=Math.hypot(0.15,0.1)+0.02;
  for(const s of [-1,1]){const q=new THREE.Quaternion().setFromAxisAngle(V3(0,0,1),-s*ra);const px=0.19+s*0.075,py=0.31;
    addS(rboxGeo(rl,0.006,0.3,0.002),M.card,px,py,1.13,{q,lm:true});solidC(px,py,1.13,rl/2,0.004,0.15,q);}
  const tri=new THREE.Shape();tri.moveTo(-0.14,0);tri.lineTo(0.14,0);tri.lineTo(0,0.093);tri.closePath();
  for(const z of [1.003,1.257])addS(ext(tri,0.005,0),M.card,0.19,0.26,z,{lm:true});
  const pr=(c)=>{const m=mcol(c,{roughness:.8});m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-4;return m;};
  const prG=pr(0x3fae6a),prO=pr(0xf08a2e),prB=pr(0x3f7fd0),prK=pr(0x2b2622);
  plane(0.07,0.07,prG,0.331,0.17,1.07,PI2,0,{noLM:true,noCast:true});plane(0.07,0.07,prO,0.331,0.17,1.19,PI2,0,{noLM:true,noCast:true});plane(0.06,0.11,prB,0.331,0.057,1.13,PI2,0,{noLM:true,noCast:true});
  plane(0.08,0.08,prO,0.12,0.15,1.261,0,0,{noLM:true,noCast:true});plane(0.08,0.08,prG,0.26,0.15,1.261,0,0,{noLM:true,noCast:true});plane(0.012,0.2,prK,0.19,0.12,1.261,0,0,{noLM:true,noCast:true});
  /* a few things lying on the floor */
  box(0.55,0.76,0,0.012,2.05,2.35,mcol(0x3d9bd6,{roughness:.5}),{r:0.003,lm:true});plane(0.19,0.28,M.paper,0.655,0.0125,2.2,0,-PI2,{noLM:true,noCast:true});      // a thin book
}

/* ---------- Backpack (secret zone inside) ----------
   Hollow box: thick fabric walls, a big unzipped gap in the top. Inside: a lamp, crystals, a golden fly and a sign. */
const SECRET={light:null,group:new THREE.Group(),found:false};
function buildBackpack(){
  const P=PACK,t=P.t,F={r:0.007};
  const ox0=0.72,ox1=0.92,oz0=0.43,oz1=0.52;                  // opening in the top
  box(P.x0,P.x1,P.y0,P.y0+t,P.z0,P.z1,M.bag,F);                 // bottom
  box(P.x0,P.x1,P.y0,P.y1,P.z0,P.z0+t,M.bag,F);                 // back (window side)
  box(P.x0,P.x1,P.y0,P.y1,P.z1-t,P.z1,M.bag,F);                 // front
  box(P.x0,P.x0+t,P.y0,P.y1,P.z0,P.z1,M.bag,F);box(P.x1-t,P.x1,P.y0,P.y1,P.z0,P.z1,M.bag,F);
  box(P.x0,ox0,P.y1-t,P.y1,P.z0,P.z1,M.bag,F);box(ox1,P.x1,P.y1-t,P.y1,P.z0,P.z1,M.bag,F);
  box(ox0,ox1,P.y1-t,P.y1,P.z0,oz0,M.bag,F);box(ox0,ox1,P.y1-t,P.y1,oz1,P.z1,M.bag,F);
  // orange lining on the inner faces so the inside reads as a room
  const lin2=(x0,x1,y0,y1,z0,z1)=>deco(x0,x1,y0,y1,z0,z1,M.bagIn,{noCast:true,noLM:true,r:0});
  const i=0.002;
  lin2(P.x0+t,P.x1-t,P.y0+t,P.y0+t+i,P.z0+t,P.z1-t);
  lin2(P.x0+t,P.x1-t,P.y0+t,P.y1-t,P.z0+t,P.z0+t+i);lin2(P.x0+t,P.x1-t,P.y0+t,P.y1-t,P.z1-t-i,P.z1-t);
  lin2(P.x0+t,P.x0+t+i,P.y0+t,P.y1-t,P.z0+t,P.z1-t);lin2(P.x1-t-i,P.x1-t,P.y0+t,P.y1-t,P.z0+t,P.z1-t);
  // zipper with teeth around the opening and a puller, front pocket, piping, straps, handle
  const Z={r:0.0015,noLM:true};
  deco(ox0-0.006,ox1+0.006,P.y1,P.y1+0.004,oz0-0.006,oz0,M.zip,Z);deco(ox0-0.006,ox1+0.006,P.y1,P.y1+0.004,oz1,oz1+0.006,M.zip,Z);
  for(let k=0;k<26;k++){const x=ox0+k*(ox1-ox0)/25;deco(x-0.0018,x+0.0018,P.y1+0.003,P.y1+0.0055,oz0-0.005,oz0-0.001,M.zip,{r:0,noLM:true,noCast:true});deco(x-0.0018,x+0.0018,P.y1+0.003,P.y1+0.0055,oz1+0.001,oz1+0.005,M.zip,{r:0,noLM:true,noCast:true});}
  deco(ox1+0.006,ox1+0.03,P.y1,P.y1+0.006,oz1-0.004,oz1+0.01,M.zip,Z);
  box(P.x0+0.04,P.x1-0.04,P.y0+0.04,P.y0+0.22,P.z1,P.z1+0.045,M.bag,{r:0.016});deco(P.x0+0.05,P.x1-0.05,P.y0+0.205,P.y0+0.21,P.z1+0.02,P.z1+0.047,M.zip,Z);
  deco(P.x0+0.06,P.x1-0.06,P.y0+0.26,P.y0+0.3,P.z1,P.z1+0.004,mcol(0xc9ced6,{roughness:.35,metalness:.6}),{r:0.002,noLM:true});       // reflective strip
  for(const x of [P.x0+0.07,P.x1-0.07])box(x-0.022,x+0.022,P.y0+0.04,P.y1-0.03,P.z0-0.014,P.z0,M.black,{r:0.005});
  addS(new THREE.TorusGeometry(0.035,0.007,8,20,Math.PI),M.black,(P.x0+P.x1)/2,P.y1,P.z0+0.02,{noLM:true});
  ball(P.x1+0.004,P.y0+0.3,P.z1-0.02,0.012,mcol(0xf2c230,{roughness:.3}),{noLM:true});tube(V3(P.x1,P.y0+0.33,P.z1-0.02),V3(P.x1+0.004,P.y0+0.31,P.z1-0.02),0.0012,M.metal,{noLM:true,seg:5});   // keychain
  // inside: the secret den
  const g=SECRET.group;scene.add(g);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(0.2,0.05),M.secret);sign.position.set((P.x0+P.x1)/2,P.y1-0.09,P.z0+t+0.004);g.add(sign);
  for(let k=0;k<5;k++){const c=mesh(new THREE.OctahedronGeometry(0.012+R()*0.01),M.crystal,g,R2(P.x0+0.05,P.x1-0.05),P.y0+t+0.012,R2(P.z0+0.05,P.z1-0.05));c.scale.y=1.8;c.castShadow=false;}
  const cnd=mesh(new THREE.CylinderGeometry(0.012,0.012,0.05,12),M.red,g,P.x0+0.07,P.y0+t+0.012,P.z1-0.05);cnd.rotation.z=Math.PI/2;
  mesh(rboxGeo(0.12,0.012,0.08,0.002),mcol(0x5aa0e0),g,P.x1-0.09,P.y0+t+0.006,P.z0+0.07);solid(P.x1-0.15,P.x1-0.03,P.y0+t,P.y0+t+0.012,P.z0+0.03,P.z0+0.11);
  if(Q>0){SECRET.light=new THREE.PointLight(0xffc070,0,0.5,1.5);SECRET.light.position.set((P.x0+P.x1)/2,P.y0+0.2,(P.z0+P.z1)/2);g.add(SECRET.light);}
  // faint glow at the gap: a hint for a careful look
  const hint=new THREE.Sprite(new THREE.SpriteMaterial({map:texGlow,color:0xffd27a,transparent:true,opacity:.35,depthWrite:false}));hint.scale.set(0.12,0.05,1);hint.position.set((ox0+ox1)/2,P.y1+0.01,(oz0+oz1)/2);scene.add(hint);SECRET.hint=hint;
}
function inPack(p){const P=PACK;return p.x>P.x0+0.01&&p.x<P.x1-0.01&&p.z>P.z0+0.01&&p.z<P.z1-0.01&&p.y>P.y0&&p.y<P.y1-0.005;}
function onRug(p){return p.x>RUG.x0&&p.x<RUG.x1&&p.z>RUG.z0&&p.z<RUG.z1&&p.y<0.3;}

/* ---------- Light ----------
   Day: sun through the two windows (real-time, shadow-mapped), sky light and all bounces are baked.
   The numbers here are also read by tools/bake, so the baked light matches the real-time sun. */
const WIN=[{x0:0.3,x1:1.6,y0:0.86,y1:2.3},{x0:3.0,x1:4.05,y0:0.86,y1:2.3}];   // window openings in the wall z=0 (see buildRoom)
const LIGHT={
  sunDir:V3(-0.22,0.50,-0.84).normalize(),          // direction to the sun
  sunCol:[1.0,0.90,0.74],sunI:4.2,
  skyZen:[3.4,4.3,5.8],skyHor:[6.2,6.5,6.8],gnd:[2.4,2.3,2.2],       // radiance of the sky and the snowy yard seen through the windows
  led:{x0:1.8,x1:2.32,y:1.212,z0:0.2,z1:0.26,col:[32,27,20]},         // LED strip under the desk shelf (shines down)
  blindY:1.95,                                                         // roller blinds cover the top of the windows
};
// every light the baker knows: rectangles {p corner, u, v edges, n = the way the light goes, sky | col, g samples, zone x0,x1,z0,z1}.
// The rest of the house adds its windows and lamps in 2c_house.
LIGHT.em=[];
for(const w of WIN)LIGHT.em.push({p:[w.x0,w.y0,-0.3],u:[w.x1-w.x0,0,0],v:[0,w.y1-w.y0,0],n:[0,0,1],sky:1,g:7,zone:[-4.0,W+0.4,-0.4,D+0.4]});
LIGHT.em.push({p:[LIGHT.led.x0,LIGHT.led.y,LIGHT.led.z0],u:[LIGHT.led.x1-LIGHT.led.x0,0,0],v:[0,0,LIGHT.led.z1-LIGHT.led.z0],n:[0,-1,0],col:LIGHT.led.col,g:[6,1],eps:0.004,zone:[-0.4,W+0.4,-0.4,D+0.4]});
LIGHT.sunBox=[-0.3,W+0.3,-0.3,D+0.3];   // the sun only reaches the children's room (the real-time shadow map covers just its windows)
const sun=new THREE.DirectionalLight(new THREE.Color(LIGHT.sunCol[0],LIGHT.sunCol[1],LIGHT.sunCol[2]),LIGHT.sunI);
(function setupSun(){
  const c=V3(W/2,H/2,D/2);sun.position.copy(c).addScaledVector(LIGHT.sunDir,7);sun.target.position.copy(c);scene.add(sun);scene.add(sun.target);
  if(!SHADOWS)return;
  renderer.shadowMap.autoUpdate=false;sun.castShadow=true;sun.updateMatrixWorld();sun.target.updateMatrixWorld();
  // the shadow frustum only has to cover the two tubes of sunlight that come through the windows:
  // everything outside it is in the shade of the walls (see the getShadow patch below)
  const cam=sun.shadow.camera;cam.position.copy(sun.position);cam.lookAt(c);cam.updateMatrixWorld();
  const inv=cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const v=V3();
  for(const w of WIN)for(const z of [0.02,-0.32])for(const x of [w.x0,w.x1])for(const y of [w.y0,w.y1]){v.set(x,y,z).applyMatrix4(inv);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);}
  const mg=0.06;cam.left=x0-mg;cam.right=x1+mg;cam.bottom=y0-mg;cam.top=y1+mg;cam.near=1.5;cam.far=13;cam.updateProjectionMatrix();
  const ar=(x1-x0)/(y1-y0),big=Q>1?2048:1024;
  if(ar>=1)sun.shadow.mapSize.set(big,Math.max(256,THREE.MathUtils.ceilPowerOfTwo(big/ar)));else sun.shadow.mapSize.set(Math.max(256,THREE.MathUtils.ceilPowerOfTwo(big*ar)),big);
  sun.shadow.bias=-0.0002;sun.shadow.normalBias=0.0025;
  LIGHT.texel=(x1-x0)/sun.shadow.mapSize.x;
})();
// outside the shadow frustum = behind the wall = no sun
THREE.ShaderChunk.shadowmap_pars_fragment=THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /float getShadow\(([^)]*)\) \{\s*float shadow = 1\.0;/,'float getShadow($1) {\n\t\tfloat shadow = 0.0;');
if(THREE.ShaderChunk.shadowmap_pars_fragment.indexOf('float shadow = 0.0;')<0)console.warn('shader patch: getShadow');

/* baked light: lightmap for the static room, ambient-cube volume for everything that moves */
function loadBaked(){
  const B=window.BAKE;
  if(!B||BAKING){ // not baked yet: flat grey light so the room is at least visible
    const d=new THREE.DataTexture(new Uint8Array([120,120,125,255]),1,1,THREE.RGBAFormat);d.needsUpdate=true;
    PKU.pkVol.value=d;PKU.pkVolN.value.set(1,1,1);PKU.pkVolK.value=1;
    const l=new THREE.DataTexture(new Uint8Array([120,120,125,255]),1,1,THREE.RGBAFormat);l.needsUpdate=true;setLightmap(l);return;}
  const lm=photo(Q===0?'lm_day_sun':'lm_day');lm.minFilter=THREE.LinearFilter;lm.generateMipmaps=false;lm.anisotropy=1;
  setLightmap(lm);world.traverse(o=>{if(o.isMesh&&o.material.lightMap)o.material.lightMapIntensity=Q===0?B.lm.scaleSun:B.lm.scale;});
  const vt=photo('vol_day.png',null,{lin:true});vt.minFilter=vt.magFilter=THREE.LinearFilter;vt.generateMipmaps=false;vt.anisotropy=1;
  PKU.pkVol.value=vt;PKU.pkVolMin.value.set(B.vol.min[0],B.vol.min[1],B.vol.min[2]);PKU.pkVolInv.value.setScalar(1/B.vol.cell);
  PKU.pkVolN.value.set(B.vol.n[0],B.vol.n[1],B.vol.n[2]);PKU.pkVolK.value=B.vol.scale;
  PKU.pkSpecRef.value=B.avg||0.35;
}
/* reflections: one HDR cube map of the room, blurred into a PMREM, box-projected in the shader */
const ENV=[];let envCur=null;
function setEnv(e){if(!e||e===envCur)return;envCur=e;scene.environment=e.tex;const z=e.z,k=z.id==='det';
  PKU.pkEnvMin.value.set(z.x0,0,k?-0.25:z.z0);PKU.pkEnvMax.value.set(z.x1,H,z.z1);PKU.pkEnvPos.value.copy(e.pos);}
function updEnv(p){const z=zoneAt(p.x,p.z,0);if(z&&(!envCur||envCur.z!==z)){const e=ENV.find(q=>q.z===z);if(e)setEnv(e);}}
function captureEnv(hide){
  const size=Q>0?256:128;
  const rt=new THREE.WebGLCubeRenderTarget(size,{format:THREE.RGBAFormat,type:HDR_OK?THREE.HalfFloatType:THREE.UnsignedByteType,encoding:HDR_OK?THREE.LinearEncoding:THREE.sRGBEncoding,generateMipmaps:false,minFilter:THREE.LinearFilter});
  const cc=new THREE.CubeCamera(0.05,24,rt);
  const vis=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);
  const tm=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;
  if(SHADOWS)renderer.shadowMap.needsUpdate=true;
  const pm=new THREE.PMREMGenerator(renderer);
  for(const z of ZONES){   // one probe per room; the shader box-projects it onto that room's walls
    cc.position.set((z.x0+z.x1)/2,1.25,(z.z0+z.z1)/2);cc.update(renderer,scene);
    ENV.push({z,tex:pm.fromCubemap(rt.texture).texture,pos:cc.position.clone()});}
  pm.dispose();rt.dispose();
  renderer.toneMapping=tm;hide.forEach((o,i)=>o.visible=vis[i]);
  envCur=null;setEnv(ENV[0]);
  renderer.setRenderTarget(null);
}
/* hero shadow: a small, sharp shadow map that follows the spider, so its legs draw real shadows in the sun */
const HERO={rt:null,cam:null,mat:null,R:0.26};
if(SHADOWS){
  HERO.rt=new THREE.WebGLRenderTarget(HERO_SIZE,HERO_SIZE,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,format:THREE.RGBAFormat});
  HERO.cam=new THREE.OrthographicCamera(-HERO.R,HERO.R,HERO.R,-HERO.R,0.02,1.4);HERO.cam.layers.set(1);
  HERO.mat=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
  PKU.pkHeroMap.value=HERO.rt.texture;
}
const _hb=new THREE.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1),_hv=new THREE.Vector3(),_white=new THREE.Color(1,1,1),_ocl=new THREE.Color();
function heroLayer(o){o.traverse(m=>{if(m.isMesh&&m.castShadow)m.layers.enable(1);});}
function renderHero(center,on){
  if(!HERO.rt)return;
  PKU.pkHeroOn.value=on?1:0;if(!on)return;
  const cam=HERO.cam;cam.position.copy(center).addScaledVector(LIGHT.sunDir,0.7);cam.up.set(0,1,0);cam.lookAt(center);cam.updateMatrixWorld();
  // snap to whole texels so the shadow does not crawl when the spider walks
  const tx=2*HERO.R/HERO_SIZE;_hx.setFromMatrixColumn(cam.matrixWorld,0);_hy.setFromMatrixColumn(cam.matrixWorld,1);
  const px=cam.position.dot(_hx),py=cam.position.dot(_hy);
  cam.position.addScaledVector(_hx,Math.round(px/tx)*tx-px).addScaledVector(_hy,Math.round(py/tx)*tx-py);
  cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  PKU.pkHeroMat.value.multiplyMatrices(_hb,cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  const bg=scene.background;scene.background=null;renderer.getClearColor(_ocl);const oa=renderer.getClearAlpha();
  renderer.setClearColor(_white,1);scene.overrideMaterial=HERO.mat;renderer.setRenderTarget(HERO.rt);renderer.clear();renderer.render(scene,cam);
  scene.overrideMaterial=null;scene.background=bg;renderer.setClearColor(_ocl,oa);renderer.setRenderTarget(null);
}
const _hx=new THREE.Vector3(),_hy=new THREE.Vector3();

/* dust in the air: sells the tiny scale (motes light up in the sun beams, see the shader) */
let dust=null;
function buildDust(){const n=Q>1?1400:Q>0?800:260;const g=new THREE.BufferGeometry();const a=new Float32Array(n*3),sd=new Float32Array(n);const sdir=LIGHT.sunDir;
  for(let i=0;i<n;i++){let x,y,z;
    if(i%3){const w=WIN[i&1];const t=R2(0.05,1)*Math.min(3.9,(w.y1>1.2?4.2:3)); // two thirds live inside the sun beams, where they are seen
      x=R2(w.x0,w.x1)-sdir.x*t;y=R2(w.y0,Math.min(w.y1,LIGHT.blindY))-sdir.y*t;z=-sdir.z*t;if(y<0.02||x<0.05||x>W-0.05||z>D-0.05){x=R2(0.2,4.4);y=R2(0.05,2.4);z=R2(0.1,3.8);}}
    else{x=R2(0.2,4.4);y=R2(0.05,2.4);z=R2(0.1,3.8);}
    a[i*3]=x;a[i*3+1]=y;a[i*3+2]=z;sd[i]=R2(0,100);}
  g.setAttribute('position',new THREE.BufferAttribute(a,3));g.setAttribute('seed',new THREE.BufferAttribute(sd,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{uT:{value:0},uSun:{value:sdir.clone()},uW0:{value:new THREE.Vector4(WIN[0].x0,WIN[0].x1,WIN[0].y0,Math.min(WIN[0].y1,LIGHT.blindY))},uW1:{value:new THREE.Vector4(WIN[1].x0,WIN[1].x1,WIN[1].y0,Math.min(WIN[1].y1,LIGHT.blindY))},uPx:{value:1},uCol:{value:new THREE.Vector3(LIGHT.sunCol[0],LIGHT.sunCol[1],LIGHT.sunCol[2])}},
    vertexShader:`attribute float seed;uniform float uT;uniform vec3 uSun;uniform vec4 uW0;uniform vec4 uW1;uniform float uPx;varying float vA;
      float inWin(vec2 h,vec4 w){vec2 a=smoothstep(vec2(w.x,w.z)-0.012,vec2(w.x,w.z)+0.012,h);vec2 b=smoothstep(vec2(w.y,w.w)+0.012,vec2(w.y,w.w)-0.012,h);return a.x*a.y*b.x*b.y;}
      void main(){vec3 p=position;float t=uT*0.22;
        p+=vec3(sin(t+seed*1.7)+0.5*sin(t*2.3+seed),0.6*sin(t*0.7+seed*2.9)-0.15*sin(t*1.9+seed*0.3),cos(t*0.9+seed*1.3)+0.5*sin(t*1.7+seed*4.1))*0.035;
        float k=p.z/uSun.z;vec2 h=p.xy-uSun.xy*k;                       // where the ray toward the sun crosses the window wall
        float s=max(inWin(h,uW0),inWin(h,uW1));
        vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;float d=max(-mv.z,0.02);
        float tw=0.55+0.45*sin(uT*(1.3+fract(seed)*2.0)+seed*9.0);     // motes tumble and flash
        float sz=(0.0016+0.0014*fract(seed*7.31))*uPx/d;gl_PointSize=clamp(sz,1.0,14.0);
        vA=(0.014+s*1.6*tw)*min(1.0,sz*sz)*smoothstep(0.03,0.12,d)*(1.0-smoothstep(2.5,5.0,d)*0.7);}`,
    fragmentShader:`uniform vec3 uCol;varying float vA;void main(){vec2 q=gl_PointCoord-0.5;float r=dot(q,q)*4.0;if(r>1.0)discard;gl_FragColor=vec4(uCol*vA*(1.0-r)*(1.0-r)*2.2,1.0);}`});
  dust=new THREE.Points(g,m);dust.frustumCulled=false;scene.add(dust);}
/* ---------- The rest of the house: bedroom, corridor, living room, kitchen, front hall ----------
   Ported from «Муха» (muha/igra.js, v1.3). The rooms there were laid out in real metres from Alexandr's photos and
   three 360° panoramas; here the same code builds them as static, lightmapped geometry next to the children's room.
   Inside buildHouse() everything is written in the «Муха» frame (bedroom window wall = z 0); HOX/HOZ move it so that
   the corridor's east wall is the outer face of the children's room west wall and the door (z 3.1..3.9) opens into it.
   The helpers add/box/solid/wall/slab below shadow the global ones on purpose, so the room code stays close to the original. */
const HOX=-4.9,HOZ=-3.2;
const PAUK_M=M,gSolid=solid;
// rooms in game coordinates: used for culling groups, reflection probes, the light volume and the «where am I» label
const ZONES=[
  {id:'det',name:'Детская',x0:0,x1:W,z0:0,z1:D},
  {id:'cor',name:'Коридор',x0:1.0+HOX,x1:4.6+HOX,z0:4.15+HOZ,z1:7.6+HOZ},
  {id:'bed',name:'Спальня',x0:0+HOX,x1:3.0+HOX,z0:0+HOZ,z1:4.0+HOZ},
  {id:'liv',name:'Гостиная',x0:1.66+HOX,x1:8.8+HOX,z0:7.75+HOZ,z1:13.1+HOZ},
  {id:'kit',name:'Кухня',x0:-2.4+HOX,x1:1.51+HOX,z0:7.75+HOZ,z1:11.2+HOZ},
  {id:'hal',name:'Прихожая',x0:-2.65+HOX,x1:1.51+HOX,z0:11.35+HOZ,z1:13.45+HOZ},
];
const HB={x0:-2.65+HOX-0.35,x1:W+0.3,z0:HOZ-0.5,z1:13.45+HOZ+0.45};   // outer bounds of the whole house
function zoneAt(x,z,m){m=m||0;for(const r of ZONES)if(x>=r.x0-m&&x<=r.x1+m&&z>=r.z0-m&&z<=r.z1+m)return r;return null;}
function zoneNear(x,z){let b=null,bd=1e9;for(const r of ZONES){const dx=Math.max(r.x0-x,0,x-r.x1),dz=Math.max(r.z0-z,0,z-r.z1),d=dx*dx+dz*dz;if(d<bd){bd=d;b=r;}}return b;}
const HOUSE={tv:null,drawTV:null,tvT:0};
function buildHouse(){
  const RW=3.0,RD=4.0,RH=H,LK=0.3;
  const XYZ=new THREE.Euler(),_q0=new THREE.Quaternion(),_p0=new THREE.Vector3();
  const solid=(x0,x1,y0,y1,z0,z1)=>gSolid(x0+HOX,x1+HOX,y0,y1,z0+HOZ,z1+HOZ,'house');
  // grp: a rotated holder for a few parts (the original used THREE.Group)
  const grp=(x,y,z,rx,ry)=>({p:V3(x,y,z),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,0))});
  const add=(geo,mat,x,y,z,o)=>{o=o||{};
    const q=new THREE.Quaternion().setFromEuler(XYZ.set(o.rx||0,o.ry||0,o.rz||0,'XYZ'));const p=V3(x,y,z);
    if(o.par){p.applyQuaternion(o.par.q).add(o.par.p);q.premultiply(o.par.q);}
    const zn=zoneNear(p.x+HOX,p.z+HOZ);
    const e=addS(geo,mat,p.x+HOX,p.y,p.z+HOZ,{q,noCast:o.noCast,lmK:o.lmK||LK,noLM:o.noLM,lm:o.lm,noBake:!!(o.noBake||mat.transparent),zone:o.zone||(zn?zn.id:'')});
    return {e,scale:{set:(sx,sy,sz)=>{e.m.scale(V3(sx,sy,sz));}},turnX:(a)=>{e.m.multiply(new THREE.Matrix4().makeRotationX(a));},turnZ:(a)=>{e.m.multiply(new THREE.Matrix4().makeRotationZ(a));}};};
  const box=(x0,x1,y0,y1,z0,z1,mat,o)=>{o=o||{};const dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),dz=Math.abs(z1-z0),mn=Math.min(dx,dy,dz);
    const r=o.r!=null?o.r:(mn>0.05?0.004:mn>0.014?0.002:0);
    const m=add(rboxGeo(dx,dy,dz,r),mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,o);if(o.solid!==false)solid(Math.min(x0,x1),Math.max(x0,x1),Math.min(y0,y1),Math.max(y0,y1),Math.min(z0,z1),Math.max(z0,z1));return m;};
  // light sources for the baker (see LIGHT.em): windows show the sky, lamps have a colour
  const emit=(o)=>{o.p=[o.p[0]+HOX,o.p[1],o.p[2]+HOZ];if(o.zone)o.zone=[o.zone[0]+HOX,o.zone[1]+HOX,o.zone[2]+HOZ,o.zone[3]+HOZ];LIGHT.em.push(o);};
  const hNoise=(g,w,h,base,n,a)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){const v=Math.random()*255|0;g.fillStyle=`rgba(${v},${v},${v},${Math.random()*a})`;const s=1+Math.random()*3;g.fillRect(Math.random()*w,Math.random()*h,s,s);}};
  const noiseFill=hNoise;
  const glassM=std({color:0xe8f4ff,roughness:.03,metalness:0,transparent:true,opacity:.12,depthWrite:false,envMapIntensity:1.6});
  /* ---- textures ---- */
function plankTex(pal,rep){return canvasTex(1024,1024,(g,w,h)=>{const pw=w/6;
  for(let i=0;i<6;i++){const off=((i*397)%5)/5*h;
    for(let k=-1;k<1;k++){const y0=off+k*h;
      g.fillStyle=pal[(i*3+k+5)%pal.length];g.fillRect(i*pw,y0,pw,h);
      for(let s=0;s<34;s++){g.strokeStyle=`rgba(50,25,8,${Math.random()*.13})`;g.lineWidth=1+Math.random()*2.5;g.beginPath();let x=i*pw+Math.random()*pw;g.moveTo(x,y0);
        for(let y=y0;y<=y0+h;y+=32){x+=(Math.random()-.5)*5;g.lineTo(clamp(x,i*pw,i*pw+pw),y);}g.stroke();}
      g.fillStyle='rgba(25,12,4,.55)';g.fillRect(i*pw,y0+h-3,pw,3);}
    g.fillStyle='rgba(25,12,4,.5)';g.fillRect(i*pw,0,2,h);}
},rep);}
const texFloor=plankTex(['#b9814a','#a8723f','#c08a52','#ad7742','#b47c46'],[RW/1.2,RD/1.2]);
const texFloorHall=plankTex(['#9a9a96','#a4a4a0','#8f908c','#a9a8a3','#959591'],[3.6/1.2,3.45/1.2]);
const texOboi=photo('h_oboi',[1/1.3,1/1.22]);
const texFleece=canvasTex(256,256,(g,w,h)=>noiseFill(g,w,h,'#5c5d60',6000,.14),[6,6]);
const texWood=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#8c5a32';g.fillRect(0,0,w,h);
  for(let s=0;s<60;s++){g.strokeStyle=`rgba(60,30,10,${Math.random()*.25})`;g.lineWidth=1+Math.random()*2;g.beginPath();let y=Math.random()*h;g.moveTo(0,y);for(let x=0;x<=w;x+=16){y+=(Math.random()-.5)*3;g.lineTo(x,y);}g.stroke();}},[2,2]);
const texBeige=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#dcd3c4';g.fillRect(0,0,w,h);
  for(let s=0;s<50;s++){g.strokeStyle=`rgba(150,130,100,${Math.random()*.15})`;g.lineWidth=1;g.beginPath();let x=Math.random()*w;g.moveTo(x,0);for(let y=0;y<=h;y+=16){x+=(Math.random()-.5)*2;g.lineTo(x,y);}g.stroke();}});
const tvCan=document.createElement('canvas');tvCan.width=256;tvCan.height=160;const tvG=tvCan.getContext('2d');
const texTV=new THREE.CanvasTexture(tvCan);texTV.encoding=THREE.sRGBEncoding;
function drawTV(t){const g=tvG,w=256,h=160;
  const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#3aa0ff');sky.addColorStop(1,'#bfe6ff');g.fillStyle=sky;g.fillRect(0,0,w,h);
  g.fillStyle='#ffd84a';g.beginPath();g.arc(200,34,18,0,7);g.fill();
  g.fillStyle='#fff';for(let i=0;i<3;i++){const x=((t*12+i*110)%(w+80))-40;g.beginPath();g.arc(x,30+i*12,12,0,7);g.arc(x+14,26+i*12,15,0,7);g.arc(x+30,30+i*12,11,0,7);g.fill();}
  g.fillStyle='#45b84a';g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8)g.lineTo(x,112+Math.sin(x/30)*10);g.lineTo(w,h);g.fill();
  g.fillStyle='#2f8e3a';g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8)g.lineTo(x,130+Math.sin(x/22+2)*8);g.lineTo(w,h);g.fill();
  const bx=40+((t*50)%180),by=118-Math.abs(Math.sin(t*4))*40;g.fillStyle='#ff4a6a';g.beginPath();g.arc(bx,by,10,0,7);g.fill();
  g.fillStyle='#fff';g.beginPath();g.arc(bx+3,by-3,3,0,7);g.fill();
  texTV.needsUpdate=true;}
drawTV(0);HOUSE.drawTV=drawTV;
const texLapScreen=canvasTex(256,170,(g,w,h)=>{g.fillStyle='#0d1420';g.fillRect(0,0,w,h);g.fillStyle='#16233a';g.fillRect(0,0,w,12);
  const cols=['#7cc6ff','#e0e6ee','#ffcf6a','#8fe39a','#c69cff'];
  for(let y=20;y<h-6;y+=7){let x=8+(Math.random()*3|0)*10;while(x<w-20&&Math.random()<.85){const l=8+Math.random()*40;g.fillStyle=cols[Math.random()*cols.length|0];g.globalAlpha=.8;g.fillRect(x,y,l,3);x+=l+5;}}g.globalAlpha=1;});
const texKeys=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#1b1d22';g.fillRect(0,0,w,h);
  for(let r=0;r<5;r++)for(let c=0;c<14;c++){g.fillStyle='#0c0d10';g.fillRect(8+c*17.5,8+r*16,15,13);g.fillStyle='rgba(60,200,255,.85)';g.fillRect(12+c*17.5,12+r*16,6,2);}
  g.fillStyle='#24272d';g.fillRect(90,92,76,30);});
const texSynth=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#16171a';g.fillRect(0,0,w,h);g.fillStyle='#f4f4f0';for(let i=0;i<24;i++)g.fillRect(14+i*20.3,50,18,72);
  g.fillStyle='#000';for(let i=0;i<23;i++)if([0,1,3,4,5].includes(i%7))g.fillRect(14+i*20.3+13,50,11,44);
  g.fillStyle='#e03030';g.fillRect(20,14,10,10);g.fillStyle='#3a8fe0';g.fillRect(40,14,10,10);g.fillStyle='#59606a';for(let i=0;i<10;i++)g.fillRect(180+i*28,16,18,8);});
const texPlaid=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#f0f0ee';g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.55)';for(let i=0;i<8;i+=2){g.fillRect(i*16,0,16,h);g.fillRect(0,i*16,w,16);}},[3,3]);

  const M={
  oboi:std({map:texOboi,roughness:.85}),
  floor:std({map:texFloor,roughness:.45,metalness:0}),
  hallFloor:std({map:texFloorHall,roughness:.5}),
  hallWallF:std({tile:0.6,color:0xe6e3dc,roughness:.9,normalMap:NM('paint_n'),normalScale:ns(.3),detail:[2,9,.07,0]}),
  white:std({tile:0.5,color:0xefeeea,roughness:.45,normalMap:NM('paint_n'),normalScale:ns(.05),detail:[2,7,.035,.25]}),
  pvc:std({color:0xf3f3f1,roughness:.3}),
  wood:std({map:texWood,roughness:.55}),
  beige:std({map:texBeige,roughness:.5}),
  alu:std({color:0xb8bcc0,roughness:.3,metalness:.8}),
  black:std({color:0x111214,roughness:.35,metalness:.2}),
  darkgrey:std({color:0x2a2c30,roughness:.5,metalness:.3}),
  plinth:std({tile:0.6,color:0x4a3220,roughness:.5,normalMap:NM('wood_n'),normalScale:ns(.5)}),
  sheet:std({tile:0.45,color:0x86a0bc,roughness:1,normalMap:NM('cloth_n'),normalScale:ns(.6),detail:[1,30,.06,0]}),
  fleece:std({map:texFleece,roughness:1,side:THREE.DoubleSide}),
  pillow:std({tile:0.3,color:0xe9e2d2,roughness:1,normalMap:NM('cloth_n'),normalScale:ns(.6),fuzz:[0.12,0.12,0.11,2.5]}),
  blind:std({color:0x9ea83e,roughness:.9,side:THREE.DoubleSide}),
  glass:glassM,
  tv:new THREE.MeshBasicMaterial({map:texTV,color:new THREE.Color(2.4,2.4,2.4)}),
  lapScreen:new THREE.MeshBasicMaterial({map:texLapScreen,color:new THREE.Color(2.0,2.0,2.0)}),
  keys:std({map:texKeys,roughness:.6,emissive:0xffffff,emissiveMap:texKeys,emissiveIntensity:.5}),
  synth:std({map:texSynth,roughness:.5}),
  plaid:std({map:texPlaid,roughness:.95,side:THREE.DoubleSide}),
  lamp:new THREE.MeshBasicMaterial({color:new THREE.Color(0xfff6e6).multiplyScalar(6)}),
  ceiling:std({color:0x121820,roughness:.12,metalness:.1}),
  ceilLiv:std({color:0x6a5040,roughness:.12,metalness:.1}),
  ceilKit:std({color:0x1d8a34,roughness:.12,metalness:.1}),
  ceilWhite:std({tile:0.8,color:0xf5f5f2,roughness:.6,normalMap:NM('paint_n'),normalScale:ns(.12)}),
  blue:std({color:0x2f6fe0,roughness:.4}),
  teal:std({color:0x2a9a9a,roughness:.7}),
  gold:std({color:0xb08a3a,roughness:.35,metalness:.7}),
  frameW:std({color:0xf2f2f0,roughness:.4}),
  red:std({color:0xd8402a,roughness:.5}),
};
const pic=n=>std({map:photo('h_'+n),roughness:.7});

function wallGeo(w,h,holes){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(w,0);s.lineTo(w,h);s.lineTo(0,h);s.closePath();
  for(const hl of holes||[]){const p=new THREE.Path();p.moveTo(hl[0],hl[1]);p.lineTo(hl[0],hl[3]);p.lineTo(hl[2],hl[3]);p.lineTo(hl[2],hl[1]);p.closePath();s.holes.push(p);}
  return new THREE.ShapeGeometry(s);}
// a soft surface (blanket, duvet): a grid whose height comes from fn(x,z) in metres
function softGeo(x0,x1,z0,z1,n,fn){const g=new THREE.PlaneGeometry(x1-x0,z1-z0,n,n);g.rotateX(-Math.PI/2);
  const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+(x0+x1)/2,z=p.getZ(i)+(z0+z1)/2;p.setY(i,fn(x,z));}
  g.translate((x0+x1)/2,0,(z0+z1)/2);g.computeVertexNormals();return g;}
const bump=(x,z,cx,cz,r,h)=>h*Math.exp(-((x-cx)*(x-cx)+(z-cz)*(z-cz))/(r*r));

const WIN=[0.8,0.85,2.0,2.15];   // window hole in the north wall: x0,y0,x1,y1
const DOOR=[2.05,2.85,2.05];     // doorway in the south wall: x0,x1,top
const HALL=[1.0,4.6,4.15,7.6];   // corridor behind the door: x0,x1,z0,z1
let ceiling=null;
const anim={};                   // moving bits: tv screen time, etc.
const LIV=[1.66,8.8,7.75,13.1];   // x0,x1,z0,z1
const KIT=[-2.4,1.51,7.75,11.2];
const HAL=[-2.65,1.51,11.35,13.45]; // front hall with the boiler
const CDOOR=[2.0,2.92];           // corridor → living room (wall z 7.6..7.75)
const KDOOR=[8.75,9.6], HDOOR=[11.85,12.65]; // living room west wall (x 1.51..1.66): dark door to the kitchen, oak door to the hall
const TVBOX=[2.96,6.36,8.35];     // the TV wall juts out of the north wall: x0,x1,front z
const LIVC=[3.06,7.16,9.25,12.25];// glossy brown middle of the two-level ceiling
const KITC=[-1.9,1.0,8.25,10.55]; // glossy green middle of the kitchen ceiling
// floor tiles: cream tile with a brown compass star, double lines and little knots at the corners (one tile = 0.45 m)
const texStar=canvasTex(Q>0?1024:512,Q>0?1024:512,(g,w)=>{
  g.fillStyle='#e9dcc0';g.fillRect(0,0,w,w);
  const c=w/2;let r=g.createRadialGradient(c,c,0,c,c,w*0.33);r.addColorStop(0,'#d9c69d');r.addColorStop(.85,'#dccaa3');r.addColorStop(1,'rgba(220,202,163,0)');g.fillStyle=r;g.beginPath();g.arc(c,c,w*0.33,0,7);g.fill();
  const star=(R,rr,rot,c1,c2)=>{for(let i=0;i<4;i++){const a=rot+i*Math.PI/2,b1=a-Math.PI/4,b2=a+Math.PI/4;
    const tip=[c+Math.cos(a)*R,c+Math.sin(a)*R],s1=[c+Math.cos(b1)*rr,c+Math.sin(b1)*rr],s2=[c+Math.cos(b2)*rr,c+Math.sin(b2)*rr];
    g.fillStyle=c1;g.beginPath();g.moveTo(c,c);g.lineTo(s1[0],s1[1]);g.lineTo(tip[0],tip[1]);g.fill();
    g.fillStyle=c2;g.beginPath();g.moveTo(c,c);g.lineTo(tip[0],tip[1]);g.lineTo(s2[0],s2[1]);g.fill();}};
  star(w*0.24,w*0.06,Math.PI/4,'#8a7a5c','#6f604a');star(w*0.4,w*0.07,0,'#7a6a4e','#5c4e3a');
  g.strokeStyle='#5e4a33';g.lineWidth=w*0.022;
  for(const o of [w*0.015,w*0.06])g.strokeRect(o,o,w-2*o,w-2*o);
  g.fillStyle='#e9dcc0';for(const [x,y] of [[0,0],[w,0],[0,w],[w,w]]){g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillRect(-w*0.07,-w*0.07,w*0.14,w*0.14);g.strokeRect(-w*0.07,-w*0.07,w*0.14,w*0.14);g.restore();}
},[1,1]);
// the big brown double circles laid into the tiles (drawn on a transparent sheet just above the floor)
function arcTex(wm,dm,circles){return canvasTex(1024,Math.round(1024*dm/wm),(g,w,h)=>{const s=w/wm;g.strokeStyle='rgba(78,58,38,.92)';
  for(const [cx,cz,r] of circles)for(const rr of [r,r-0.09]){g.lineWidth=0.045*s;g.beginPath();g.arc(cx*s,cz*s,rr*s,0,7);g.stroke();}});}
const texTable=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#f1eef4';g.fillRect(0,0,w,h);
  for(let i=0;i<26;i++){const x=Math.random()*w,y=Math.random()*h;g.fillStyle=['#c9b4e0','#e8d36a','#b6c9e8','#d7c08a'][i%4];g.globalAlpha=.7;
    if(i%3){g.beginPath();for(let k=0;k<5;k++){const a=k*1.256;g.ellipse(x+Math.cos(a)*8,y+Math.sin(a)*8,6,4,a,0,7);}g.fill();}else g.fillRect(x,y,22,16);}g.globalAlpha=1;},[3,3]);
const texSofa=canvasTex(128,128,(g,w,h)=>noiseFill(g,w,h,'#4a4a4e',3000,.15),[3,3]);
const texLam=plankTex(['#6f665c','#7e7366','#615850','#86796b','#71675d','#5a524b'],[1,1]);
const texPine=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#d8c29c';g.fillRect(0,0,w,h);
  for(let s=0;s<40;s++){g.strokeStyle=`rgba(150,110,60,${Math.random()*.25})`;g.lineWidth=1+Math.random()*2;g.beginPath();let x=Math.random()*w;g.moveTo(x,0);for(let y=0;y<=h;y+=16){x+=(Math.random()-.5)*4;g.lineTo(x,y);}g.stroke();}
  g.fillStyle='rgba(120,90,50,.35)';for(let x=0;x<w;x+=w/4)g.fillRect(x,0,2,h);},[1,1]);
const texCal=canvasTex(128,160,(g,w,h)=>{g.fillStyle='#f4efe2';g.fillRect(0,0,w,h);g.fillStyle='#c9a24a';g.fillRect(0,0,w,40);g.fillStyle='#555';
  for(let r=0;r<6;r++)for(let c=0;c<7;c++)g.fillRect(8+c*16,52+r*17,9,7);});
const texClock=canvasTex(128,128,(g,w)=>{g.fillStyle='#f4f2ee';g.fillRect(0,0,w,w);g.fillStyle='#c77fb8';for(let i=0;i<6;i++){g.beginPath();g.arc(20+i*9,18+(i%2)*8,7,0,7);g.fill();}
  g.fillStyle='#222';g.font='bold 16px sans-serif';g.textAlign='center';for(let i=1;i<=12;i++){const a=i/12*Math.PI*2;g.fillText(i,64+Math.sin(a)*46,70-Math.cos(a)*46);}
  g.strokeStyle='#222';g.lineWidth=4;g.beginPath();g.moveTo(64,64);g.lineTo(64,32);g.moveTo(64,64);g.lineTo(88,72);g.stroke();});

// a wall: flat plane facing dir ('+x','-x','+z','-z' = the side the room is on) at coordinate c, from a0 to a1 along the other axis.
// holes are [h0,h1,y0,y1] in world coordinates along the wall.
function wall(dir,c,a0,a1,mat,holes){const w=a1-a0,hs=(holes||[]).map(([h0,h1,y0,y1])=>(dir==='+z'||dir==='-x')?[h0-a0,y0,h1-a0,y1]:[a1-h1,y0,a1-h0,y1]);
  const g=wallGeo(w,RH,hs);
  if(dir==='+z')return add(g,mat,a0,0,c,{noCast:true});
  if(dir==='-z')return add(g,mat,a1,0,c,{ry:Math.PI,noCast:true});
  if(dir==='+x')return add(g,mat,c,0,a1,{ry:Math.PI/2,noCast:true});
  return add(g,mat,c,0,a0,{ry:-Math.PI/2,noCast:true});}
// solid wall slab between c0..c1 (thickness axis) and a0..a1, with holes [h0,h1,y0,y1]
function slab(ax,c0,c1,a0,a1,holes){const S=(p0,p1,y0,y1)=>ax==='x'?solid(c0,c1,y0,y1,p0,p1):solid(p0,p1,y0,y1,c0,c1);
  let p=a0;for(const [h0,h1,y0,y1] of (holes||[]).slice().sort((a,b)=>a[0]-b[0])){if(h0>p)S(p,h0,0,RH);if(y0>0)S(h0,h1,0,y0);if(y1<RH)S(h0,h1,y1,RH);p=h1;}
  if(a1>p)S(p,a1,0,RH);}
// doorway through a wall: jambs + casings on both faces + an open leaf standing in the room on side `leafSide` (+1/-1 along the thickness axis), hinged at `hinge` end
function doorway(ax,c0,c1,h0,h1,mat,top,leaf){top=top||2.05;
  const B=(a0,a1,y0,y1,t0,t1,m,o)=>ax==='x'?box(t0,t1,y0,y1,a0,a1,m,o):box(a0,a1,y0,y1,t0,t1,m,o);
  B(h0-0.02,h0,0,top+0.02,c0,c1,mat,{solid:false});B(h1,h1+0.02,0,top+0.02,c0,c1,mat,{solid:false});B(h0-0.02,h1+0.02,top,top+0.02,c0,c1,mat,{solid:false});
  for(const t of [c0-0.015,c1]){B(h0-0.07,h0,0,top+0.07,t,t+0.015,mat,{noCast:true});B(h1,h1+0.07,0,top+0.07,t,t+0.015,mat,{noCast:true});B(h0-0.07,h1+0.07,top,top+0.07,t,t+0.015,mat,{noCast:true});}
  if(!leaf)return;
  const lw=h1-h0-0.04,t=leaf.side>0?c1+0.02:c0-0.02,a=leaf.hinge>0?h1-0.03:h0+0.03;
  const l=B(Math.min(a,a+0.04*-leaf.hinge),Math.max(a,a+0.04*-leaf.hinge),0.01,top-0.01,Math.min(t,t+lw*leaf.side),Math.max(t,t+lw*leaf.side),mat);
  return {a,t,lw};}
function winFrame(x0,y0,x1,y1,zg,dir,mul,ax){ // white PVC frame; zg = glass plane, dir = +1 if the room is at larger coordinate
  const f0=zg-0.03*dir,f1=zg+0.04*dir,a=Math.min(f0,f1),b=Math.max(f0,f1),fw=0.06;
  const B=(p0,p1,q0,q1)=>ax==='x'?box(a,b,q0,q1,p0,p1,M.pvc):box(p0,p1,q0,q1,a,b,M.pvc);
  B(x0,x1,y0,y0+fw);B(x0,x1,y1-fw,y1);B(x0,x0+fw,y0,y1);B(x1-fw,x1,y0,y1);
  for(const m of mul)B(m-0.035,m+0.035,y0,y1);
  if(ax==='x')add(new THREE.PlaneGeometry(x1-x0,y1-y0),M.glass,zg,(y0+y1)/2,(x0+x1)/2,{ry:Math.PI/2,noCast:true});
  else add(new THREE.PlaneGeometry(x1-x0,y1-y0),M.glass,(x0+x1)/2,(y0+y1)/2,zg,{noCast:true});}
// two-level ceiling: white band (box frame) around a glossy middle; downlights in the band
function ceilBand(R,C,by,spotMat,step){const [x0,x1,z0,z1]=R,[cx0,cx1,cz0,cz1]=C;
  const T=RH-0.004;box(x0,x1,by,T,z0,cz0,M.ceilWhite,{noCast:true,solid:false});box(x0,x1,by,T,cz1,z1,M.ceilWhite,{noCast:true,solid:false});
  box(x0,cx0,by,T,cz0,cz1,M.ceilWhite,{noCast:true,solid:false});box(cx1,x1,by,T,cz0,cz1,M.ceilWhite,{noCast:true,solid:false});
  solid(x0,x1,by,RH,z0,cz0);solid(x0,x1,by,RH,cz1,z1);solid(x0,cx0,by,RH,cz0,cz1);solid(cx1,x1,by,RH,cz0,cz1);
  const sp=[];for(let x=x0+0.5;x<x1-0.3;x+=step)sp.push([x,(z0+cz0)/2],[x,(cz1+z1)/2]);for(let z=cz0+0.5;z<cz1-0.3;z+=step)sp.push([(x0+cx0)/2,z],[(cx1+x1)/2,z]);
  for(const [x,z] of sp){add(new THREE.CylinderGeometry(0.035,0.035,0.01,12),spotMat,x,by-0.004,z,{noCast:true,noBake:true});
    emit({p:[x-0.035,by-0.013,z-0.035],u:[0.07,0,0],v:[0,0,0.07],n:[0,-1,0],col:[300,270,215],g:1,range:3.4,zone:[x0-0.3,x1+0.3,z0-0.3,z1+0.3]});}}

  /* ================= bedroom and corridor ================= */
  {
  // floor (also under the door threshold)
  const fl=add(new THREE.PlaneGeometry(RW,RD+0.15),M.floor,RW/2,0,(RD+0.15)/2,{rx:-Math.PI/2,noCast:true});
  // walls: wallpaper from the photos
  add(wallGeo(RW,RH,[WIN]),M.oboi,0,0,0,{noCast:true});                                         // north, window
  add(wallGeo(RW,RH,[[RW-DOOR[1],0,RW-DOOR[0],DOOR[2]]]),M.oboi,RW,0,RD,{ry:Math.PI,noCast:true}); // south, door
  add(wallGeo(RD,RH),M.oboi,0,0,RD,{ry:Math.PI/2,noCast:true});                                    // west
  add(wallGeo(RD,RH),M.oboi,RW,0,0,{ry:-Math.PI/2,noCast:true});                                   // east
  // wall solids (20 cm thick, outside the room)
  solid(-0.3,0,0,RH,-0.5,4.2);solid(RW,RW+0.3,0,RH,-0.5,4.15);
  solid(0,WIN[0],0,RH,-0.5,0);solid(WIN[2],RW,0,RH,-0.5,0);solid(WIN[0],WIN[2],0,WIN[1],-0.5,0);solid(WIN[0],WIN[2],WIN[3],RH,-0.5,0);
  solid(0,DOOR[0],0,RH,RD,HALL[2]);solid(DOOR[1],4.8,0,RH,RD,HALL[2]);solid(DOOR[0],DOOR[1],DOOR[2],RH,RD,HALL[2]);
  // baseboards
  const pb=0.06,pt=0.015;
  box(0,RW,0,pb,0,pt,M.plinth);box(0,pt,0,pb,0,RD,M.plinth);box(RW-pt,RW,0,pb,0,RD,M.plinth);
  box(1.45,DOOR[0]-0.07,0,pb,RD-pt,RD,M.plinth);box(DOOR[1]+0.07,RW,0,pb,RD-pt,RD,M.plinth);
  // ceiling edge: thin white strip like in the photos
  const ce=0.02;box(0,RW,RH-ce,RH,0,0.01,M.ceilWhite,{noCast:true});box(0,RW,RH-ce,RH,RD-0.01,RD,M.ceilWhite,{noCast:true});
  box(0,0.01,RH-ce,RH,0,RD,M.ceilWhite,{noCast:true});box(RW-0.01,RW,RH-ce,RH,0,RD,M.ceilWhite,{noCast:true});

  /* window: white PVC frame in a 12 cm reveal, two panes, sill, green roller blind, night outside */
  const [wx0,wy0,wx1,wy1]=WIN,rv=0.12;
  box(wx0,wx0+0.005,wy0,wy1,-rv,0,M.white,{solid:false,noCast:true});box(wx1-0.005,wx1,wy0,wy1,-rv,0,M.white,{solid:false,noCast:true});
  box(wx0,wx1,wy1-0.005,wy1,-rv,0,M.white,{solid:false,noCast:true});
  const fz0=-rv-0.06,fz1=-rv+0.01,fw=0.06;
  box(wx0,wx1,wy0,wy0+fw,fz0,fz1,M.pvc);box(wx0,wx1,wy1-fw,wy1,fz0,fz1,M.pvc);
  box(wx0,wx0+fw,wy0,wy1,fz0,fz1,M.pvc);box(wx1-fw,wx1,wy0,wy1,fz0,fz1,M.pvc);
  box((wx0+wx1)/2-0.04,(wx0+wx1)/2+0.04,wy0,wy1,fz0,fz1+0.01,M.pvc);
  for(const hx of [(wx0+wx1)/2-0.06,(wx0+wx1)/2+0.06])box(hx-0.01,hx+0.01,1.45,1.6,fz1+0.01,fz1+0.04,M.pvc,{solid:false});
  add(new THREE.PlaneGeometry(wx1-wx0,wy1-wy0),M.glass,(wx0+wx1)/2,(wy0+wy1)/2,-rv-0.03,{noCast:true});
  solid(wx0,wx1,wy0,wy1,-0.5,-rv-0.02);
  add(new THREE.PlaneGeometry(3,2.2),PAUK_M.outside,(wx0+wx1)/2,1.5,-1.2,{noCast:true});
  box(wx0-0.08,wx1+0.08,wy0-0.03,wy0,-rv-0.02,0.16,M.pvc);                       // sill
  box(0.95,1.3,wy0,wy0+0.018,-0.1,0.12,M.black);                                  // closed laptop on the sill
  add(new THREE.CylinderGeometry(0.02,0.022,0.12,14),M.blue,1.62,wy0+0.06,0.06); solid(1.6,1.64,wy0,wy0+0.12,0.04,0.08);
  box(1.75,1.92,wy0,wy0+0.03,-0.02,0.1,M.darkgrey);
  box(wx0-0.02,wx1+0.02,wy1,wy1+0.08,0,0.07,M.blind);                             // blind cassette
  add(new THREE.PlaneGeometry(wx1-wx0-0.04,0.38),M.blind,(wx0+wx1)/2,wy1-0.19,0.035,{noCast:true});
  box(wx0+0.02,wx1-0.02,wy1-0.4,wy1-0.38,0.025,0.045,M.blind);solid(wx0,wx1,wy1-0.4,wy1,0.025,0.045);

  /* TV on a white stool by the west wall */
  box(0.06,0.5,0.42,0.45,0.5,1.0,M.white);
  box(0.06,0.5,0,0.42,0.5,0.52,M.white);box(0.06,0.5,0,0.42,0.98,1.0,M.white);
  box(0.06,0.5,0.15,0.17,0.52,0.98,M.white);                                       // lower shelf
  box(0.18,0.36,0.45,0.47,0.62,0.88,M.black);box(0.255,0.285,0.47,0.53,0.72,0.78,M.black);
  box(0.24,0.29,0.52,0.92,0.44,1.06,M.black);
  add(new THREE.PlaneGeometry(0.58,0.36),M.tv,0.2915,0.72,0.75,{ry:Math.PI/2,noCast:true});
  /* bed along the east wall: frame on short legs (a cave below), mattress, blanket, pillows, duvet */
  const bx0=1.35,bz0=0.55,bz1=2.65;
  for(const [lx,lz] of [[bx0+0.05,bz0+0.05],[RW-0.07,bz0+0.05],[bx0+0.05,bz1-0.05],[RW-0.07,bz1-0.05]])box(lx-0.03,lx+0.03,0,0.1,lz-0.03,lz+0.03,M.wood);
  box(bx0,RW,0.1,0.28,bz0,bz1,M.wood);
  box(bx0+0.02,RW,0.28,0.43,bz0+0.02,bz1-0.02,M.sheet,{solid:false});solid(bx0,RW,0.28,0.48,bz0,bz1);
  const blanket=softGeo(1.15,RW,1.05,2.85,56,(x,z)=>{
    const ins=x>bx0&&z<bz1, d=Math.max(bx0-x,z-bz1,0);
    const top=0.46+0.015*Math.sin(x*9)*Math.cos(z*7)+bump(x,z,1.8,1.4,0.25,0.04)+bump(x,z,2.4,2.2,0.3,0.03);
    return ins?top:Math.max(0.12,top-d*5);});
  add(blanket,M.fleece,0,0,0);
  for(const px of [1.75,2.5])add(new THREE.SphereGeometry(0.5,24,14),M.pillow,px,0.5,0.8,{}).scale.set(0.34,0.12,0.2);
  solid(1.45,2.9,0.43,0.6,0.62,0.98);
  const duvet=softGeo(2.05,RW,0.95,1.75,40,(x,z)=>0.45+bump(x,z,2.55,1.3,0.3,0.16)+bump(x,z,2.8,1.15,0.2,0.08)+0.02*Math.sin(x*14+z*9));
  add(duvet,std({map:photo('h_duvet'),roughness:.85,side:THREE.DoubleSide}),0,0,0);
  solid(2.25,2.85,0.45,0.58,1.05,1.55);
  // things on the bed: toy synthesizer, badminton racket, neck pillow
  box(1.8,2.32,0.47,0.51,1.62,1.78,M.synth);
  const rk=grp(1.95,0.485,2.05,0,0.7);
  add(new THREE.TorusGeometry(0.1,0.008,8,32),M.blue,0,0,0,{rx:Math.PI/2,par:rk}).scale.set(1,1.35,1);
  add(new THREE.CylinderGeometry(0.012,0.012,0.3,8),M.blue,0,0,0.28,{rx:Math.PI/2,par:rk});
  const np=add(new THREE.TorusGeometry(0.1,0.05,12,28),M.black,2.45,0.52,1.85,{rx:Math.PI/2});np.scale.set(1,1.15,0.9);
  add(new THREE.CircleGeometry(0.06,20),M.teal,2.45,0.567,1.85,{rx:-Math.PI/2,noCast:true});solid(2.33,2.57,0.47,0.57,1.72,1.98);
  /* white nightstand in the north-east corner */
  box(2.55,2.97,0.42,0.45,0.08,0.5,M.white);
  for(const [lx,lz] of [[2.58,0.11],[2.94,0.11],[2.58,0.47],[2.94,0.47]])box(lx-0.02,lx+0.02,0,0.42,lz-0.02,lz+0.02,M.white);
  add(new THREE.CylinderGeometry(0.025,0.025,0.1,12),M.red,2.7,0.5,0.25);solid(2.67,2.73,0.45,0.55,0.22,0.28);
  /* table with the laptop by the east wall, near the door */
  const ts=new THREE.Shape(),tw=0.75,td=0.7,tr=0.14;
  ts.moveTo(-tw/2+tr,-td/2);ts.lineTo(tw/2-tr,-td/2);ts.quadraticCurveTo(tw/2,-td/2,tw/2,-td/2+tr);ts.lineTo(tw/2,td/2-tr);ts.quadraticCurveTo(tw/2,td/2,tw/2-tr,td/2);
  ts.lineTo(-tw/2+tr,td/2);ts.quadraticCurveTo(-tw/2,td/2,-tw/2,td/2-tr);ts.lineTo(-tw/2,-td/2+tr);ts.quadraticCurveTo(-tw/2,-td/2,-tw/2+tr,-td/2);
  const tgeo=new THREE.ExtrudeGeometry(ts,{depth:0.025,bevelEnabled:true,bevelThickness:0.006,bevelSize:0.006,bevelSegments:2,curveSegments:8});
  tgeo.rotateX(-Math.PI/2);
  const tx=2.6,tz=3.08;add(tgeo,M.wood,tx,0.7,tz);solid(tx-tw/2,tx+tw/2,0.7,0.731,tz-td/2,tz+td/2);
  for(const [lx,lz] of [[-1,-1],[1,-1],[-1,1],[1,1]])box(tx+lx*(tw/2-0.08)-0.02,tx+lx*(tw/2-0.08)+0.02,0,0.7,tz+lz*(td/2-0.08)-0.02,tz+lz*(td/2-0.08)+0.02,M.wood);
  box(2.42,2.78,0.731,0.748,2.98,3.22,M.darkgrey);
  add(new THREE.PlaneGeometry(0.33,0.2),M.keys,2.6,0.7485,3.09,{rx:-Math.PI/2,noCast:true});
  const sc=grp(2.6,0.748,3.22,0.28,0);
  add(new THREE.BoxGeometry(0.36,0.24,0.008),M.darkgrey,0,0.12,0.004,{par:sc});
  add(new THREE.PlaneGeometry(0.33,0.21),M.lapScreen,0,0.122,-0.0005,{ry:Math.PI,par:sc,noCast:true});
  solid(2.42,2.78,0.748,0.98,3.2,3.32);
  box(2.32,2.38,0.731,0.732,2.85,2.93,M.frameW,{solid:false,noCast:true});       // playing card
  add(new THREE.CylinderGeometry(0.012,0.014,0.07,10),M.white,2.88,0.766,2.9);solid(2.87,2.89,0.73,0.8,2.89,2.91);
  /* children's drawings on the east wall (cut out of the photos) */
  box(RW-0.03,RW,1.57,2.13,2.05,2.45,M.gold);
  add(new THREE.PlaneGeometry(0.34,0.48),pic('hands'),RW-0.0305,1.85,2.25,{ry:-Math.PI/2,noCast:true});
  box(RW-0.025,RW,1.04,1.46,2.11,2.39,M.frameW);
  add(new THREE.PlaneGeometry(0.24,0.34),pic('sun'),RW-0.0255,1.25,2.25,{ry:-Math.PI/2,noCast:true});
  add(new THREE.PlaneGeometry(0.15,0.16),pic('blue'),RW-0.002,1.86,1.72,{ry:-Math.PI/2,noCast:true});
  /* wardrobe in the south-west corner: sliding door + open shelves */
  const wz0=3.4,wtop=2.5;
  box(0,1.45,wtop-0.03,wtop,wz0,RD,M.beige);box(0,1.45,0,0.06,wz0,RD,M.beige);
  box(1.43,1.45,0,wtop,wz0,RD,M.beige);
  box(0,0.85,0.06,wtop-0.03,wz0,wz0+0.025,M.beige);solid(0,0.85,0,wtop,wz0,RD);
  box(0,0.02,0.06,wtop-0.03,wz0-0.01,wz0+0.03,M.alu,{solid:false});box(0.84,0.87,0.06,wtop-0.03,wz0-0.012,wz0+0.03,M.alu,{solid:false});
  for(let i=0;i<4;i++)add(new THREE.CylinderGeometry(0.008,0.008,0.03,8),M.alu,0.2+i*0.13,1.3,wz0-0.012,{rx:Math.PI/2});
  for(const sy of [0.55,0.95,1.38,1.8,2.2])box(0.87,1.43,sy-0.02,sy,wz0+0.02,RD,M.beige);
  // shelf contents: headphones, a box, a bag, a mouse; a checked shirt hanging low
  const hp=add(new THREE.TorusGeometry(0.08,0.012,8,24,Math.PI),M.black,1.0,0.97,3.72,{ry:0.3});
  add(new THREE.CylinderGeometry(0.035,0.035,0.03,14),M.black,0.92,1.0,3.72,{rz:Math.PI/2});add(new THREE.CylinderGeometry(0.035,0.035,0.03,14),M.black,1.08,1.0,3.72,{rz:Math.PI/2});
  solid(0.88,1.12,0.95,1.06,3.67,3.77);
  box(1.17,1.35,0.95,1.06,3.55,3.75,M.frameW);
  box(1.0,1.3,1.38,1.43,3.6,3.78,M.black);
  box(1.2,1.26,1.8,1.82,3.6,3.66,M.darkgrey);
  add(new THREE.PlaneGeometry(0.3,0.5),M.plaid,1.05,0.3,3.44,{noCast:true});solid(0.9,1.2,0.06,0.55,3.43,3.46);
  /* doorway: wooden jambs and casing, corridor behind it */
  const [dx0,dx1,dtop]=DOOR;
  box(dx0-0.02,dx0,0,dtop+0.02,RD,HALL[2],M.wood,{solid:false});box(dx1,dx1+0.02,0,dtop+0.02,RD,HALL[2],M.wood,{solid:false});
  box(dx0-0.02,dx1+0.02,dtop,dtop+0.02,RD,HALL[2],M.wood,{solid:false});
  box(dx0-0.07,dx0,0,dtop+0.07,RD-0.015,RD,M.wood,{noCast:true});box(dx1,dx1+0.07,0,dtop+0.07,RD-0.015,RD,M.wood,{noCast:true});
  box(dx0-0.07,dx1+0.07,dtop,dtop+0.07,RD-0.015,RD,M.wood,{noCast:true});
  const [hx0,hx1,hz0,hz1]=HALL,hw=hx1-hx0,hd=hz1-hz0;
  add(new THREE.PlaneGeometry(hw,hd),M.hallFloor,(hx0+hx1)/2,0,(hz0+hz1)/2,{rx:-Math.PI/2,noCast:true});
  add(new THREE.PlaneGeometry(hw,hd),std({color:0xf2f2ef,roughness:.6}),(hx0+hx1)/2,RH,(hz0+hz1)/2,{rx:Math.PI/2,noCast:true});
  wall('+x',hx0,hz0,hz1,M.hallWallF);
  // east wall = the children's room wall; its door (KD) is open, the leaf stands along the corridor wall
  const KD=[6.3,7.1,2.05],ex=hx1-0.01;
  wall('-x',ex,hz0,hz1,M.hallWallF,[[KD[0],KD[1],0,KD[2]]]);
  add(new THREE.PlaneGeometry(0.33,KD[1]-KD[0]),M.hallFloor,hx1+0.145,0.0006,(KD[0]+KD[1])/2,{rx:-Math.PI/2,noCast:true,lm:true});
  for(const [z0,z1,y0,y1] of [[KD[0]-0.075,KD[0],0,KD[2]+0.075],[KD[1],KD[1]+0.075,0,KD[2]+0.075],[KD[0],KD[1],KD[2],KD[2]+0.075]])box(ex-0.014,ex,y0,y1,z0,z1,PAUK_M.door,{solid:false,r:0.004});
  box(ex-0.05,ex-0.012,0.012,KD[2]-0.01,KD[0]-0.82,KD[0]-0.02,PAUK_M.door,{r:0.003});
  for(const [y0,y1] of [[0.18,0.95],[1.08,1.9]])for(const [a0,a1,b0,b1] of [[y0,y0+0.035,KD[0]-0.7,KD[0]-0.14],[y1-0.035,y1,KD[0]-0.7,KD[0]-0.14],[y0,y1,KD[0]-0.7,KD[0]-0.665],[y0,y1,KD[0]-0.175,KD[0]-0.14]])box(ex-0.058,ex-0.05,a0,a1,b0,b1,PAUK_M.door,{solid:false,r:0.003});
  add(new THREE.CylinderGeometry(0.008,0.008,0.12,10),M.alu,ex-0.085,1.0,KD[0]-0.69,{rx:Math.PI/2});add(new THREE.CylinderGeometry(0.008,0.008,0.04,10),M.alu,ex-0.068,1.0,KD[0]-0.74,{rz:Math.PI/2});
  add(wallGeo(hw,RH,[[dx0-hx0,0,dx1-hx0,dtop]]),M.hallWallF,hx0,0,hz0,{noCast:true});
  solid(hx0-0.2,hx0,0,RH,hz0,hz1+0.2);
  add(new THREE.PlaneGeometry(0.8,2.0),M.white,hx0+0.005,1.0,5.6,{ry:Math.PI/2,noCast:true});           // white door on the left
  box(hx0+0.005,hx0+0.04,0.95,0.98,5.3,5.4,M.alu,{solid:false});
  box(ex-0.02,ex,0,0.06,hz0,KD[0]-0.84,M.plinth);box(ex-0.02,ex,0,0.06,KD[1]+0.075,hz1,M.plinth);box(hx0,hx0+0.02,0,0.06,hz0,hz1,M.plinth);
  /* ceiling lamp: a small bright round light near the middle */
  add(new THREE.CylinderGeometry(0.11,0.12,0.02,32),M.lamp,1.5,RH-0.01,1.7,{noCast:true});
  add(new THREE.CylinderGeometry(0.06,0.06,0.02,20),M.lamp,2.8,RH-0.01,5.9,{noCast:true});
  emit({p:[1.4,RH-0.025,1.6],u:[0.2,0,0],v:[0,0,0.2],n:[0,-1,0],col:[50,45,36],g:2,zone:[-0.2,3.2,-0.2,4.3]});
  emit({p:[2.74,RH-0.025,5.84],u:[0.12,0,0],v:[0,0,0.12],n:[0,-1,0],col:[360,320,258],g:2,zone:[0.8,5.0,3.9,7.9]});
  emit({p:[WIN[0],WIN[1],-0.2],u:[WIN[2]-WIN[0],0,0],v:[0,WIN[3]-WIN[1],0],n:[0,0,1],sky:1,g:7,zone:[-0.3,4.9,-0.5,7.9]});

  }
  /* ================= living room, kitchen, front hall ================= */
  {
  const Z={
    zal:std({map:photo('h_oboi_zal',[1/1.8,1/1.55]),roughness:.8}),
    kit:std({map:photo('h_plitka_kuh',[1/1.4,1/1.6]),roughness:.5}),
    tea:std({map:photo('h_tea',[1/0.6,1/0.95]),roughness:.6}),
    marble:std({map:photo('h_mramor'),roughness:.15,metalness:.1}),
    tile:std({map:texStar,roughness:.22}),
    tile2:std({map:texStar.clone(),roughness:.25}),
    lam:std({map:texLam,roughness:.55}),
    darkwood:std({tile:0.6,color:0x2e1c15,roughness:.38,normalMap:NM('wood_n'),normalScale:ns(.5)}),
    oak:std({tile:0.6,color:0xb8732f,roughness:.42,normalMap:NM('wood_n'),normalScale:ns(.5)}),
    pine:std({map:texPine,roughness:.6}),
    sofa:std({tile:0.08,color:0x4d4d52,roughness:1,normalMap:NM('weave_n'),normalScale:ns(.9),detail:[1,40,.12,0],fuzz:[0.10,0.10,0.11,2.5]}),
    gloss:std({color:0x0c0a0a,roughness:.15,metalness:.3}),
    panel:std({color:0xd9cdc2,roughness:.6}),
    kwhite:std({tile:0.5,color:0xf0efeb,roughness:.3,normalMap:NM('paint_n'),normalScale:ns(.05),detail:[2,7,.035,.25]}),
    top:std({tile:0.5,color:0xb7b0a6,roughness:.35,detail:[2,12,.08,.3]}),
    steel:std({color:0xc4c8cc,roughness:.25,metalness:.85}),
    flex:std({color:0xc9cdd2,roughness:.35,metalness:.35}),
    green:std({color:0x86a54c,roughness:.9,side:THREE.DoubleSide}),
    beigeBlind:std({color:0xc9b8a0,roughness:.9,side:THREE.DoubleSide}),
    leather:std({tile:0.4,color:0xd8cfc0,roughness:.5,normalMap:NM('paint_n'),normalScale:ns(.35)}),
    cloth:std({map:texTable,roughness:.7}),
    tent:std({color:0xf2efe8,roughness:.9,side:THREE.DoubleSide}),
    tentTop:std({color:0xd08a45,roughness:.8,side:THREE.DoubleSide}),
    orange:std({color:0xe08a2a,roughness:.5}),
    kid:std({color:0x3f8fd8,roughness:.5}),
    yellow:std({color:0xf2d02a,roughness:.5}),
    pouf:std({tile:0.12,color:0x8d9094,roughness:1,normalMap:NM('knit_n'),normalScale:ns(.8),fuzz:[0.14,0.14,0.14,2.5]}),
    wallW:std({tile:0.6,color:0xe9e5de,roughness:.9,normalMap:NM('paint_n'),normalScale:ns(.3),detail:[2,9,.07,0]}),
    water:std({color:0x4aa0ff,roughness:.05,metalness:.1,transparent:true,opacity:.55}),
    redHose:std({color:0xb8321e,roughness:.5}),
    brass:std({color:0xc9a248,roughness:.35,metalness:.8}),
    spot:new THREE.MeshBasicMaterial({color:new THREE.Color(0xfff4e0).multiplyScalar(5)}),
    ring:new THREE.MeshBasicMaterial({color:new THREE.Color(0xf4f8ff).multiplyScalar(3)}),
    door:std({map:photo('h_dver'),roughness:.45}),
    rose:std({map:photo('h_rozy'),roughness:.5}),
    poster:std({map:photo('h_poster'),roughness:.5}),
    cal:std({map:texCal,roughness:.8}),
    clock:std({map:texClock,roughness:.6}),
  };
  const [lx0,lx1,lz0,lz1]=LIV,[kx0,kx1,kz0,kz1]=KIT,[hx0,hx1,hz0,hz1]=HAL,DT=2.05;
  const floor=(x0,x1,z0,z1,mat,tile)=>{const t=mat.map.clone();t.needsUpdate=true;t.repeat.set((x1-x0)/tile,(z1-z0)/tile);
    add(new THREE.PlaneGeometry(x1-x0,z1-z0),std({map:t,roughness:mat.roughness,detail:[2,5,.05,.3]}),(x0+x1)/2,0,(z0+z1)/2,{rx:-Math.PI/2,noCast:true,lm:true});};
  const arcs=(x0,x1,z0,z1,circles)=>add(new THREE.PlaneGeometry(x1-x0,z1-z0),std({map:arcTex(x1-x0,z1-z0,circles),transparent:true,roughness:.25,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),(x0+x1)/2,0.0004,(z0+z1)/2,{rx:-Math.PI/2,noCast:true});

  /* ===== walls between the rooms ===== */
  // corridor ↔ living room (z 7.6..7.75): doorway into the niche left of the TV wall
  wall('-z',7.6,HALL[0],HALL[1],M.hallWallF,[[CDOOR[0],CDOOR[1],0,DT]]);
  slab('z',7.6,lz0,0.4,lx0,[]);slab('z',7.6,lz0,lx0,HALL[1]+0.2,[[CDOOR[0],CDOOR[1],0,DT]]);
  slab('z',7.6,lz0,HALL[1]+0.2,lx1+0.3,[]);
  doorway('z',7.6,lz0,CDOOR[0],CDOOR[1],M.white,DT);
  // living room west wall (x 1.51..1.66): kitchen door and hall door
  slab('x',kx1,lx0,kz0-0.15,hz1+0.15,[[KDOOR[0],KDOOR[1],0,DT],[HDOOR[0],HDOOR[1],0,DT]]);
  const kd=doorway('x',kx1,lx0,KDOOR[0],KDOOR[1],Z.darkwood,DT,{side:1,hinge:1});
  box(kd.t+0.3,kd.t+0.46,0.3,1.9,kd.a-0.046,kd.a-0.045,M.glass,{solid:false,noCast:true});
  const hd=doorway('x',kx1,lx0,HDOOR[0],HDOOR[1],Z.oak,DT,{side:1,hinge:1});
  for(let r=0;r<3;r++)for(let c=0;c<2;c++)box(hd.t+0.1+c*0.3,hd.t+0.36+c*0.3,1.15+r*0.27,1.38+r*0.27,hd.a-0.046,hd.a-0.045,M.glass,{solid:false,noCast:true});
  // kitchen ↔ hall (z 11.2..11.35), solid
  slab('z',kz1,hz0,kx0-0.2,kx1+0.15,[]);
  // outer walls of the kitchen and the hall (colliders)
  slab('x',kx0-0.3,kx0,kz0-0.2,kz1,[]);slab('x',hx0-0.3,hx0,hz0,hz1+0.2,[]);slab('z',kz0-0.3,kz0,kx0-0.3,HALL[0],[]);
  slab('z',kz0-0.15,kz0,HALL[0],kx1+0.15,[]);

  /* ===== living room ===== */
  floor(lx0,lx1,lz0,lz1,Z.tile,0.45);
  floor(CDOOR[0],CDOOR[1],7.6,lz0,Z.tile,0.45);floor(kx1,lx0,KDOOR[0],KDOOR[1],Z.tile,0.45);floor(kx1,lx0,HDOOR[0],HDOOR[1],Z.lam,1.2);
  arcs(lx0,lx1,lz0,lz1,[[3.4,2.75,2.45],[3.4,2.75,1.15]]);
  wall('+z',lz0,lx0,lx1,Z.zal,[[CDOOR[0],CDOOR[1],0,DT]]);
  wall('+x',lx0,lz0,lz1,Z.zal,[[KDOOR[0],KDOOR[1],0,DT],[HDOOR[0],HDOOR[1],0,DT]]);
  wall('-z',lz1,lx0,lx1,Z.zal);
  const LW=[8.75,0.55,11.15,2.3];  // east window: z0,y0,z1,y1 (three sashes)
  wall('-x',lx1,lz0,lz1,Z.zal,[[LW[0],LW[2],LW[1],LW[3]]]);
  slab('z',lz1,lz1+0.3,lx0-0.2,lx1+0.3,[]);slab('x',lx1,lx1+0.4,lz0-0.2,lz1+0.2,[[LW[0],LW[2],LW[1],LW[3]]]);solid(lx1+0.12,lx1+0.4,LW[1],LW[3],LW[0],LW[2]);
  winFrame(LW[0],LW[1],LW[2],LW[3],lx1+0.12,-1,[LW[0]+0.8,LW[0]+1.6],'x');
  emit({p:[lx1+0.2,LW[1],LW[0]],u:[0,0,LW[2]-LW[0]],v:[0,LW[3]-LW[1],0],n:[-1,0,0],sky:1,g:7,zone:[-3,9.3,4.0,13.7]});
  for(const z of [LW[0],LW[2]])box(lx1,lx1+0.12,LW[1],LW[3],z-0.005,z+0.005,M.white,{solid:false,noCast:true});
  box(lx1,lx1+0.12,LW[3]-0.005,LW[3],LW[0],LW[2],M.white,{solid:false,noCast:true});
  add(new THREE.PlaneGeometry(4.2,2.6),PAUK_M.outside,lx1+1.3,1.4,(LW[0]+LW[2])/2,{ry:-Math.PI/2,noCast:true});
  box(lx1-0.15,lx1+0.12,LW[1]-0.03,LW[1],LW[0]-0.08,LW[2]+0.08,M.pvc);
  // fairy lights outside the window glass (seen in the panorama): little coloured dots
  const fairy=['#ff5050','#50ff70','#5090ff','#ffd040'].map(c=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(4)}));
  for(let i=0;i<40;i++){const z=LW[0]+0.1+((i*0.618)%1)*(LW[2]-LW[0]-0.2),y=1.6+((i*0.377)%1)*0.6;
    add(new THREE.SphereGeometry(0.012,6,4),fairy[i%4],lx1+0.2,y,z,{noCast:true,noBake:true});}
  // the niche: TV wall juts out of the north wall from x 2.96 to 6.36
  const [tb0,tb1,tbz]=TVBOX;
  solid(tb0,tb1,0,RH,lz0,tbz);wall('+z',tbz,tb0,tb1,Z.zal);wall('-x',tb0,lz0,tbz,Z.zal);wall('+x',tb1,lz0,tbz,Z.zal);
  box(4.62,5.62,0,2.35,tbz,tbz+0.03,Z.panel,{noCast:true});   // beige panel behind the TV
  box(4.55,5.95,1.18,1.98,tbz+0.03,tbz+0.09,Z.gloss);
  add(new THREE.PlaneGeometry(1.36,0.76),M.tv,5.25,1.58,tbz+0.092,{noCast:true});
  box(4.95,5.0,1.98,2.45,tbz+0.03,tbz+0.06,M.black,{solid:false});box(4.95,5.9,2.4,2.45,tbz+0.03,tbz+0.06,M.black,{solid:false});box(5.85,5.9,2.0,2.45,tbz+0.03,tbz+0.06,M.black,{solid:false});
  for(let x=5.05;x<5.85;x+=0.13)add(new THREE.SphereGeometry(0.018,6,4),fairy[3],x,2.32-Math.sin((x-5.05)/0.8*Math.PI)*0.06,tbz+0.07,{noCast:true});
  // long glossy black TV stand with drawers, laptop on its west end
  box(3.05,6.55,0.06,0.45,tbz,tbz+0.42,Z.gloss);box(3.05,6.55,0,0.06,tbz+0.03,tbz+0.38,M.black,{solid:false});
  for(let x=3.3;x<6.4;x+=1.05)box(x,x+0.35,0.3,0.31,tbz+0.42,tbz+0.425,M.alu,{solid:false,noCast:true});
  box(3.2,3.56,0.45,0.47,tbz+0.08,tbz+0.32,M.darkgrey);
  const ls=add(new THREE.PlaneGeometry(0.34,0.22),M.lapScreen,3.38,0.585,tbz+0.09,{noCast:true});ls.turnX(-0.2);
  box(3.2,3.56,0.47,0.7,tbz+0.06,tbz+0.08,M.darkgrey,{solid:false});
  add(new THREE.CylinderGeometry(0.035,0.035,0.25,12),Z.flex,6.0,0.575,tbz+0.2);solid(5.96,6.04,0.45,0.7,tbz+0.16,tbz+0.24);
  add(new THREE.CylinderGeometry(0.15,0.15,0.03,20),M.white,6.75,1.8,lz0+0.015,{rx:Math.PI/2});solid(6.6,6.9,1.65,1.95,lz0,lz0+0.05);
  // grey bean-bag pouf in front of the stand
  add(new THREE.SphereGeometry(0.4,16,10),Z.pouf,3.8,0.18,9.35).scale.set(1,0.48,0.9);solid(3.42,4.18,0,0.36,9.0,9.7);
  // corner sofa in the south-east corner (dark grey, rounded backs) + kids folding table
  const sofa=(x0,x1,z0,z1,back)=>{box(x0,x1,0,0.44,z0,z1,Z.sofa);
    if(back==='s')box(x0,x1,0.44,0.9,z1-0.28,z1,Z.sofa);if(back==='e')box(x1-0.28,x1,0.44,0.9,z0,z1,Z.sofa);};
  sofa(4.3,lx1,lz1-1.0,lz1,'s');sofa(lx1-1.0,lx1,11.0,lz1-1.0,'e');
  add(new THREE.CylinderGeometry(0.22,0.22,1.0,18),Z.sofa,4.3,0.46,lz1-0.5,{rx:Math.PI/2});
  add(new THREE.CylinderGeometry(0.22,0.22,1.0,18),Z.sofa,lx1-0.5,0.46,11.0,{rz:Math.PI/2});
  solid(4.1,4.5,0.44,0.67,lz1-1.0,lz1);solid(lx1-1.0,lx1,0.44,0.67,10.8,11.2);
  for(let i=0;i<7;i++)add(new THREE.SphereGeometry(0.5,16,10),Z.sofa,4.75+i*0.58,0.88,lz1-0.15,{}).scale.set(0.32,0.17,0.16);
  for(let i=0;i<3;i++)add(new THREE.SphereGeometry(0.5,16,10),Z.sofa,lx1-0.15,0.88,11.3+i*0.55,{}).scale.set(0.16,0.17,0.3);
  box(6.1,6.75,0.5,0.53,11.55,12.0,Z.kid);for(const [x,z] of [[6.13,11.58],[6.72,11.58],[6.13,11.97],[6.72,11.97]])box(x-0.01,x+0.01,0,0.5,z-0.01,z+0.01,M.alu,{solid:false});
  add(new THREE.PlaneGeometry(0.3,0.22),M.white,6.4,0.532,11.8,{rx:-Math.PI/2,rz:0.3,noCast:true});
  // poster on the south wall above the sofa
  add(new THREE.PlaneGeometry(0.33,0.47),Z.poster,6.55,1.75,lz1-0.004,{ry:Math.PI,noCast:true});
  // west wall: picture of pink roses between the doors, a microphone stand by the hall door
  add(new THREE.PlaneGeometry(0.62,0.44),Z.rose,lx0+0.012,1.75,10.4,{ry:Math.PI/2,noCast:true});box(lx0,lx0+0.01,1.51,1.99,10.07,10.73,M.frameW,{solid:false,noCast:true});
  add(new THREE.CylinderGeometry(0.012,0.012,1.6,8),M.black,2.15,0.8,11.65);solid(2.12,2.18,0,1.6,11.62,11.68);
  add(new THREE.TorusGeometry(0.2,0.008,6,24),M.black,2.15,1.55,11.65,{rx:Math.PI/2});
  // teepee by the hall door and a trampoline with a handle bar
  const tp=[2.8,12.65];
  add(new THREE.CylinderGeometry(0.33,0.55,0.95,16,1,true,0.6,5.3),Z.tent,tp[0],0.475,tp[1],{});
  add(new THREE.ConeGeometry(0.62,0.6,16,1,true),Z.tentTop,tp[0],1.2,tp[1]);solid(tp[0]-0.4,tp[0]+0.4,0.92,1.45,tp[1]-0.4,tp[1]+0.4);
  const tr=[3.6,11.95];
  add(new THREE.CylinderGeometry(0.5,0.5,0.015,6),M.black,tr[0],0.3,tr[1]);
  add(new THREE.CylinderGeometry(0.56,0.56,0.02,6,1,true),Z.orange,tr[0],0.3,tr[1]);solid(tr[0]-0.5,tr[0]+0.5,0.28,0.32,tr[1]-0.45,tr[1]+0.45);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;add(new THREE.CylinderGeometry(0.012,0.012,0.3,6),M.black,tr[0]+Math.cos(a)*0.52,0.15,tr[1]+Math.sin(a)*0.52);}
  add(new THREE.CylinderGeometry(0.015,0.015,0.9,6),M.black,tr[0]+0.42,0.75,tr[1]-0.2,{rz:-0.2});add(new THREE.CylinderGeometry(0.015,0.015,0.4,6),M.black,tr[0]+0.33,1.18,tr[1]-0.2,{rx:Math.PI/2});
  // a few toys on the floor
  add(new THREE.TorusGeometry(0.12,0.02,8,20),std({color:0x9a50d0,roughness:.5}),4.6,0.02,10.6,{rx:Math.PI/2});
  box(lx0,lx1,0,0.06,lz1-0.015,lz1,M.plinth,{noCast:true});box(lx1-0.015,lx1,0,0.06,lz0,lz1,M.plinth,{noCast:true});
  // ceiling: white band with downlights, glossy brown middle (scene plane, see buildCeiling) and a looped LED chandelier
  ceilBand(LIV,LIVC,2.45,Z.spot,1.0);
  const cx=(LIVC[0]+LIVC[1])/2,cz=(LIVC[2]+LIVC[3])/2;
  for(const [dx,dz,r,s] of [[0,0,0.32,1],[0.45,0.3,0.24,0.8],[-0.42,-0.28,0.24,0.8],[0.35,-0.4,0.2,0.7],[-0.38,0.38,0.2,0.7]]){
    const m=add(new THREE.TorusGeometry(r,0.018,6,4),Z.ring,cx+dx,RH-0.12,cz+dz,{rx:Math.PI/2,noCast:true});m.turnZ(Math.PI/4);
    add(new THREE.CylinderGeometry(0.004,0.004,0.1,4),M.alu,cx+dx,RH-0.06,cz+dz,{noCast:true});}

  emit({p:[cx-0.5,RH-0.15,cz-0.5],u:[1,0,0],v:[0,0,1],n:[0,-1,0],col:[15,15,15.5],g:3,zone:[lx0-0.4,lx1+0.3,lz0-0.3,lz1+0.3]});
  /* ===== kitchen ===== */
  floor(kx0,kx1,kz0,kz1,Z.tile2,0.45);
  arcs(kx0,kx1,kz0,kz1,[[2.6,1.8,1.7]]);
  wall('+z',kz0,kx0,kx1,Z.tea);
  const KW=[9.3,0.9,10.5,2.3];   // west window: z0,y0,z1,y1
  wall('+x',kx0,kz0,kz1,Z.kit,[[KW[0],KW[2],KW[1],KW[3]]]);
  wall('-z',kz1,kx0,kx1,Z.kit);
  wall('-x',kx1,kz0,kz1,Z.kit,[[KDOOR[0],KDOOR[1],0,DT]]);
  solid(kx0-0.3,kx0-0.12,KW[1],KW[3],KW[0],KW[2]);
  winFrame(KW[0],KW[1],KW[2],KW[3],kx0-0.12,1,[(KW[0]+KW[2])/2],'x');
  emit({p:[kx0-0.2,KW[1],KW[0]],u:[0,0,KW[2]-KW[0]],v:[0,KW[3]-KW[1],0],n:[1,0,0],sky:1,g:7,zone:[-2.8,9.3,7.5,11.5]});
  for(const z of [KW[0],KW[2]])box(kx0-0.12,kx0,KW[1],KW[3],z-0.005,z+0.005,M.white,{solid:false,noCast:true});
  box(kx0-0.12,kx0,KW[3]-0.005,KW[3],KW[0],KW[2],M.white,{solid:false,noCast:true});
  add(new THREE.PlaneGeometry(3,2.4),PAUK_M.outside,kx0-1.2,1.5,(KW[0]+KW[2])/2,{ry:Math.PI/2,noCast:true});
  for(const [a,b] of [[KW[0]+0.05,(KW[0]+KW[2])/2-0.03],[(KW[0]+KW[2])/2+0.03,KW[2]-0.05]])add(new THREE.PlaneGeometry(b-a,0.42),Z.green,kx0-0.08,KW[3]-0.27,(a+b)/2,{ry:Math.PI/2,noCast:true});
  box(kx0-0.12,kx0+0.2,KW[1]-0.03,KW[1],KW[0]-0.08,KW[2]+0.08,M.pvc);
  add(new THREE.CylinderGeometry(0.1,0.1,0.03,16),M.white,kx0+0.1,KW[1]+0.015,10.0);
  box(kx0+0.04,kx0+0.16,KW[1],KW[1]+0.04,9.5,9.7,M.darkgrey);
  // kitchen run along the south wall (shared with the hall): tall oven column at the window, base units, sink, gas hob, hood, wall units, marble backsplash
  const c0=kz1-0.6,rx0=kx0+0.6,rx1=0.85;
  box(kx0,kx0+0.6,0,2.2,c0,kz1,Z.kwhite);
  box(kx0+0.04,kx0+0.56,0.95,1.5,c0-0.01,c0,Z.gloss,{solid:false,noCast:true});box(kx0+0.08,kx0+0.52,1.42,1.46,c0-0.02,c0-0.01,Z.steel,{solid:false,noCast:true});
  box(kx0+0.05,kx0+0.55,1.55,1.85,c0-0.06,c0,M.white,{solid:false});box(kx0+0.08,kx0+0.4,1.6,1.8,c0-0.07,c0-0.06,Z.gloss,{solid:false,noCast:true});
  box(rx0,rx1,0.1,0.86,c0,kz1,Z.kwhite);box(rx0,rx1,0,0.1,c0+0.05,kz1,M.black,{solid:false});box(rx0,rx1,0.86,0.9,c0-0.03,kz1,Z.top);
  for(let x=rx0+0.03;x<rx1-0.2;x+=0.5){box(x,x+0.46,0.12,0.84,c0-0.005,c0,Z.kwhite,{solid:false});box(x+0.15,x+0.3,0.75,0.76,c0-0.015,c0-0.005,M.alu,{solid:false,noCast:true});}
  box(rx0,rx1,1.5,2.2,kz1-0.35,kz1,Z.kwhite);
  for(let x=rx0;x<rx1-0.1;x+=0.5)box(x+0.01,x+0.49,1.52,2.18,kz1-0.352,kz1-0.35,Z.kwhite,{solid:false,noCast:true});
  box(-1.15,-0.55,1.42,1.5,kz1-0.5,kz1,Z.steel);   // hood
  add(new THREE.PlaneGeometry(rx1-rx0,0.6),Z.marble,(rx0+rx1)/2,1.2,kz1-0.002,{ry:Math.PI,noCast:true});
  add(new THREE.PlaneGeometry(0.55,0.5),M.darkgrey,-0.85,0.902,kz1-0.3,{rx:-Math.PI/2,noCast:true});
  for(const [x,z] of [[-1.0,0.18],[-0.7,0.18],[-1.0,0.42],[-0.7,0.42]])add(new THREE.CylinderGeometry(0.04,0.04,0.014,12),M.black,x,0.908,kz1-z);
  box(-0.95,-0.65,0.9,0.92,kz1-0.42,kz1-0.15,M.black);add(new THREE.CylinderGeometry(0.13,0.12,0.08,16),M.black,-0.8,0.96,kz1-0.3);   // frying pan
  add(new THREE.PlaneGeometry(0.45,0.4),Z.steel,0.25,0.902,kz1-0.3,{rx:-Math.PI/2,noCast:true});   // sink
  add(new THREE.CylinderGeometry(0.012,0.012,0.3,8),Z.steel,0.25,1.05,kz1-0.06);add(new THREE.CylinderGeometry(0.01,0.01,0.2,8),Z.steel,0.25,1.2,kz1-0.15,{rx:Math.PI/2});
  add(new THREE.CylinderGeometry(0.07,0.08,0.22,14),M.glass,-0.25,1.01,kz1-0.2);solid(-0.33,-0.17,0.9,1.12,kz1-0.28,kz1-0.12);   // kettle
  add(new THREE.CylinderGeometry(0.06,0.07,0.28,12),M.white,0.65,1.04,kz1-0.2);solid(0.58,0.72,0.9,1.18,kz1-0.27,kz1-0.13);    // blender
  // dishwasher by the door, its door open
  box(rx1,kx1,0,0.86,c0,kz1,M.white);box(rx1+0.02,kx1-0.02,0.08,0.12,c0-0.6,c0,Z.steel);
  box(rx1+0.03,kx1-0.03,0.12,0.15,c0-0.58,c0-0.02,M.white,{solid:false});
  box(rx1,kx1,0.86,0.9,c0-0.03,kz1,Z.top);
  // little round corner shelf above the dishwasher
  add(new THREE.CylinderGeometry(0.3,0.3,0.02,16,1,false,Math.PI,Math.PI/2),M.white,kx1,1.75,kz1);add(new THREE.CylinderGeometry(0.3,0.3,0.02,16,1,false,Math.PI,Math.PI/2),M.white,kx1,2.05,kz1);
  // clock above the door, calendar on the door wall
  add(new THREE.PlaneGeometry(0.3,0.3),Z.clock,kx1-0.004,2.3,10.3,{ry:-Math.PI/2,noCast:true});
  add(new THREE.PlaneGeometry(0.28,0.36),Z.cal,kx1-0.004,1.6,8.25,{ry:-Math.PI/2,noCast:true});
  // corner bench (west + north), table with a flowery cloth, white metal chair, fridge in the north-east corner, shelf with a photo
  box(kx0,kx0+0.5,0,0.45,kz0,9.15,Z.leather);box(kx0,kx0+0.12,0.45,0.95,kz0,9.15,Z.leather);
  box(kx0+0.5,-0.75,0,0.45,kz0,kz0+0.5,Z.leather);box(kx0+0.5,-0.75,0.45,0.95,kz0,kz0+0.12,Z.leather);
  box(-1.9,-0.85,0.73,0.76,8.3,9.25,Z.cloth);box(-1.9,-0.85,0.45,0.73,9.249,9.25,Z.cloth,{solid:false});box(-0.851,-0.85,0.45,0.73,8.3,9.25,Z.cloth,{solid:false});
  box(-1.55,-1.2,0,0.5,8.6,8.95,M.white);
  add(new THREE.CylinderGeometry(0.035,0.04,0.25,10),M.black,-1.2,0.885,8.7);add(new THREE.CylinderGeometry(0.06,0.06,0.04,12),Z.yellow,-1.5,0.78,8.9);
  for(const [x,z] of [[-0.45,8.85],[-0.05,8.85],[-0.45,9.25],[-0.05,9.25]])box(x-0.012,x+0.012,0,0.45,z-0.012,z+0.012,M.white,{solid:false});
  box(-0.47,-0.03,0.45,0.48,8.83,9.27,M.white);
  add(new THREE.TorusGeometry(0.22,0.012,6,20,Math.PI),M.white,-0.25,0.72,8.84);solid(-0.48,-0.02,0.45,0.95,8.8,8.88);
  box(0.85,kx1,0,1.85,kz0,kz0+0.68,M.white);box(0.85,0.87,1.0,1.4,kz0+0.6,kz0+0.63,M.alu,{solid:false});
  add(new THREE.PlaneGeometry(0.5,1.3),new THREE.MeshBasicMaterial({color:0xcfe6ff,transparent:true,opacity:.25}),0.849,0.85,kz0+0.34,{ry:-Math.PI/2,noCast:true});
  box(-2.1,-1.85,1.85,1.87,kz0,kz0+0.22,Z.oak);box(-2.08,-1.87,1.87,2.07,kz0+0.01,kz0+0.03,Z.oak);
  add(new THREE.PlaneGeometry(0.16,0.16),new THREE.MeshBasicMaterial({color:0xfff2d0}),-1.975,1.97,kz0+0.032,{noCast:true});
  box(kx0,kx1,0,0.06,kz0,kz0+0.015,M.plinth,{noCast:true});
  ceilBand(KIT,KITC,2.45,Z.spot,1.0);
  for(const [dx,dz] of [[0,0],[0.25,0.2],[-0.25,0.2],[0,-0.3]])add(new THREE.SphereGeometry(0.06,12,8),M.lamp,(KITC[0]+KITC[1])/2+dx,RH-0.12,(KITC[2]+KITC[3])/2+dz,{noCast:true});
  add(new THREE.CylinderGeometry(0.006,0.006,0.12,4),M.alu,(KITC[0]+KITC[1])/2,RH-0.06,(KITC[2]+KITC[3])/2,{noCast:true});
  emit({p:[(KITC[0]+KITC[1])/2-0.3,RH-0.19,(KITC[2]+KITC[3])/2-0.3],u:[0.6,0,0],v:[0,0,0.6],n:[0,-1,0],col:[30,27.5,23],g:3,zone:[kx0-0.3,kx1+0.4,kz0-0.3,kz1+0.3]});

  /* ===== front hall: front door, gas boiler, water cooler ===== */
  { const t=texLam.clone();t.needsUpdate=true;t.repeat.set((hz1-hz0+0.25)/1.2,(hx1-hx0)/1.2);
    add(new THREE.PlaneGeometry(hz1-hz0+0.25,hx1-hx0),std({map:t,roughness:.55}),(hx0+hx1)/2,0,(hz0+hz1+0.25)/2,{rx:-Math.PI/2,rz:Math.PI/2,noCast:true}); }
  const FD=[-0.45,0.45,2.05];      // front door in the south wall: x0,x1,top; the door sits 0.25 m deep in the wall
  wall('+z',hz0,hx0,hx1,Z.wallW);
  wall('-z',hz1,hx0,hx1,Z.wallW,[[FD[0],FD[1],0,FD[2]]]);
  const HW=[11.8,0.95,13.0,2.2];   // west window: z0,y0,z1,y1
  wall('+x',hx0,hz0,hz1,Z.wallW,[[HW[0],HW[2],HW[1],HW[3]]]);
  wall('-x',hx1,hz0,hz1,Z.wallW,[[HDOOR[0],HDOOR[1],0,DT]]);
  add(new THREE.PlaneGeometry(hx1-hx0,hz1-hz0),std({color:0xf3f1ec,roughness:.6}),(hx0+hx1)/2,RH-0.002,(hz0+hz1)/2,{rx:Math.PI/2,noCast:true});
  slab('z',hz1,hz1+0.4,hx0-0.3,hx1+0.3,[[FD[0],FD[1],0,FD[2]]]);
  // door recess: white reveals, the dark brown steel door itself
  box(FD[0]-0.01,FD[0],0,FD[2],hz1,hz1+0.25,Z.wallW,{solid:false,noCast:true});box(FD[1],FD[1]+0.01,0,FD[2],hz1,hz1+0.25,Z.wallW,{solid:false,noCast:true});
  box(FD[0],FD[1],FD[2],FD[2]+0.01,hz1,hz1+0.25,Z.wallW,{solid:false,noCast:true});
  box(FD[0],FD[1],0,FD[2],hz1+0.25,hz1+0.3,Z.darkwood);
  add(new THREE.PlaneGeometry(FD[1]-FD[0]-0.04,FD[2]-0.04),Z.door,(FD[0]+FD[1])/2,FD[2]/2,hz1+0.249,{ry:Math.PI,noCast:true});
  box(FD[1]-0.12,FD[1]-0.04,1.0,1.02,hz1+0.21,hz1+0.25,Z.brass,{solid:false});
  // window with a beige roller blind and a wooden panel under the sill
  solid(hx0-0.3,hx0-0.12,HW[1],HW[3],HW[0],HW[2]);
  winFrame(HW[0],HW[1],HW[2],HW[3],hx0-0.12,1,[(HW[0]+HW[2])/2],'x');
  emit({p:[hx0-0.2,HW[1],HW[0]],u:[0,0,HW[2]-HW[0]],v:[0,HW[3]-HW[1],0],n:[1,0,0],sky:1,g:7,zone:[-3,9.3,11.1,13.7]});
  for(const z of [HW[0],HW[2]])box(hx0-0.12,hx0,HW[1],HW[3],z-0.005,z+0.005,M.white,{solid:false,noCast:true});
  box(hx0-0.12,hx0,HW[3]-0.005,HW[3],HW[0],HW[2],M.white,{solid:false,noCast:true});
  add(new THREE.PlaneGeometry(3,2.4),PAUK_M.outside,hx0-1.2,1.5,(HW[0]+HW[2])/2,{ry:Math.PI/2,noCast:true});
  add(new THREE.PlaneGeometry(HW[2]-HW[0]-0.1,0.4),Z.beigeBlind,hx0-0.07,HW[3]-0.26,(HW[0]+HW[2])/2,{ry:Math.PI/2,noCast:true});
  box(hx0-0.11,hx0-0.03,HW[3]-0.08,HW[3],HW[0],HW[2],Z.beigeBlind);
  box(hx0,hx0+0.3,0,HW[1],hz0+0.55,hz1-0.05,Z.pine);box(hx0-0.12,hx0+0.33,HW[1],HW[1]+0.03,hz0+0.5,hz1,M.pvc);
  for(const [x,z,c,h] of [[hx0+0.15,12.2,0x2f6fe0,0.18],[hx0+0.12,12.5,0x8fd04a,0.12],[hx0+0.15,12.8,0xf2f0ea,0.1]])box(x-0.08,x+0.08,HW[1]+0.03,HW[1]+0.03+h,z-0.1,z+0.1,std({color:c,roughness:.7}));
  // floor-standing gas boiler in the south-west corner with a flexible aluminium flue going up and into the wall
  const BO=[-2.15,-1.4,12.85,hz1,0.85];
  box(BO[0],BO[1],0.04,BO[4],BO[2],BO[3],M.white);box(BO[0]+0.02,BO[1]-0.02,0,0.04,BO[2]+0.02,BO[3]-0.02,M.darkgrey,{solid:false});
  box(BO[0]+0.25,BO[0]+0.5,0.6,0.75,BO[2]-0.005,BO[2],M.darkgrey,{solid:false,noCast:true});
  add(new THREE.CircleGeometry(0.02,10),new THREE.MeshBasicMaterial({color:0x40ff70}),BO[0]+0.55,0.68,BO[2]-0.006,{ry:Math.PI,noCast:true});
  { const pts=[];for(let i=0;i<=20;i++){const t=i/20;pts.push(new THREE.Vector3(-1.85+Math.sin(t*Math.PI/2)*0.0,0.85+t*0.9,13.15+Math.pow(t,3)*0.3));}
    const tube=add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,0.075,12,false),Z.flex,0,0,0);
    for(let i=1;i<20;i+=2){const p=pts[i];add(new THREE.TorusGeometry(0.077,0.008,4,14),Z.flex,p.x,p.y,p.z,{rx:Math.PI/2,noCast:true});}
    solid(-1.95,-1.75,0.85,1.8,13.05,hz1); }
  // gas pipes, meter and valves near the corner
  add(new THREE.CylinderGeometry(0.015,0.015,2.2,8),M.white,-2.55,1.25,hz1-0.04);add(new THREE.CylinderGeometry(0.015,0.015,1.1,8),M.white,-2.0,2.42,hz1-0.04,{rz:Math.PI/2});
  box(-2.6,-2.35,1.3,1.6,hz1-0.15,hz1-0.02,std({color:0xdfe3d6,roughness:.5}));box(-2.55,-2.4,1.42,1.5,hz1-0.155,hz1-0.15,M.darkgrey,{solid:false,noCast:true});
  add(new THREE.CylinderGeometry(0.03,0.03,0.12,10),Z.yellow,-2.48,1.15,hz1-0.06);
  add(new THREE.CylinderGeometry(0.06,0.06,0.25,12),M.black,-2.25,1.2,hz1-0.08);solid(-2.31,-2.19,1.07,1.33,hz1-0.14,hz1-0.02);   // expansion tank
  // small wooden chest by the hall door
  box(0.8,1.45,0,0.78,12.95,hz1,Z.pine);box(0.8,1.45,0.78,0.8,12.93,hz1,Z.oak);
  box(0.95,1.2,0.8,0.92,13.05,13.3,std({color:0xe8e4f0,roughness:.6}));box(1.22,1.38,0.8,0.9,13.1,13.3,Z.oak);
  // long white wall counter along the north wall, pipes and red hoses under it, a water heater above
  box(hx0+0.05,0.75,0.84,0.88,hz0,hz0+0.52,M.white);
  for(const x of [hx0+0.4,-0.4,0.6])box(x-0.02,x+0.02,0,0.84,hz0+0.02,hz0+0.06,M.white);
  for(let i=0;i<5;i++){const x=-1.8+i*0.18;add(new THREE.TorusGeometry(0.22,0.012,6,18,Math.PI),Z.redHose,x,0.35,hz0+0.12+i*0.03,{rz:Math.PI/2});}
  add(new THREE.CylinderGeometry(0.02,0.02,3.2,8),M.white,-0.95,0.15,hz0+0.05,{rz:Math.PI/2});add(new THREE.CylinderGeometry(0.02,0.02,3.2,8),M.white,-0.95,0.6,hz0+0.08,{rz:Math.PI/2});
  box(-1.0,-0.8,0,0.45,hz0+0.05,hz0+0.4,std({color:0x2a5ab8,roughness:.6}));   // blue filter canister
  const wh=add(new THREE.CylinderGeometry(0.22,0.22,0.62,20),M.white,-1.1,1.75,hz0+0.24);solid(-1.32,-0.88,1.44,2.06,hz0,hz0+0.46);
  box(-1.3,-0.9,1.52,1.98,hz0+0.4,hz0+0.47,M.black,{solid:false});
  add(new THREE.CylinderGeometry(0.012,0.012,0.5,8),Z.steel,-0.85,1.3,hz0+0.2,{rz:0.5});
  add(new THREE.CylinderGeometry(0.02,0.02,4.0,8),M.white,(hx0+hx1)/2,2.45,hz0+0.05,{rz:Math.PI/2});
  // things on the counter: a black pot, a spray bottle, a bag of cat food, a big water bottle with a hand pump
  add(new THREE.CylinderGeometry(0.13,0.12,0.18,16),M.black,-1.6,0.97,hz0+0.25);
  add(new THREE.CylinderGeometry(0.035,0.04,0.24,10),std({color:0x6ad46a,roughness:.3,transparent:true,opacity:.8}),-0.35,1.0,hz0+0.25);
  box(0.05,0.2,0.88,1.1,hz0+0.15,hz0+0.25,std({color:0xc03a8a,roughness:.6}));
  add(new THREE.CylinderGeometry(0.14,0.14,0.42,18),Z.water,0.45,1.09,hz0+0.26);add(new THREE.CylinderGeometry(0.03,0.03,0.12,10),M.white,0.45,1.36,hz0+0.26);
  box(0.43,0.47,1.4,1.45,hz0+0.26,hz0+0.36,M.white,{solid:false});solid(0.31,0.59,0.88,1.42,hz0+0.12,hz0+0.4);
  // light wood cabinet in the corner by the doorway with the water cooler on top
  box(0.8,1.45,0,0.8,hz0,hz0+0.55,Z.pine);box(0.8,0.81,0.4,0.42,hz0+0.15,hz0+0.4,M.alu,{solid:false,noCast:true});
  box(1.0,1.32,0.8,1.22,hz0+0.12,hz0+0.44,M.white);
  for(const [y,c] of [[1.05,0xd83030],[1.05,0x3060d8]])box(0.995,1.0,y,y+0.04,hz0+(c===0xd83030?0.2:0.32),hz0+(c===0xd83030?0.24:0.36),std({color:c}),{solid:false,noCast:true});
  add(new THREE.CylinderGeometry(0.14,0.14,0.36,18),Z.water,1.16,1.42,hz0+0.28);add(new THREE.CylinderGeometry(0.05,0.14,0.08,18),Z.water,1.16,1.26,hz0+0.28);
  solid(1.0,1.32,1.22,1.6,hz0+0.12,hz0+0.44);
  box(hx0,hx1,0,0.06,hz1-0.015,hz1,M.plinth,{noCast:true});
  add(new THREE.CylinderGeometry(0.1,0.1,0.02,20),M.lamp,-1.0,RH-0.01,12.4,{noCast:true});
  emit({p:[-1.1,RH-0.025,12.3],u:[0.2,0,0],v:[0,0,0.2],n:[0,-1,0],col:[95,86,70],g:2,zone:[hx0-0.3,hx1+0.5,hz0-0.3,hz1+0.3]});
  }
  /* ---- ceilings: glossy stretch ceilings (they mirror the room through the reflection probe), floor and ceiling colliders ---- */
  const ceil=(R,mat,y)=>add(new THREE.PlaneGeometry(R[1]-R[0],R[3]-R[2]),mat,(R[0]+R[1])/2,y||RH,(R[2]+R[3])/2,{rx:Math.PI/2,noCast:true});
  const gloss=(c)=>{const m=std({color:c,roughness:.07,metalness:.45});m.envMapIntensity=1.5;return m;};
  ceil([0,RW,0,RD],gloss(0x1a232e));ceil(LIV,gloss(0x7a5c48));ceil(KIT,gloss(0x239a3c));
  gSolid(HB.x0,HB.x1,-0.3,0,HB.z0,HB.z1,'floor');gSolid(HB.x0,HB.x1,H,H+0.3,HB.z0,HB.z1,'ceil');
  // outer shell, so nothing can leave the house through a gap
  gSolid(HB.x0-0.3,HB.x0,0,H,HB.z0,HB.z1,'out');gSolid(HB.x1,HB.x1+0.3,0,H,HB.z0,HB.z1,'out');gSolid(HB.x0,HB.x1,0,H,HB.z0-0.3,HB.z0,'out');gSolid(HB.x0,HB.x1,0,H,HB.z1,HB.z1+0.3,'out');
  HOUSE.tv=texTV;
}

/* ---------- Spider: a little jumping spider. Fuzzy body with a pattern, big glossy front eyes, pedipalps,
   8 three-segment legs (instanced) with IK. The feet are planted in the world and step when the body has
   moved away from them, so they do not slide, they turn in place and follow steps and edges. ---------- */
const SPS=1.25;
const spider=new THREE.Group();spider.scale.setScalar(SPS);scene.add(spider);
const spBody=new THREE.Group();spider.add(spBody);
const SKIN={black:{body:0x24222a,mark:0xff8a1f,leg:0x2c2a33,fuzz:[0.30,0.27,0.24],ely:0x6b3410},red:{body:0xa3201a,mark:0x16141a,leg:0x3a1614,fuzz:[0.34,0.2,0.16],ely:0x1c1216},gold:{body:0xffc840,mark:0x9a5200,leg:0xd9a520,fuzz:[0.2,0.16,0.08],ely:0xffb820}};
const abdCv=document.createElement('canvas');abdCv.width=256;abdCv.height=256;const abdTex=new THREE.CanvasTexture(abdCv);abdTex.encoding=THREE.sRGBEncoding;abdTex.anisotropy=4;
const hex=(c)=>'#'+('000000'+c.toString(16)).slice(-6);
function drawAbd(body,mark){const g=abdCv.getContext('2d'),w=256,h=256;g.fillStyle=hex(body);g.fillRect(0,0,w,h);
  // fine hair streaks running front to back
  for(let i=0;i<1400;i++){const x=Math.random()*w,y=Math.random()*h,l=6+Math.random()*14;g.strokeStyle=Math.random()<0.5?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.10)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-0.5)*2,y+l);g.stroke();}
  // the back is at u=0.75: a row of chevrons shrinking to the rear, two side dashes, a pale front band
  const cx=0.75*w;g.fillStyle=hex(mark);g.strokeStyle=hex(mark);g.lineCap='round';
  for(let i=0;i<5;i++){const y=h*(0.26+i*0.125),s=1-i*0.14;g.lineWidth=7*s+2;g.beginPath();g.moveTo(cx-17*s,y+9*s);g.lineTo(cx,y-5*s);g.lineTo(cx+17*s,y+9*s);g.stroke();}
  for(const sd of [-1,1])for(let i=0;i<3;i++){g.beginPath();g.ellipse(cx+sd*(34-i*3),h*(0.34+i*0.16),4.5-i,9-i*1.5,sd*0.25,0,7);g.fill();}
  g.globalAlpha=0.85;g.lineWidth=7;g.beginPath();g.moveTo(cx-40,h*0.2);g.quadraticCurveTo(cx,h*0.1,cx+40,h*0.2);g.stroke();g.globalAlpha=1;
  // soft dark belly
  const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(0.25,'rgba(0,0,0,0.35)');gr.addColorStop(0.5,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);
  abdTex.needsUpdate=true;}
const spMat=std({color:0x24222a,roughness:.62,fuzz:[0.3,0.27,0.24,2.2]});
const spAbd=std({color:0xffffff,map:abdTex,roughness:.6,fuzz:[0.3,0.27,0.24,2.2]});
const spMark=std({color:0xff8a1f,roughness:.6,fuzz:[0.25,0.2,0.12,2.0]});
const spLeg=std({color:0xffffff,roughness:.5,fuzz:[0.22,0.2,0.18,2.0]});
const spFang=std({color:0x1f8a6a,roughness:.22,metalness:.75});
const spEye=phys({color:lin(0x030304),roughness:.06,metalness:0,clearcoat:1,clearcoatRoughness:.03});
const LEGS=[];let legSeg=null,legJoint=null,spAbdG=null;const spPalps=[];
(function buildSpider(){
  const add=(geo,mat,x,y,z,par)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);(par||spBody).add(m);return m;};
  // cephalothorax: a rounded carapace with a squarer «face»
  add(new THREE.SphereGeometry(0.0092,28,18),spMat,0,0.0128,0.0045).scale.set(1.02,0.80,1.18);
  add(new THREE.SphereGeometry(0.0078,24,16),spMat,0,0.0136,0.0098).scale.set(1.06,0.86,0.78);
  add(new THREE.SphereGeometry(0.0046,16,10),spMark,0,0.0186,0.0022).scale.set(1.5,0.3,1.1);                 // saddle mark
  add(new THREE.SphereGeometry(0.0030,14,8),spMark,0,0.0106,0.0152).scale.set(2.1,0.42,0.6);                 // pale «moustache» under the eyes
  // eyes: two big front ones, two smaller beside them, two pairs on top
  const glint=new THREE.MeshBasicMaterial({color:0xffffff});
  const eyes=[[0.0031,0.0146,0.0150,0.00295],[0.0071,0.0153,0.0128,0.0017],[0.0066,0.0180,0.0085,0.0008],[0.0060,0.0184,0.0036,0.0013]];
  for(const e of eyes)for(const sd of [-1,1]){add(new THREE.SphereGeometry(e[3],18,12),spEye,sd*e[0],e[1],e[2]);
    if(e[3]>0.0015){const rim=add(new THREE.TorusGeometry(e[3]*0.98,e[3]*0.16,6,18),spMat,sd*e[0],e[1],e[2]+e[3]*0.28);rim.rotation.y=sd*(e[0]>0.005?0.55:0.12);
      add(new THREE.SphereGeometry(e[3]*0.2,6,4),glint,sd*e[0]+e[3]*0.3,e[1]+e[3]*0.42,e[2]+e[3]*0.82);}}
  // chelicerae (iridescent, like real jumping spiders) and fangs
  for(const sd of [-1,1]){const c=add(new THREE.SphereGeometry(0.0019,12,10),spFang,sd*0.0022,0.0083,0.0150);c.scale.set(1,1.75,1);c.rotation.x=0.25;
    const f=add(new THREE.ConeGeometry(0.0007,0.0026,6),spEye,sd*0.0016,0.0052,0.0158);f.rotation.x=Math.PI;f.rotation.z=sd*0.3;}
  // pedipalps: two little furry arms that keep drumming
  for(const sd of [-1,1]){const g=new THREE.Group();g.position.set(sd*0.0050,0.0108,0.0118);spBody.add(g);
    const a=add(new THREE.SphereGeometry(0.0013,10,8),spMat,0,-0.0008,0.0028,g);a.scale.set(1,1,2.4);a.rotation.x=0.35;
    const b=add(new THREE.SphereGeometry(0.0015,10,8),spMark,-sd*0.0006,-0.0030,0.0058,g);b.scale.set(1,1.7,1.1);b.rotation.x=-0.25;
    spPalps.push(g);}
  // abdomen on its own pivot (the thin waist), so it can sway and breathe
  spAbdG=new THREE.Group();spAbdG.position.set(0,0.0132,-0.0035);spBody.add(spAbdG);
  const ag=new THREE.SphereGeometry(0.0125,36,24);ag.rotateX(Math.PI/2);
  const ab=add(ag,spAbd,0,0.0022,-0.0150,spAbdG);ab.scale.set(1,0.88,1.30);
  for(const sd of [-1,1]){const sp=add(new THREE.ConeGeometry(0.0011,0.0034,6),spMat,sd*0.0013,-0.0018,-0.0308,spAbdG);sp.rotation.x=-Math.PI/2-0.3;}
  add(new THREE.SphereGeometry(0.0024,10,8),spMat,0,0.0128,-0.0048).scale.set(1,1,1.6);                       // waist
  // legs: 8 × (femur, tibia, tarsus) as one instanced mesh, joints as another
  const cg=new THREE.CylinderGeometry(0.78,1,1,8,1);cg.translate(0,0.5,0);
  legSeg=new THREE.InstancedMesh(cg,spLeg,24);legJoint=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),spLeg,24);
  for(const m of [legSeg,legJoint]){m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);spider.add(m);}
  const ang=[30,64,103,143],rad=[0.038,0.0335,0.0325,0.038],len=[1.12,0.98,0.96,1.14];
  for(const sd of [-1,1])for(let k=0;k<4;k++){const a=ang[k]*Math.PI/180;
    LEGS.push({root:V3(sd*0.0066,0.0116,0.0086-k*0.0041),rest:V3(sd*Math.sin(a)*rad[k],0,Math.cos(a)*rad[k]+0.003),k,sd,L1:0.0172*len[k],L2:0.0178*len[k],L3:0.0105*len[k],
      grp:(k%2)^(sd>0?1:0),w:V3(),from:V3(),to:V3(),st:-1,dur:0.08,loc:V3()});}
  spider.traverse(o=>{if(o.isMesh){o.castShadow=SHADOWS;o.receiveShadow=SHADOWS;}});
  spPalps.forEach(g=>bakeGroup(g));bakeGroup(spAbdG);bakeGroup(spBody,[spAbdG].concat(spPalps));
})();
/* ---------- Beetle wings (v0.3): like a May beetle, two chestnut wing covers open on the back and two long
   membranes unfold from under them and buzz. They sit on the abdomen pivot; WING.k goes 0 (hidden) → 1 (flying). ---------- */
const spEly=phys({color:lin(0x6b3410),roughness:.24,metalness:0,clearcoat:1,clearcoatRoughness:.1});
const wingTex=canvasTex(256,96,(g,w,h)=>{g.clearRect(0,0,w,h);
  const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(190,140,70,0.85)');gr.addColorStop(.35,'rgba(225,200,150,0.5)');gr.addColorStop(1,'rgba(235,225,200,0.32)');
  g.fillStyle=gr;g.beginPath();g.moveTo(2,h*.5);g.bezierCurveTo(w*.2,-h*.12,w*.8,-h*.05,w-3,h*.42);g.bezierCurveTo(w*.92,h*1.02,w*.3,h*1.12,2,h*.5);g.fill();
  g.strokeStyle='rgba(90,55,20,0.75)';g.lineWidth=2.4;g.beginPath();g.moveTo(2,h*.5);g.bezierCurveTo(w*.3,h*.1,w*.7,h*.12,w-6,h*.42);g.stroke();
  g.lineWidth=1.2;for(const [a,b,c] of [[.42,.5,.62],[.62,.75,.82],[.8,.9,.86],[.3,.3,.4]]){g.beginPath();g.moveTo(2,h*.5);g.quadraticCurveTo(w*.4,h*a,w*c,h*b);g.stroke();}
  g.beginPath();g.moveTo(w*.45,h*.2);g.lineTo(w*.5,h*.86);g.moveTo(w*.68,h*.2);g.lineTo(w*.72,h*.8);g.stroke();});
const spWingM=new THREE.MeshBasicMaterial({map:wingTex,transparent:true,side:THREE.DoubleSide,depthWrite:false,opacity:.8,color:new THREE.Color(1.5,1.4,1.2)});
const spWingB=new THREE.MeshBasicMaterial({map:wingTex,transparent:true,side:THREE.DoubleSide,depthWrite:false,opacity:.2,color:new THREE.Color(1.5,1.4,1.2)});
const WING={k:0,t:0,ely:[],mem:[],root:null};
(function buildWings(){
  const root=new THREE.Group();root.position.set(0,0.0098,-0.0018);spAbdG.add(root);WING.root=root;
  // wing cover: a quarter of an ellipsoid shell a bit bigger than the abdomen, hinged at its front end
  const NU=14,NV=8,pos=[],idx=[],uv=[];
  for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++){const u=i/NU,a=j/NV*1.75,r=Math.sqrt(Math.max(0,1-Math.pow(2*u-1,2)));
    pos.push(Math.sin(a)*r*0.0136,(Math.cos(a)*r-0.62)*0.0122,0.002-u*0.0335);uv.push(u,j/NV);}
  for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const a=i*(NV+1)+j,b=a+NV+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));eg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));eg.setIndex(idx);eg.computeVertexNormals();
  const wg=new THREE.PlaneGeometry(0.05,0.019);wg.translate(0.025,-0.003,0);wg.rotateX(-Math.PI/2);
  for(const sd of [1,-1]){
    const e=new THREE.Group();e.scale.x=sd;root.add(e);const em=new THREE.Mesh(eg,spEly);em.material.side=THREE.DoubleSide;em.castShadow=SHADOWS;em.frustumCulled=false;e.add(em);WING.ely.push(e);
    const m=new THREE.Group();m.position.set(sd*0.0028,0.0012,-0.0035);m.scale.x=sd;root.add(m);
    const live=new THREE.Group();const lw=new THREE.Mesh(wg,spWingM);lw.frustumCulled=false;live.add(lw);m.add(live);
    const blur=[];for(const a of [0.95,0.35,-0.45]){const b=new THREE.Mesh(wg,spWingB);b.rotation.z=a;b.frustumCulled=false;m.add(b);blur.push(b);}
    WING.mem.push({g:m,live,blur});}
  root.visible=false;
})();
function animWings(dt,fly,spd){
  WING.k+=((fly?1:0)-WING.k)*Math.min(1,dt*(fly?9:6));WING.t+=dt;const k=WING.k;
  WING.root.visible=k>0.02;if(!WING.root.visible)return;
  const o=clamp(k*1.6,0,1),e=o*o*(3-2*o),w=clamp((k-0.3)/0.7,0,1);
  for(const g of WING.ely){const sd=Math.sign(g.scale.x);g.rotation.set(0.7*e,-sd*0.85*e,sd*0.55*e);const s=0.45+0.55*e;g.scale.set(sd*s,s,s);}
  const hz=70+Math.min(1,(spd||0)/2.4)*30,a=0.25+Math.sin(WING.t*hz)*0.78;
  for(const m of WING.mem){m.g.visible=w>0.01;m.g.scale.set(Math.sign(m.g.scale.x)*Math.max(0.05,w),1,Math.max(0.3,w));m.g.rotation.y=Math.sign(m.g.scale.x)*(0.2*w+(1-w)*1.2);m.live.rotation.z=a*w;for(const b of m.blur)b.visible=w>0.8;}
}
const _c1=new THREE.Color(),_c2=new THREE.Color();
function setSkin(){const k=(S.skin==='gold'&&!S.secret)?'black':S.skin;const sk=SKIN[k]||SKIN.black;const gold=k==='gold';
  spMat.color.copy(lin(sk.body));spMark.color.copy(lin(sk.mark));drawAbd(sk.body,sk.mark);spEly.color.copy(lin(sk.ely));spEly.metalness=gold?0.9:0;
  for(const m of [spMat,spAbd,spLeg,spMark]){m.metalness=gold?0.85:0;m.roughness=gold?0.28:0.6;if(m.userData.fuzz)m.userData.fuzz.set(sk.fuzz[0],sk.fuzz[1],sk.fuzz[2],2.2);}
  // legs: dark thighs, lighter shins, tinted toes; knees in the mark colour
  const leg=lin(sk.leg),mk=lin(sk.mark);
  for(let i=0;i<8;i++){legSeg.setColorAt(i*3,leg);legSeg.setColorAt(i*3+1,_c1.copy(leg).lerp(mk,0.06));legSeg.setColorAt(i*3+2,_c1.copy(leg).lerp(mk,0.2));
    legJoint.setColorAt(i*3,leg);legJoint.setColorAt(i*3+1,_c1.copy(leg).lerp(mk,0.8));legJoint.setColorAt(i*3+2,_c1.copy(leg).lerp(mk,0.5));}
  legSeg.instanceColor.needsUpdate=true;legJoint.instanceColor.needsUpdate=true;}
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_k=new THREE.Vector3(),_dir=new THREE.Vector3(),_perp=new THREE.Vector3(),_qq=new THREE.Quaternion();
const _lm=new THREE.Matrix4(),_ls=new THREE.Vector3(),_lq=new THREE.Quaternion(),_an=new THREE.Vector3(),_rt=new THREE.Vector3(),_ft=new THREE.Vector3(),_qi=new THREE.Quaternion(),_ld=new THREE.Vector3(),_neg2=new THREE.Vector3();
function segI(i,A,B,r){_dir.subVectors(B,A);const l=_dir.length()||1e-6;_lq.setFromUnitVectors(UP,_dir.divideScalar(l));_lm.compose(A,_lq,_ls.set(r,l,r));legSeg.setMatrixAt(i,_lm);}
function jntI(i,P,r){_lq.identity();_lm.compose(P,_lq,_ls.set(r,r,r));legJoint.setMatrixAt(i,_lm);}
// where a leg wants its foot: the rest spot under the body (plus a lead in the walking direction), dropped onto whatever surface is there
function legHome(L,lead,out){out.copy(L.rest).multiplyScalar(SPS).applyQuaternion(spQ).add(SP.p);if(lead)out.add(lead);
  _an.copy(out).addScaledVector(SP.n,0.022);_neg2.copy(SP.n).negate();
  if(castRay(_an,_neg2,0.05))out.copy(HIT.p);return out;}
let gaitPh=0,legSnap=true,spAirK=0,spLand=0,spT=0,spYawR=0,spWasAir=false;
const spLastP=new THREE.Vector3(),spLastN=new THREE.Vector3(0,1,0),spVel=new THREE.Vector3();
function animLegs(dt,air,yaw){
  spT+=dt;const jumpd=spLastP.distanceTo(SP.p);spVel.subVectors(SP.p,spLastP).divideScalar(Math.max(dt,1e-4));const spd=spVel.length();
  const turned=spLastN.dot(SP.n)<0.92;spLastP.copy(SP.p);spLastN.copy(SP.n);
  spAirK+=((air?1:0)-spAirK)*Math.min(1,dt*(air?9:16));spYawR+=((yaw||0)/Math.max(dt,1e-4)-spYawR)*Math.min(1,dt*8);
  if(!air&&spWasAir)spLand=1;spLand=Math.max(0,spLand-dt*5);
  if(!air){
    if(legSnap||spWasAir||jumpd>0.06){for(const L of LEGS){legHome(L,null,L.w);L.st=-1;}legSnap=false;}
    else if(turned){for(const L of LEGS){L.from.copy(L.w);legHome(L,null,L.to);L.dur=0.07;L.st=0;L.delay=L.grp*0.03;}}   // new surface: all feet re-plant, one group a moment later
    else{
      const k=clamp(spd/RUN,0,1),thr=(0.011+0.010*k)*SPS,dur=clamp(thr*1.9/Math.max(spd,0.02)*0.45,0.034,0.11);
      let sw0=0,sw1=0;for(const L of LEGS)if(L.st>=0&&L.st<0.65){if(L.grp)sw1++;else sw0++;}
      if(spd>0.02)_ld.copy(spVel).multiplyScalar(thr*0.95/spd);else _ld.set(0,0,0);
      for(const L of LEGS){if(L.st>=0)continue;legHomeFast(L,_ft);const d=_ft.distanceTo(L.w);
        if(d>thr&&((L.grp?sw0:sw1)===0||d>thr*1.9)){L.from.copy(L.w);legHome(L,_ld,L.to);L.dur=dur;L.st=0;L.delay=0;if(L.grp)sw1++;else sw0++;}}
    }
    for(const L of LEGS){if(L.st<0)continue;if(L.delay>0){L.delay-=dt;continue;}
      L.st+=dt/L.dur;if(L.st>=1){L.w.copy(L.to);L.st=-1;continue;}
      const e=L.st*L.st*(3-2*L.st);L.w.copy(L.from).lerp(L.to,e).addScaledVector(SP.n,Math.sin(Math.PI*L.st)*0.0085*SPS);}
  }
  spWasAir=air;
  // body: breathing, bob, lean into turns, squash on landing
  const mv=Math.min(1,moveAmt);
  spBody.position.y=Math.sin(spT*2.1)*0.0004+Math.sin(gaitPh*Math.PI*4)*0.0005*mv-spLand*spLand*0.0045;
  spBody.rotation.z=clamp(spYawR*0.035,-0.28,0.28);spBody.rotation.x=0.05*mv+spLand*0.12-spAirK*0.18;
  spAbdG.rotation.y=clamp(spYawR*0.05,-0.45,0.45);spAbdG.rotation.x=Math.sin(spT*1.7)*0.035+Math.sin(gaitPh*Math.PI*4+1)*0.06*mv+spAirK*0.25-spLand*0.2;
  const br=1+Math.sin(spT*2.1)*0.012;spAbdG.scale.set(br,br,1);
  spPalps[0].rotation.x=Math.sin(spT*7.0)*0.22*(1-mv*0.6)+0.1;spPalps[1].rotation.x=Math.sin(spT*7.0+2.2)*0.22*(1-mv*0.6)+0.1;
  spBody.updateMatrix();
  // legs
  _qi.copy(spQ).invert();let i=0;
  for(const L of LEGS){
    const F=L.loc.copy(L.w).sub(SP.p).applyQuaternion(_qi).divideScalar(SPS);
    if(spAirK>0.001){const ph=spT*9+L.k*1.3+L.sd;_ft.set(L.rest.x*0.74+Math.sin(ph)*0.0012,-0.001+Math.cos(ph*0.8)*0.0016+(L.k===0?0.006:0),L.rest.z*0.82+(L.k===0?0.006:L.k===3?-0.004:0));F.lerp(_ft,spAirK);}
    _rt.copy(L.root).applyMatrix4(spBody.matrix);
    // ankle a little above and inside the foot, then a two-bone solve root → knee → ankle with the knee up
    _dir.set(_rt.x-F.x,0,_rt.z-F.z);const hl=_dir.length()||1;_an.copy(F).addScaledVector(_dir,L.L3*0.72/hl);_an.y+=L.L3*0.66;
    _dir.subVectors(_an,_rt);let d=_dir.length();const maxd=L.L1+L.L2-0.0006;if(d>maxd){_dir.multiplyScalar(maxd/d);d=maxd;_an.copy(_rt).add(_dir);_b.subVectors(F,_an);const fl=_b.length();if(fl>L.L3*1.25)F.copy(_an).addScaledVector(_b,L.L3*1.25/fl);}
    _dir.divideScalar(d);const a=(L.L1*L.L1-L.L2*L.L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L.L1*L.L1-a*a));
    _perp.copy(UP).addScaledVector(_dir,-_dir.y).normalize();_k.copy(_rt).addScaledVector(_dir,a).addScaledVector(_perp,h);
    const fat=L.k===0?1.18:1;
    segI(i,_rt,_k,0.0017*fat);segI(i+1,_k,_an,0.00135*fat);segI(i+2,_an,F,0.00095);
    jntI(i,_rt,0.0019*fat);jntI(i+1,_k,0.00168*fat);jntI(i+2,_an,0.00112);i+=3;}
  legSeg.instanceMatrix.needsUpdate=true;legJoint.instanceMatrix.needsUpdate=true;}
function legHomeFast(L,out){return out.copy(L.rest).multiplyScalar(SPS).applyQuaternion(spQ).add(SP.p);}
const blob=new THREE.Mesh(new THREE.PlaneGeometry(0.09,0.09),new THREE.MeshBasicMaterial({map:texBlob,transparent:true,depthWrite:false,opacity:SHADOWS?.42:.6}));
blob.renderOrder=2;scene.add(blob);

/* ---------- Spider movement on any surface ---------- */
const START={p:V3(2.75,0.006,2.35),f:V3(0,0,-1)};
const SP={p:V3(),n:V3(0,1,0),f:V3(0,0,-1),mode:'surf',v:V3(),zipP:V3(),zipN:V3(),zipSpd:0,hp:3,inv:0,held:null,pitch:-0.28,safe:false,inPack:false,healT:0,airT:0,wing:1,pressT:0,flown:false};
const spQ=new THREE.Quaternion();
const _m4=new THREE.Matrix4(),_x=new THREE.Vector3(),_tq=new THREE.Quaternion(),_v=new THREE.Vector3(),_v2=new THREE.Vector3(),_neg=new THREE.Vector3();
function resetSpider(){SP.p.copy(START.p);SP.n.set(0,1,0);SP.f.copy(START.f);SP.mode='surf';SP.v.set(0,0,0);SP.hp=3;SP.inv=0;SP.held=null;SP.pitch=-0.28;SP.wing=1;SP.pressT=0;WING.k=0;
  orientTarget();spQ.copy(_tq);camSnap=true;legSnap=true;}
function orientTarget(){_x.crossVectors(SP.n,SP.f).normalize();_m4.makeBasis(_x,SP.n,SP.f);_tq.setFromRotationMatrix(_m4);return _tq;}
function surfTo(n,p){ // switch to a new surface: rotate heading with the surface
  const d=SP.n.dot(n);
  if(d<-0.99)_qq.setFromAxisAngle(SP.f,Math.PI);else _qq.setFromUnitVectors(SP.n,n);
  SP.f.applyQuaternion(_qq);SP.n.copy(n);SP.p.copy(p);
  SP.f.addScaledVector(SP.n,-SP.f.dot(SP.n));if(SP.f.lengthSq()<1e-6){SP.f.set(1,0,0).addScaledVector(SP.n,-SP.n.x);}SP.f.normalize();
  SP.mode='surf';}
const SPEED=0.42,RUN=0.85;
/* Flight, the «Плавный» mode of «Муха» in real metres: the body glides toward the stick velocity with a soft lag (a little
   drift in turns), up/down answers faster, boost speeds it up, bumps only knock. Wings get tired while the cat hunts. */
const FLY={spd:1.05,up:0.8,boost:2.3,grip:2.0,r:0.018,drain:1/14,rest:1/4};
let wingLimit=false;
function takeOff(){if(SP.mode==='fly'||SP.mode==='zip')return;
  if(wingLimit&&SP.wing<0.15){toast('Крылья устали. Посиди немного');return;}
  if(SP.mode==='surf'){SP.p.addScaledVector(SP.n,0.022);SP.v.copy(SP.n).multiplyScalar(0.55);if(SP.n.y>-0.3)SP.v.y+=0.25;}
  SP.mode='fly';SP.airT=0;SP.pressT=0;sfx('wing');
  if(!SP.flown){SP.flown=true;toast(COARSE?'Полёт! Левый круг — вверх-вниз и поворот, правый — вперёд и вбок':'Полёт! W/S — вверх и вниз, A/D — поворот, стрелки — вперёд и вбок');}}
function foldWings(){if(SP.mode!=='fly')return;SP.mode='air';SP.airT=0;sfx('fold');}
let moveAmt=0;
function stepSpider(dt,inp){
  // heading: look left/right turns the spider around its own up
  if(inp.yaw){_qq.setFromAxisAngle(SP.n,-inp.yaw);SP.f.applyQuaternion(_qq).normalize();}
  SP.pitch=clamp(SP.pitch-inp.pitch,-1.2,1.0);
  if(SP.inv>0)SP.inv-=dt;
  let moved=0;
  // wings: F (or the button) any time; Space in the air opens them, Space in flight folds them
  if(inp.fly||(inp.jump&&SP.mode!=='surf'&&SP.mode!=='zip')){if(SP.mode==='fly')foldWings();else takeOff();inp.jump=false;}
  if(SP.mode==='fly'&&wingLimit){SP.wing=Math.max(0,SP.wing-dt*FLY.drain*(inp.boost?1.7:1));if(SP.wing<=0){foldWings();toast('Крылья устали! Садись и отдохни');}}
  else if(SP.mode==='surf')SP.wing=Math.min(1,SP.wing+dt*FLY.rest);
  if(SP.mode==='fly'){
    SP.airT+=dt;
    _qq.setFromUnitVectors(SP.n,UP);_tq.identity().slerp(_qq,Math.min(1,dt*7));SP.n.applyQuaternion(_tq).normalize();SP.f.applyQuaternion(_tq);SP.f.addScaledVector(SP.n,-SP.f.dot(SP.n)).normalize();
    const b=inp.boost?FLY.boost:1;
    _b.set(SP.f.x,0,SP.f.z);if(_b.lengthSq()<1e-6)_b.set(0,0,-1);_b.normalize();_x.crossVectors(_b,UP);
    _v.copy(_b).multiplyScalar((inp.fwd||0)*FLY.spd*b).addScaledVector(_x,(inp.side||0)*FLY.spd*b);_v.y=(inp.up||0)*FLY.up*Math.sqrt(b);
    const kh=1-Math.exp(-dt*FLY.grip*(inp.boost?0.8:1)),kv=1-Math.exp(-dt*3.5);
    SP.v.x+=(_v.x-SP.v.x)*kh;SP.v.z+=(_v.z-SP.v.z)*kh;SP.v.y+=(_v.y-SP.v.y)*kv;
    // move in small steps so a fast beetle never passes through a thin shelf
    const dist=SP.v.length()*dt,ns=clamp(Math.ceil(dist/0.012),1,14);let hit=false;_a.set(0,0,0);
    for(let i=0;i<ns;i++){SP.p.addScaledVector(SP.v,dt/ns);const nr=sphereResolve(SP.p,FLY.r);
      if(nr.lengthSq()>0){nr.normalize();const vn=SP.v.dot(nr);if(vn<0){if(-vn>0.9)sfx('tap');SP.v.addScaledVector(nr,-vn*1.12);}hit=true;_a.copy(nr);}}
    // to land, fly into a surface and keep pushing for a moment
    if(hit&&_v.dot(_a)<-0.3){SP.pressT+=dt;
      if(SP.pressT>0.22){_neg.copy(_a).negate();if(castRay(SP.p,_neg,0.08)){surfTo(HIT.n.clone(),HIT.p.clone());SP.v.set(0,0,0);sfx('land');}SP.pressT=0;}}
    else SP.pressT=Math.max(0,SP.pressT-dt*2);
  }
  else if(SP.mode==='surf'){
    _x.crossVectors(SP.f,SP.n);                          // right
    _v.copy(SP.f).multiplyScalar(inp.my).addScaledVector(_x,inp.mx);
    let l=_v.length();if(l>1){_v.divideScalar(l);l=1;}
    const spd=(inp.run?RUN:SPEED)*l;
    if(spd>0.001){
      _v.normalize();const step=spd*dt;
      // 1) wall ahead → climb it
      _a.copy(SP.p).addScaledVector(SP.n,0.012);
      if(castRay(_a,_v,step+0.022)&&HIT.n.dot(SP.n)<0.7){surfTo(HIT.n.clone(),HIT.p.clone());moved=step;}
      else{
        _b.copy(SP.p).addScaledVector(_v,step);
        _a.copy(_b).addScaledVector(SP.n,0.03);_neg.copy(SP.n).negate();
        if(castRay(_a,_neg,0.06)){ // 2) still on a surface (maybe a small step or a slope)
          if(HIT.n.dot(SP.n)<0.9995)surfTo(HIT.n.clone(),HIT.p.clone());else SP.p.copy(HIT.p);moved=step;}
        else{ // 3) edge: wrap around it onto the side face
          _a.copy(_b).addScaledVector(SP.n,-0.01);_neg.copy(_v).negate();
          if(castRay(_a,_neg,0.07)){surfTo(HIT.n.clone(),HIT.p.clone());moved=step;}
          else{SP.mode='air';SP.v.copy(_v).multiplyScalar(spd).addScaledVector(SP.n,0.15);SP.airT=0;}
        }}
    }
    if(inp.jump){SP.mode='air';SP.airT=0;SP.v.copy(SP.n).multiplyScalar(1.35);
      if(spd>0.001)SP.v.addScaledVector(_v,spd*1.6);if(SP.n.y>0.7)SP.v.y+=0.25;
      sfx('jump');}
  }
  else if(SP.mode==='air'){
    SP.airT+=dt;SP.v.y-=9.8*dt;if(SP.v.y<-6)SP.v.y=-6;
    // falling orientation: belly down
    _qq.setFromUnitVectors(SP.n,UP);_tq.identity().slerp(_qq,Math.min(1,dt*4));SP.n.applyQuaternion(_tq).normalize();SP.f.applyQuaternion(_tq);SP.f.addScaledVector(SP.n,-SP.f.dot(SP.n)).normalize();
    // steer a little in the air
    _x.crossVectors(SP.f,UP);
    const d=SP.v.length()*dt;
    if(d>1e-6){_v.copy(SP.v).normalize();
      if(castRay(SP.p,_v,d+0.004)){surfTo(HIT.n.clone(),HIT.p.clone());SP.v.set(0,0,0);if(SP.airT>0.25)sfx('land');}
      else SP.p.addScaledVector(SP.v,dt);}
  }
  else if(SP.mode==='zip'){
    _v.subVectors(SP.zipP,SP.p);const dist=_v.length();
    SP.zipSpd=Math.min(4.2,SP.zipSpd+dt*14);
    const st=SP.zipSpd*dt;
    if(dist<=st+0.004){surfTo(SP.zipN.clone(),SP.zipP.clone());sfx('land');webs.length=0;}
    else{_v.divideScalar(dist);SP.p.addScaledVector(_v,st);moved=st;
      // face the travel direction a bit
      _qq.setFromUnitVectors(SP.n,SP.zipN);_tq.identity().slerp(_qq,Math.min(1,dt*6));SP.n.applyQuaternion(_tq).normalize();SP.f.applyQuaternion(_tq);SP.f.addScaledVector(SP.n,-SP.f.dot(SP.n)).normalize();}
  }
  // out of the room (should not happen): back to the rug
  if(SP.p.x<HB.x0-0.2||SP.p.x>HB.x1+0.2||SP.p.z<HB.z0-0.2||SP.p.z>HB.z1+0.2||SP.p.y<-0.3||SP.p.y>H+0.3){resetPos();}
  moveAmt=lerp(moveAmt,clamp(moved/dt/SPEED,0,1.6),Math.min(1,dt*10));
  gaitPh+=moved/0.05;
  // pose
  orientTarget();
  if(SP.mode==='fly'){ // lean: speed tips the nose down, turning and side drift bank the body
    _b.set(SP.f.x,0,SP.f.z).normalize();const vf=SP.v.dot(_b),vr=SP.v.x*-_b.z+SP.v.z*_b.x;
    flyLean.x+=(clamp(vf*0.28,-0.5,0.5)-flyLean.x)*Math.min(1,dt*6);flyLean.z+=(clamp(spYawR*0.16+vr*0.3,-0.6,0.6)-flyLean.z)*Math.min(1,dt*6);
    _qq.setFromEuler(_fe.set(flyLean.x+Math.sin(spT*2.3)*0.03,0,flyLean.z,'YXZ'));_tq.multiply(_qq);}
  spQ.slerp(_tq,Math.min(1,dt*(SP.mode==='surf'?16:8)));
  spider.position.copy(SP.p);spider.quaternion.copy(spQ);
  animLegs(dt,SP.mode!=='surf',inp.yaw);animWings(dt,SP.mode==='fly',SP.v.length());
  spider.visible=!(SP.inv>0&&Math.floor(SP.inv*12)%2===0);
  // blob shadow on the surface
  if(SP.mode==='surf'){blob.visible=true;blob.position.copy(SP.p).addScaledVector(SP.n,0.0012);_qq.setFromUnitVectors(V3(0,0,1),SP.n);blob.quaternion.copy(_qq);}
  else{_neg.set(0,-1,0);if(castRay(SP.p,_neg,1.5)){blob.visible=true;blob.position.copy(HIT.p).addScaledVector(HIT.n,0.0012);_qq.setFromUnitVectors(V3(0,0,1),HIT.n);blob.quaternion.copy(_qq);}else blob.visible=false;}
  SP.safe=onRug(SP.p)&&SP.mode==='surf';
  SP.inPack=inPack(SP.p);
}
const flyLean={x:0,z:0},_fe=new THREE.Euler();
function resetPos(){SP.p.copy(START.p);SP.n.set(0,1,0);SP.f.copy(START.f);SP.mode='surf';SP.v.set(0,0,0);camSnap=true;legSnap=true;toast('Паук вернулся на ковёр');}

/* ---------- Camera: behind the spider, «up» follows the surface ---------- */
const CAM={pos:V3(),up:V3(0,1,0),aim:V3()};let camSnap=true;
const _piv=new THREE.Vector3(),_des=new THREE.Vector3(),_back=new THREE.Vector3();
function updCamera(dt){
  const n=SP.mode==='air'?UP:SP.n;
  CAM.up.lerp(n,camSnap?1:Math.min(1,dt*5)).normalize();
  // aim direction = heading pitched toward the surface normal
  const c=Math.cos(SP.pitch),s=Math.sin(SP.pitch);
  CAM.aim.copy(SP.f).multiplyScalar(c).addScaledVector(SP.n,s).normalize();
  _piv.copy(SP.p).addScaledVector(SP.n,0.05);
  const dist=S.camd;
  // the camera stays behind the spider; when aiming up it does not dive under it, it just looks up
  const pc=Math.min(SP.pitch,-0.08);
  _back.copy(SP.f).multiplyScalar(-Math.cos(pc)).addScaledVector(SP.n,-Math.sin(pc)).normalize();
  let dd=dist;
  if(castRay(_piv,_back,dist+0.02))dd=Math.max(0.03,HIT.t-0.015);
  _des.copy(_piv).addScaledVector(_back,dd);
  if(camSnap){CAM.pos.copy(_des);camSnap=false;}else CAM.pos.lerp(_des,Math.min(1,dt*14));
  // never let the smoothed camera sit behind a wall
  _v.subVectors(CAM.pos,_piv);const l=_v.length();if(l>1e-4){_v.divideScalar(l);if(castRay(_piv,_v,l+0.01))CAM.pos.copy(_piv).addScaledVector(_v,Math.max(0.02,HIT.t-0.012));}
  camera.position.copy(CAM.pos);
  const fv=72+(SP.mode==='fly'?Math.min(10,SP.v.length()*4.5):0);if(Math.abs(camera.fov-fv)>0.05){camera.fov+=(fv-camera.fov)*Math.min(1,dt*4);camera.updateProjectionMatrix();}
  _m4.lookAt(CAM.pos,_v2.copy(CAM.pos).add(CAM.aim),CAM.up);camera.quaternion.setFromRotationMatrix(_m4);
}

/* ---------- Web strands ---------- */
const webs=[];  // {a:fn→Vector3, b:fn→Vector3, life, t}
const webMat=new THREE.MeshBasicMaterial({color:0xf4f8ff,transparent:true,opacity:.9});if(HDR_OK)webMat.color.setRGB(1.7,1.8,2.1);   // brighter than white: the silk catches the light and glows a little
const webPool=[];for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,5),webMat);m.visible=false;m.frustumCulled=false;scene.add(m);webPool.push(m);}
const webTip=new THREE.Vector3();
function addWeb(a,b,life){webs.push({a,b,life:life||0.35,t:0});if(webs.length>4)webs.shift();}
function updWebs(dt){
  webPool.forEach(m=>m.visible=false);
  for(let i=webs.length-1;i>=0;i--){const w=webs[i];w.t+=dt;if(w.life>0&&w.t>w.life){webs.splice(i,1);continue;}}
  webs.forEach((w,i)=>{const m=webPool[i];const A=w.a(),B=w.b();const grow=Math.min(1,w.t/0.07);
    webTip.copy(A).lerp(B,grow);_dir.subVectors(webTip,A);const l=_dir.length();if(l<1e-4)return;
    m.visible=true;m.position.copy(A).addScaledVector(_dir,0.5);_qq.setFromUnitVectors(UP,_dir.divideScalar(l));m.quaternion.copy(_qq);m.scale.set(0.0007,l,0.0007);});
}
const spMouth=()=>_a.copy(SP.p).addScaledVector(SP.n,0.012).addScaledVector(SP.f,0.012).clone();

/* ---------- Things to pull: loose bricks, pencil, ball, toy car, sock, teddy ---------- */
const ITEMS=[];
function item(kind,mesh,x,y,z,r,o){o=o||{};mesh.traverse(m=>{if(m.isMesh){m.castShadow=SHADOWS;m.receiveShadow=SHADOWS;m.material=DY(m.material);}});
  if(mesh.isGroup)bakeGroup(mesh);const it={kind,mesh,r,pos:V3(x,y+r,z),vel:V3(),rest:true,state:'free',big:!!o.big,name:o.name||kind,spin:V3()};mesh.position.copy(it.pos);scene.add(mesh);ITEMS.push(it);return it;}
function buildItems(){
  const sg=studGeo();
  const bk=(c)=>{const g=new THREE.Group();const mt=std({color:c,roughness:.28});mt.envMapIntensity=1.2;const b=new THREE.Mesh(rboxGeo(0.0628,0.0374,0.0308,0.0028),mt);g.add(b);
    for(let i=0;i<2;i++){const s=new THREE.Mesh(sg,mt);s.position.set(-0.016+i*0.032,0.0184,0);g.add(s);}return g;};
  item('brick',bk(0xe53935),1.75,0,2.1,0.022,{name:'кубик'});
  item('brick',bk(0x43a047),1.2,0,1.5,0.022,{name:'кубик'});
  item('brick',bk(0xfdd835),3.2,0,1.4,0.022,{name:'кубик'});
  item('brick',bk(0x1e88e5),2.4,0,1.2,0.022,{name:'кубик'});
  item('brick',bk(0xfb8c00),0.9,0,2.8,0.022,{name:'кубик'});
  item('brick',bk(0xf48fb1),2.7,0.75,0.45,0.022,{name:'кубик'});
  // a hexagonal pencil: painted body, bare wood cone, graphite tip, metal band and eraser
  const pen=new THREE.Group();const pcy=(r1,r2,l,seg,mt,x)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,l,seg),mt);m.rotation.z=-Math.PI/2;m.position.x=x;pen.add(m);return m;};
  pcy(0.004,0.004,0.14,6,std({color:0xe2a400,roughness:.35}),0);pcy(0.0012,0.004,0.013,6,std({color:0xe2c49a,roughness:.8}),0.0765);pcy(0.0001,0.0012,0.004,6,std({color:0x2a2a2e,roughness:.4}),0.085);
  pcy(0.0042,0.0042,0.009,12,std({color:0xc9ccd2,roughness:.3,metalness:.9}),-0.0745);pcy(0.0038,0.0038,0.008,12,std({color:0xd9808a,roughness:.9}),-0.083);
  item('pencil',pen,2.15,0,1.0,0.008,{name:'карандаш'});
  // a rubber ball with a stripe
  const ballTex=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#2e7dd8';g.fillRect(0,0,w,h);g.fillStyle='#f4f1e8';g.fillRect(0,h*0.42,w,h*0.16);g.fillStyle='#e53935';g.fillRect(0,h*0.40,w,h*0.03);g.fillRect(0,h*0.57,w,h*0.03);});
  const ball=new THREE.Mesh(new THREE.SphereGeometry(0.032,32,20),std({map:ballTex,roughness:.32}));ball.rotation.z=0.5;item('ball',ball,0.8,0,3.2,0.032,{name:'мячик'});
  // a toy car: rounded body, cabin with dark windows, wheels with hubs, headlights
  const car=new THREE.Group();const cm=std({color:0xe53935,roughness:.25,metalness:.35});cm.envMapIntensity=1.3;
  const cb=new THREE.Mesh(rboxGeo(0.072,0.02,0.036,0.006),cm);cb.position.y=0.007;car.add(cb);
  const cab=new THREE.Mesh(rboxGeo(0.036,0.018,0.031,0.006),cm);cab.position.set(-0.006,0.0235,0);car.add(cab);
  const gm=std({color:0x1a2530,roughness:.08,metalness:.4});const wn=new THREE.Mesh(rboxGeo(0.0365,0.0105,0.0275,0.003),gm);wn.position.set(-0.006,0.0245,0);wn.scale.set(1.012,1,1.14);car.add(wn);
  const wn2=new THREE.Mesh(rboxGeo(0.03,0.0105,0.026,0.003),gm);wn2.position.set(-0.006,0.0245,0);wn2.scale.set(1.25,1,0.9);car.add(wn2);
  const tyre=std({color:0x15151a,roughness:.85}),hub=std({color:0xd0d3d8,roughness:.3,metalness:.9});
  for(const [x,z] of [[0.022,0.0185],[-0.022,0.0185],[0.022,-0.0185],[-0.022,-0.0185]]){const w=new THREE.Mesh(new THREE.TorusGeometry(0.0066,0.0034,10,20),tyre);w.position.set(x,-0.002,z);car.add(w);
    const hb=new THREE.Mesh(new THREE.CylinderGeometry(0.0042,0.0042,0.0062,14),hub);hb.rotation.x=Math.PI/2;hb.position.set(x,-0.002,z);car.add(hb);}
  for(const z of [-0.011,0.011]){const hl=new THREE.Mesh(new THREE.SphereGeometry(0.0034,10,8),std({color:0xfff6d0,emissive:0xfff0b0,emissiveIntensity:.6,roughness:.1}));hl.position.set(0.0355,0.009,z);hl.scale.x=0.4;car.add(hl);}
  item('car',car,1.55,0,2.5,0.02,{name:'машинку'});
  // a knitted sock: a soft bent tube with a ribbed cuff
  const sock=new THREE.Group();const skm=std({color:0x9aa0a8,normalMap:NM('knit_n'),normalScale:ns(.8),roughness:1,fuzz:[0.2,0.2,0.2,2]});
  const s1=new THREE.Mesh(new THREE.SphereGeometry(0.04,20,14),skm);s1.scale.set(1.5,0.33,0.72);s1.position.x=0.012;sock.add(s1);
  const s2=new THREE.Mesh(new THREE.SphereGeometry(0.034,20,14),skm);s2.scale.set(0.8,0.36,1.25);s2.position.set(-0.04,0,0.026);sock.add(s2);
  const s3=new THREE.Mesh(new THREE.CylinderGeometry(0.026,0.026,0.02,18),std({color:0x5f6a78,normalMap:NM('knit_n'),normalScale:ns(1),roughness:1}));s3.rotation.x=Math.PI/2;s3.scale.set(1,1,0.45);s3.position.set(-0.04,0,0.07);sock.add(s3);
  item('sock',sock,3.45,0,1.7,0.016,{name:'носок'});
  // a teddy bear with plush fur, muzzle, button eyes and a bow
  const bear=new THREE.Group();const bm=std({color:0x8a5630,normalMap:NM('fur_n'),normalScale:ns(1),roughness:1,fuzz:[0.32,0.24,0.16,1.8]}),bl=std({color:0xd2ab82,normalMap:NM('fur_n'),normalScale:ns(.8),roughness:1,fuzz:[0.25,0.22,0.18,1.8]});
  const bs=(r,mt,x,y,z,sx,sy,sz)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),mt);m.position.set(x,y,z);m.scale.set(sx||1,sy||1,sz||1);bear.add(m);return m;};
  bs(0.05,bm,0,0,0,1,1.15,0.92);bs(0.03,bl,0,-0.004,0.03,1,1.15,0.6);bs(0.037,bm,0,0.072,0,1.05,0.98,0.98);bs(0.0165,bl,0,0.064,0.029,1.2,0.9,0.9);
  bs(0.005,M.black,0,0.068,0.044,1.3,0.9,0.8);
  for(const s of [-1,1]){bs(0.014,bm,s*0.027,0.103,0,1,1,0.6);bs(0.008,bl,s*0.027,0.103,0.005,1,1,0.5);
    bs(0.018,bm,s*0.052,0.012,0.012,0.95,1.6,0.95).rotation.z=s*0.5;bs(0.021,bm,s*0.03,-0.05,0.024,1,1,1.35);bs(0.012,bl,s*0.03,-0.05,0.05,1,1,0.4);
    const ey=bs(0.0042,phys({color:lin(0x050505),roughness:.05,clearcoat:1}),s*0.0135,0.08,0.031);}
  const bow=std({color:0xd23a3a,roughness:.6});for(const s of [-1,1]){const b=new THREE.Mesh(new THREE.ConeGeometry(0.011,0.02,10),bow);b.rotation.z=s*Math.PI/2;b.position.set(s*0.011,0.043,0.034);b.scale.z=0.5;bear.add(b);}
  bs(0.005,bow,0,0.043,0.036);
  item('bear',bear,3.45,0.44,3.75,0.06,{big:true,name:'мишку'});
}
const _iv=new THREE.Vector3();
function updItems(dt){
  for(const it of ITEMS){
    if(it.state==='held'){it.mesh.position.copy(SP.p).addScaledVector(SP.n,0.04+it.r).addScaledVector(SP.f,-0.004);it.mesh.quaternion.copy(spQ);it.pos.copy(it.mesh.position);continue;}
    if(it.state==='pulled'){const tgt=_iv.copy(SP.p).addScaledVector(SP.n,0.03);_v.subVectors(tgt,it.pos);const d=_v.length();const st=(it.big?1.6:2.8)*dt;
      if(d<0.05+it.r*0.5){webs.length=0;if(it.big){it.state='free';it.rest=false;it.vel.set(0,0.3,0);toast('Мишка слишком большой, его не унести');}
        else{it.state='held';SP.held=it;sfx('grab');}}
      else{it.pos.addScaledVector(_v,Math.min(1,st/d));it.mesh.position.copy(it.pos);it.mesh.rotation.y+=dt*6;}continue;}
    if(it.rest)continue;
    it.vel.y-=9.8*dt;it.pos.addScaledVector(it.vel,dt);
    const nrm=sphereResolve(it.pos,it.r);
    if(nrm.lengthSq()>0){nrm.normalize();const vn=it.vel.dot(nrm);if(vn<0){it.vel.addScaledVector(nrm,-vn*(it.kind==='ball'?1.7:1.3));it.vel.multiplyScalar(it.kind==='ball'?0.9:0.6);
        if(-vn>0.6)sfx('tap');}
      if(nrm.y>0.7&&it.vel.lengthSq()<0.004){it.rest=true;it.vel.set(0,0,0);}}
    if(it.state==='thrown'&&it.vel.lengthSq()<1)it.state='free';
    it.mesh.position.copy(it.pos);it.mesh.rotation.x+=it.vel.z*dt*20;it.mesh.rotation.z-=it.vel.x*dt*20;
    if(it.pos.y<-0.5){it.pos.set(2.6,0.1,1.5);it.vel.set(0,0,0);}
  }
}

/* ---------- Flies ---------- */
const FLY_SPOTS=[[0.95,1.75,-0.17],[3.55,1.5,-0.17],[2.3,1.62,0.12],[2.35,2.42,2.05],[4.42,2.3,0.45],[4.2,0.09,3.0],[2.55,0.16,0.35],[2.95,1.55,3.95],
  [0.12,1.45,1.9],[0.18,2.2,3.5],[0.3,2.5,3.8],[1.4,0.12,3.55],[4.6,1.85,3.0],[3.9,1.05,-0.05]];
// flies in the rest of the house («Муха» coordinates + offset): bedroom, corridor, living room, kitchen, front hall
const FLY_HOUSE=[[0.32,1.0,0.75],[1.1,0.95,0.05],[2.75,0.55,0.3],[2.6,0.82,3.05],[0.7,2.54,3.7],[3.0,1.2,6.8],
  [3.6,0.42,11.95],[5.25,2.12,8.5],[8.4,0.66,12.6],[6.4,0.62,11.8],[5.1,2.28,10.75],[7.6,0.4,9.4],
  [-1.4,0.92,8.8],[-2.3,1.0,9.75],[0.25,1.05,10.85],[1.2,1.98,8.1],
  [-1.6,1.2,11.62],[0,1.0,13.58],[-1.85,1.95,13.2],[1.12,1.72,11.63]].map(s=>[s[0]+HOX,s[1],s[2]+HOZ]);
const FLIES=[];let flyEaten=0,flyGoal=14;
const flyBody=std({color:0x1a2a3a,roughness:.22,metalness:.75}),flyLeg=flyBody;let flyWing=null;
const flyEye=std({color:0x9a1c10,roughness:.2});
const flyWingTex=canvasTex(64,32,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='rgba(215,232,255,0.55)';g.beginPath();g.ellipse(w*0.5,h*0.5,w*0.48,h*0.42,0,0,7);g.fill();g.strokeStyle='rgba(60,70,90,0.7)';g.lineWidth=1;
  for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(2,h*0.5);g.quadraticCurveTo(w*0.5,h*0.5+i*5,w-3,h*0.5+i*3.5);g.stroke();}});
function makeFly(gold){if(!flyWing)flyWing=new THREE.MeshBasicMaterial({map:flyWingTex,transparent:true,side:THREE.DoubleSide,depthWrite:false});const g=new THREE.Group();const bm=gold?DY(M.gold):flyBody;
  const ab=new THREE.Mesh(new THREE.SphereGeometry(0.0038,14,10),bm);ab.scale.set(1,0.9,1.55);ab.position.z=-0.0035;g.add(ab);
  const th=new THREE.Mesh(new THREE.SphereGeometry(0.0034,12,10),bm);th.position.set(0,0.0006,0.0022);g.add(th);
  const h=new THREE.Mesh(new THREE.SphereGeometry(0.0024,12,8),bm);h.position.z=0.0062;g.add(h);
  for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(0.0017,10,8),gold?DY(M.gold):flyEye);e.position.set(s*0.0016,0.0006,0.0068);g.add(e);
    for(let k=0;k<3;k++){const l=new THREE.Mesh(new THREE.CylinderGeometry(0.00018,0.00018,0.006,4),flyLeg);l.position.set(s*0.0035,-0.0032,0.003-k*0.0028);l.rotation.z=s*0.7;g.add(l);}}
  const wg=new THREE.PlaneGeometry(0.0105,0.005);wg.translate(0.0052,0,0);wg.rotateX(-Math.PI/2);
  const w1=new THREE.Mesh(wg,flyWing),w2=new THREE.Mesh(wg,flyWing);w1.position.set(0.001,0.0034,0.001);w2.position.set(-0.001,0.0034,0.001);w1.rotation.y=0.9;w2.rotation.y=Math.PI-0.9;g.add(w1);g.add(w2);g.userData.w=[w1,w2];
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:texGlow,color:gold?0xffd060:0xfff4c0,transparent:true,opacity:gold?.8:.28,depthWrite:false}));glow.scale.set(0.05,0.05,1);g.userData.det=g.children.filter(c=>c!==ab&&c!==w1&&c!==w2);g.userData.lod=2;g.add(glow);
  bakeGroup(g,[w1,w2]);g.traverse(o=>{if(o.isMesh)o.castShadow=false;});scene.add(g);return g;}
function buildFlies(){FLY_SPOTS.forEach((s,i)=>FLIES.push({home:V3(s[0],s[1],s[2]),pos:V3(),mesh:makeFly(false),ph:i*1.7,eaten:false,pull:false}));
  FLY_HOUSE.forEach((s,i)=>FLIES.push({home:V3(s[0],s[1],s[2]),pos:V3(),mesh:makeFly(false),ph:i*2.3+1,eaten:false,pull:false,house:true}));
  const P=PACK;FLIES.push({home:V3((P.x0+P.x1)/2,P.y0+0.08,(P.z0+P.z1)/2),pos:V3(),mesh:makeFly(true),ph:0,eaten:false,pull:false,gold:true});}
function resetFlies(){flyEaten=0;const all=mode!=='hunt';flyGoal=all?FLY_SPOTS.length+FLY_HOUSE.length:FLY_SPOTS.length;
  FLIES.forEach(f=>{f.eaten=!!f.house&&!all;f.pull=false;f.mesh.visible=!f.eaten;f.mesh.scale.setScalar(f.gold?1.6:1);});}
function updFlies(dt,t){
  const sp=_a.copy(SP.p).addScaledVector(SP.n,0.015);
  for(const f of FLIES){if(f.eaten)continue;
    if(f.pull){_v.subVectors(sp,f.pos);const d=_v.length();if(d<0.02){eatFly(f);continue;}f.pos.addScaledVector(_v,Math.min(1,3.2*dt/d));}
    else{const r=f.gold?0.03:0.045;f.pos.set(f.home.x+Math.sin(t*1.3+f.ph)*r,f.home.y+Math.sin(t*2.3+f.ph)*0.02,f.home.z+Math.cos(t*1.7+f.ph)*r);
      if(f.pos.distanceTo(sp)<0.04)eatFly(f);}
    // far flies are a glowing dot: body and wings within 9 m, legs, eyes and head only within 1 m (a fly is 14 separate parts)
    {const d2=f.pos.distanceToSquared(camera.position),lod=d2<1?2:d2<81?1:0,u=f.mesh.userData;
      if(lod!==u.lod){u.lod=lod;for(const c of u.det)c.visible=lod>1;for(const c of f.mesh.children)if(u.det.indexOf(c)<0&&!c.isSprite)c.visible=lod>0;}
      if(!lod){f.mesh.position.copy(f.pos);continue;}}
    f.mesh.position.copy(f.pos);f.mesh.rotation.y=Math.atan2(Math.cos(t*1.3+f.ph),-Math.sin(t*1.7+f.ph));
    const fl=Math.sin(t*90)*0.7+0.2;f.mesh.userData.w[0].rotation.z=fl;f.mesh.userData.w[1].rotation.z=fl;}
}

/* ---------- The cat: a grey tabby. Smooth lathe torso, two-joint legs with paws, a real face (cheeks, whisker pads,
   glossy eyes with slit pupils that widen when hunting, blinking), ears that fold back, a tail chain. Fur = striped
   texture + strand normals + a soft rim. ---------- */
const cat=new THREE.Group();scene.add(cat);
const catMat=std({map:TX('fur_a'),normalMap:NM('fur_n'),normalScale:ns(.9),roughness:.92,fuzz:[0.2,0.185,0.165,2.0]});
const catPlain=std({map:TX('fur_b'),normalMap:NM('fur_n'),normalScale:ns(.9),roughness:.92,fuzz:[0.2,0.185,0.165,2.0]});
const catWhite=std({color:0xf0ece4,normalMap:NM('fur_n'),normalScale:ns(.7),roughness:.95,fuzz:[0.16,0.16,0.155,2.0]});
const catDark=std({color:0x3a332e,roughness:.95,fuzz:[0.3,0.28,0.25,1.8]});
const catPink=std({color:0xd9929a,roughness:.55});
const catEye=phys({color:lin(0xa8d436),emissive:lin(0x2c4a00),emissiveIntensity:.5,roughness:.08,metalness:0,clearcoat:1,clearcoatRoughness:.04});
const catPupil=phys({color:lin(0x040404),roughness:.05,metalness:0,clearcoat:1,clearcoatRoughness:.03});
const CATP={legs:[],knees:[],tail:[],head:null,body:null,earL:null,earR:null,pupils:[],eyes:[],torso:null,blink:2};
(function buildCat(){
  const uvS=(g,su,sv)=>{const a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*su,a.getY(i)*sv);return g;};
  const sph=(r,m,x,y,z,sx,sy,sz,par,su,sv)=>{const o=new THREE.Mesh(uvS(new THREE.SphereGeometry(r,Q>1?26:18,Q>1?16:12),su||2,sv||1),m);o.position.set(x,y,z);o.scale.set(sx||1,sy||1,sz||1);(par||cat).add(o);return o;};
  CATP.body=new THREE.Group();cat.add(CATP.body);
  // torso: a profile spun around the spine (rump → belly → chest), a bit taller than wide
  const prof=[[0,-0.19],[0.035,-0.185],[0.062,-0.165],[0.082,-0.125],[0.088,-0.08],[0.084,-0.02],[0.083,0.04],[0.089,0.09],[0.083,0.135],[0.064,0.17],[0.036,0.19],[0,0.195]];
  const pts=[];for(let i=0;i<prof.length-1;i++){for(let k=0;k<4;k++){const t=k/4,a=prof[Math.max(0,i-1)],b=prof[i],c=prof[i+1],d=prof[Math.min(prof.length-1,i+2)];   // Catmull-Rom for a smooth outline
      const cr=(p0,p1,p2,p3)=>0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t);pts.push(new THREE.Vector2(Math.max(0,cr(a[0],b[0],c[0],d[0])),cr(a[1],b[1],c[1],d[1])));}}
  pts.push(new THREE.Vector2(0,0.195));
  const tg=uvS(new THREE.LatheGeometry(pts,28),3,2.2);tg.rotateX(Math.PI/2);
  CATP.torso=new THREE.Mesh(tg,catMat);CATP.torso.position.set(0,0.205,-0.01);CATP.torso.scale.set(0.9,1.02,1);CATP.body.add(CATP.torso);
  sph(0.05,catWhite,0,0.165,0.155,1,1.25,0.62,CATP.body);                                  // white bib
  sph(0.062,catMat,0,0.245,0.16,1,1.05,1.05,CATP.body,2,1.5).rotation.x=-0.6;             // neck
  // head
  const head=new THREE.Group();head.position.set(0,0.3,0.215);CATP.body.add(head);CATP.head=head;
  sph(0.066,catPlain,0,0,0,1.1,0.94,1.0,head,2,1.5);
  for(const s of [-1,1])sph(0.034,catPlain,s*0.036,-0.02,0.022,1.05,0.9,1,head,1,1);        // cheeks
  for(const s of [-1,1])sph(0.0215,catWhite,s*0.0135,-0.0255,0.056,1.12,0.86,0.9,head);     // whisker pads
  sph(0.0165,catWhite,0,-0.043,0.047,1.15,0.8,1,head);                                      // chin
  sph(0.0075,catPink,0,-0.0105,0.0715,1.35,0.8,0.8,head);                                   // nose
  sph(0.012,catDark,0,0.045,0.03,2.6,0.5,1.6,head).rotation.x=0.5;                          // darker forehead
  for(const s of [-1,1]){
    const eg=new THREE.ConeGeometry(0.037,0.07,18,1,true);eg.scale(1,1,0.42);
    const ear=new THREE.Group();ear.add(new THREE.Mesh(eg,catPlain));ear.position.set(s*0.04,0.056,-0.006);ear.rotation.z=-s*0.36;ear.rotation.y=-s*0.25;head.add(ear);catPlain.side=THREE.DoubleSide;
    const ig=new THREE.ConeGeometry(0.026,0.05,14);ig.scale(1,1,0.3);const inn=new THREE.Mesh(ig,catPink);inn.position.set(0,-0.006,0.0075);ear.add(inn);
    const tip=new THREE.Mesh(new THREE.ConeGeometry(0.008,0.016,10),catDark);tip.position.y=0.029;tip.scale.z=0.45;ear.add(tip);
    if(s<0)CATP.earL=ear;else CATP.earR=ear;
    const eyeG=new THREE.Group();eyeG.position.set(s*0.0275,0.008,0.0535);eyeG.rotation.y=s*0.22;head.add(eyeG);CATP.eyes.push(eyeG);
    const eye=new THREE.Mesh(new THREE.SphereGeometry(0.0185,22,16),catEye);eye.scale.set(1,0.92,0.6);eyeG.add(eye);
    const pup=new THREE.Mesh(new THREE.SphereGeometry(0.0185,16,12),catPupil);pup.scale.set(0.25,0.86,0.62);pup.position.z=0.0007;eyeG.add(pup);CATP.pupils.push(pup);
    const gl=new THREE.Mesh(new THREE.SphereGeometry(0.0022,8,6),new THREE.MeshBasicMaterial({color:0xffffff}));gl.position.set(0.0045,0.0065,0.0102);eyeG.add(gl);
    const lid=new THREE.Mesh(new THREE.TorusGeometry(0.0182,0.0016,8,26),catDark);lid.scale.set(1,0.92,0.6);lid.position.z=0.0012;eyeG.add(lid);     // dark rim
    for(let w=0;w<4;w++){const wg=new THREE.CylinderGeometry(0.00015,0.00055,0.088,4);wg.translate(0,0.044,0);const wh=new THREE.Mesh(wg,new THREE.MeshBasicMaterial({color:0xf4f2ee}));
      wh.rotation.z=-s*(Math.PI/2+(w-1.5)*0.17);wh.rotation.y=s*0.12;wh.position.set(s*0.022,-0.022-w*0.004,0.062);head.add(wh);}
  }
  // legs: hip → upper leg → knee → lower leg → paw with toes and a white sock
  const up=uvS(new THREE.CylinderGeometry(0.027,0.021,0.105,14),1,1);up.translate(0,-0.05,0);
  const lo=uvS(new THREE.CylinderGeometry(0.0205,0.017,0.09,14),1,1);lo.translate(0,-0.045,0);
  [[-0.052,0.115,0],[0.052,0.115,0],[-0.056,-0.125,1],[0.056,-0.125,1]].forEach(([x,z,rear])=>{const g=new THREE.Group();g.position.set(x,0.2,z);CATP.body.add(g);
    if(rear)sph(0.05,catMat,0,-0.012,0.004,0.78,1.22,1.12,g,1.5,1);else sph(0.034,catMat,0,-0.005,0,0.95,1.3,1,g,1,1);
    g.add(new THREE.Mesh(up,catMat));
    const kn=new THREE.Group();kn.position.y=-0.1;g.add(kn);sph(0.0212,catMat,0,0,0,1,1,1,kn,1,1);
    kn.add(new THREE.Mesh(lo,catMat));
    sph(0.0235,catWhite,0,-0.088,0.008,1,0.62,1.38,kn);
    for(let t=-1;t<=1;t++)sph(0.0088,catWhite,t*0.0125,-0.0915,0.036-Math.abs(t)*0.004,1,0.8,1.1,kn);
    CATP.legs.push(g);CATP.knees.push(kn);});
  // tail: a chain of overlapping segments, dark rings come from the texture, dark tip
  let par=CATP.body;
  for(let i=0;i<9;i++){const g=new THREE.Group();g.position.set(0,i?0:0.235,i?0.036:-0.185);par.add(g);
    const r=0.0205-i*0.0009;const cg=uvS(new THREE.CylinderGeometry(r-0.0009,r,0.04,12),1,0.35);cg.rotateX(Math.PI/2);cg.translate(0,0,0.018);
    g.add(new THREE.Mesh(cg,i>=7?catDark:catMat));const s=new THREE.Mesh(new THREE.SphereGeometry(r,12,8),i>=7?catDark:catMat);g.add(s);
    if(i===8){const e=new THREE.Mesh(new THREE.SphereGeometry(r-0.0009,12,8),catDark);e.position.z=0.038;g.add(e);}
    CATP.tail.push(g);par=g;}
  CATP.tail[0].rotation.x=Math.PI*0.85;
  cat.traverse(o=>{if(o.isMesh){o.castShadow=SHADOWS;o.receiveShadow=SHADOWS;o.material=DY(o.material);}});
  // fewer draw calls: fuse everything that moves together
  CATP.tail.forEach((g,i)=>bakeGroup(g,i<8?[CATP.tail[i+1]]:null));CATP.legs.forEach((g,i)=>{bakeGroup(CATP.knees[i]);bakeGroup(g,[CATP.knees[i]]);});
  bakeGroup(CATP.earL);bakeGroup(CATP.earR);bakeGroup(head,[CATP.earL,CATP.earR].concat(CATP.eyes));bakeGroup(CATP.body,[head,CATP.tail[0],CATP.torso].concat(CATP.legs));
  const cb=new THREE.Mesh(new THREE.PlaneGeometry(0.42,0.62),new THREE.MeshBasicMaterial({map:texBlob,transparent:true,depthWrite:false,opacity:.55}));cb.rotation.x=-Math.PI/2;cb.position.y=0.002;cb.renderOrder=2;cat.add(cb);
})();

/* ---------- Navigation grid on the floor (10 cm cells) ---------- */
const CELL=0.1,NX=Math.ceil(W/CELL),NZ=Math.ceil(D/CELL);
const block=new Uint8Array(NX*NZ);   // 1 = furniture, 2 = rug (safe zone, the cat refuses to step on it)
function buildGrid(){const R=0.13;
  for(let i=0;i<NX;i++)for(let k=0;k<NZ;k++){const x=(i+0.5)*CELL,z=(k+0.5)*CELL;let b=0;
    if(x<R||x>W-R||z<R||z>D-R)b=1;
    for(const f of FOOT)if(x>f.x0-R&&x<f.x1+R&&z>f.z0-R&&z<f.z1+R){b=1;break;}
    if(!b&&x>RUG.x0-0.08&&x<RUG.x1+0.08&&z>RUG.z0-0.08&&z<RUG.z1+0.08)b=2;
    block[i+k*NX]=b;}}
const cellOf=(x,z)=>[clamp(Math.floor(x/CELL),0,NX-1),clamp(Math.floor(z/CELL),0,NZ-1)];
function nearestFree(x,z){const [ci,ck]=cellOf(x,z);if(!block[ci+ck*NX])return [ci,ck];
  for(let r=1;r<20;r++){let best=null,bd=1e9;
    for(let i=ci-r;i<=ci+r;i++)for(let k=ck-r;k<=ck+r;k++){if(i<0||k<0||i>=NX||k>=NZ)continue;if(Math.max(Math.abs(i-ci),Math.abs(k-ck))!==r)continue;
      if(!block[i+k*NX]){const d=(i-ci)*(i-ci)+(k-ck)*(k-ck);if(d<bd){bd=d;best=[i,k];}}}
    if(best)return best;}
  return [ci,ck];}
const flow=new Float32Array(NX*NZ);let flowKey=-1;
function buildFlow(ti,tk){const key=ti+tk*NX;if(key===flowKey)return;flowKey=key;
  flow.fill(1e9);const q=[key];flow[key]=0;let h=0;
  const nb=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.41],[1,-1,1.41],[-1,1,1.41],[-1,-1,1.41]];
  while(h<q.length){const c=q[h++];const ci=c%NX,ck=(c/NX)|0;
    for(const [di,dk,w] of nb){const i=ci+di,k=ck+dk;if(i<0||k<0||i>=NX||k>=NZ)continue;const j=i+k*NX;if(block[j])continue;
      if(di&&dk&&(block[ci+di+ck*NX]||block[ci+(ck+dk)*NX]))continue;
      const v=flow[c]+w;if(v<flow[j]-1e-6){flow[j]=v;q.push(j);}}}}
function flowDir(x,z,out){const [ci,ck]=cellOf(x,z);let best=flow[ci+ck*NX],bi=ci,bk=ck;
  for(let di=-1;di<=1;di++)for(let dk=-1;dk<=1;dk++){const i=ci+di,k=ck+dk;if(i<0||k<0||i>=NX||k>=NZ)continue;const v=flow[i+k*NX];if(v<best){best=v;bi=i;bk=k;}}
  out.set((bi+0.5)*CELL-x,0,(bk+0.5)*CELL-z);return best;}

/* ---------- Cat brain ----------
   Levels: -1 = floor, otherwise an index in PLAT (bed, desk, sills, chairs). The cat reaches 0.42 m above its level,
   jumps between floor and tops, never steps on the rug and cannot get into the backpack, under the big bed or onto the ceiling. */
const CAT_REACH=0.42;
const C={pos:V3(0.6,0,3.4),yaw:0,level:-1,state:'wander',t:0,goal:V3(),lost:0,cool:0,stuckT:0,jump:null,crouch:0,pounce:null,speed:0,watchT:0,meowT:3,seen:false,toy:null,scaredT:0,sleepT:0,anim:0,swipe:0,webCool:0};
const CATLV=()=>({1:{run:0.75,see:1.8,wind:0.55},2:{run:1.0,see:2.4,wind:0.45},3:{run:1.25,see:3.2,wind:0.35}}[S.cat]||{run:1,see:2.4,wind:0.45});
let catOn=true;
function levelY(l){return l<0?0:PLAT[l].y;}
function inRect(p,r,m){return p.x>r.x0-m&&p.x<r.x1+m&&p.z>r.z0-m&&p.z<r.z1+m;}
function resetCat(){C.pos.set(0.6,0,3.4);C.level=-1;C.state='wander';C.t=0;C.lost=0;C.cool=2;C.jump=null;C.pounce=null;C.yaw=Math.PI/2;C.toy=null;C.webCool=0;pickWander();cat.visible=catOn;}
function pickWander(){
  if(Math.random()<0.3&&PLAT.length){const l=(Math.random()*PLAT.length)|0;const p=PLAT[l];C.goal.set(rnd(p.x0+0.1,p.x1-0.1),p.y,rnd(p.z0+0.05,p.z1-0.05));C.goalLevel=l;}
  else{for(let i=0;i<30;i++){const x=rnd(0.3,W-0.3),z=rnd(0.3,D-0.3);const [ci,ck]=cellOf(x,z);if(!block[ci+ck*NX]){C.goal.set(x,0,z);break;}}C.goalLevel=-1;}
  C.t=rnd(5,9);}
// where can the cat get the spider from? → {level, x, z} or null
function spiderAccess(){
  if(SP.inPack||SP.safe)return null;
  const p=SP.p;
  let best=null;
  for(let l=-1;l<PLAT.length;l++){const y=levelY(l);if(p.y<y-0.03||p.y>y+CAT_REACH)continue;
    if(l<0){const [ci,ck]=nearestFree(p.x,p.z);const fx=(ci+0.5)*CELL,fz=(ck+0.5)*CELL;if(Math.hypot(fx-p.x,fz-p.z)>0.24||block[ci+ck*NX])continue;
      if(!best||y>=levelY(best.level))best={level:-1,x:fx,z:fz};}
    else{const r=PLAT[l];if(!inRect(p,r,0.16))continue;
      if(!best||y>levelY(best.level))best={level:l,x:clamp(p.x,r.x0,r.x1),z:clamp(p.z,r.z0,r.z1)};}}
  return best;}
function canSee(){const head=_a.set(C.pos.x,C.pos.y+0.32,C.pos.z);_v.subVectors(SP.p,head);const d=_v.length();if(d<1e-3)return true;_v.divideScalar(d);
  return !castRay(head,_v,d-0.02,b=>b.tag==='brick');}
function startJump(to,level){const from=C.pos.clone();C.jump={from,to:to.clone(),level,t:0,dur:0.42+Math.abs(to.y-from.y)*0.25};C.state=C.state==='hunt'?'hunt':C.state;sfx('catjump');}
const _g=new THREE.Vector3(),_fd=new THREE.Vector3();
// moves the cat toward (x,z) on level `lv`; returns distance left on the same level, or -1 while still changing level
function goTo(lv,x,z,spd,dt){
  if(C.jump)return -1;
  if(C.level!==lv){
    if(C.level>=0){ // jump down next to the platform, toward the goal
      const r=PLAT[C.level];const ox=clamp(x,r.x0-0.35,r.x1+0.35),oz=clamp(z,r.z0-0.35,r.z1+0.35);
      const [ci,ck]=nearestFree(ox,oz);startJump(V3((ci+0.5)*CELL,0,(ck+0.5)*CELL),-1);return -1;}
    // on the floor: walk to a free cell next to the platform, then jump up
    const r=PLAT[lv];const ex=clamp(C.pos.x,r.x0,r.x1),ez=clamp(C.pos.z,r.z0,r.z1);
    const tx=clamp(x,r.x0,r.x1),tz=clamp(z,r.z0,r.z1);
    const [ci,ck]=nearestFree(lerp(ex,tx,0.5),lerp(ez,tz,0.5));
    const ax=(ci+0.5)*CELL,az=(ck+0.5)*CELL;
    const dd=Math.hypot(ax-C.pos.x,az-C.pos.z);
    const near=Math.hypot(ex-C.pos.x,ez-C.pos.z)<0.4;
    if(dd<0.12||near){const lx=clamp(C.pos.x,r.x0+0.06,r.x1-0.06),lz=clamp(C.pos.z,r.z0+0.04,r.z1-0.04);startJump(V3(lx,r.y,lz),lv);return -1;}
    walkFloor(ax,az,spd,dt);return -1;}
  if(lv<0){walkFloor(x,z,spd,dt);return Math.hypot(x-C.pos.x,z-C.pos.z);}
  const r=PLAT[lv];const tx=clamp(x,r.x0,r.x1),tz=clamp(z,r.z0,r.z1);
  _g.set(tx-C.pos.x,0,tz-C.pos.z);const d=_g.length();if(d>0.02)steer(_g,spd,dt);
  C.pos.x=clamp(C.pos.x,r.x0,r.x1);C.pos.z=clamp(C.pos.z,r.z0,r.z1);return d;}
function walkFloor(x,z,spd,dt){const [ti,tk]=nearestFree(x,z);buildFlow(ti,tk);
  const v=flowDir(C.pos.x,C.pos.z,_fd);
  if(v<1.5){_fd.set(x-C.pos.x,0,z-C.pos.z);}
  if(_fd.lengthSq()>1e-6)steer(_fd,spd,dt);}
function steer(dir,spd,dt){dir.normalize();const want=Math.atan2(dir.x,dir.z);let dy=want-C.yaw;while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;
  C.yaw+=clamp(dy,-dt*7,dt*7);const k=Math.max(0.2,Math.cos(dy));C.speed=lerp(C.speed,spd*k,Math.min(1,dt*6));
  C.pos.x+=Math.sin(C.yaw)*C.speed*dt;C.pos.z+=Math.cos(C.yaw)*C.speed*dt;
  if(C.level<0){const [ci,ck]=cellOf(C.pos.x,C.pos.z);if(block[ci+ck*NX]===2&&C.state!=='scared'){C.pos.x-=Math.sin(C.yaw)*C.speed*dt;C.pos.z-=Math.cos(C.yaw)*C.speed*dt;}}}
function faceTo(x,z,dt){const want=Math.atan2(x-C.pos.x,z-C.pos.z);let dy=want-C.yaw;while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;C.yaw+=clamp(dy,-dt*6,dt*6);}
function catMsg(t){$('catMsg').textContent=t||'';}
function updCat(dt,t){
  if(!catOn){cat.visible=false;return;}
  const L=CATLV();
  C.cool-=dt;C.webCool-=dt;C.meowT-=dt;C.speed*=C.jump?1:1;
  let pose='walk';
  // jumping between levels overrides everything
  if(C.jump){const j=C.jump;j.t+=dt;const u=Math.min(1,j.t/j.dur);
    C.pos.lerpVectors(j.from,j.to,u);C.pos.y=lerp(j.from.y,j.to.y,u)+Math.sin(u*Math.PI)*(0.22+Math.abs(j.to.y-j.from.y)*0.3);
    faceTo(j.to.x,j.to.z,dt*2);
    if(u>=1){C.level=j.level;C.pos.y=levelY(j.level);C.jump=null;}
    pose='jump';}
  else if(C.state==='stuck'){C.stuckT-=dt;pose='stuck';catMsg('Кот запутался в паутине!');if(C.stuckT<=0){C.state='hunt';C.cool=0.8;catMsg('');}}
  else if(C.state==='scared'){C.scaredT-=dt;_g.set(C.pos.x-SP.p.x,0,C.pos.z-SP.p.z);const away=V3(C.pos.x+_g.x*3,0,C.pos.z+_g.z*3);goTo(-1,clamp(away.x,0.3,W-0.3),clamp(away.z,0.3,D-0.3),1.3,dt);pose='run';
    if(C.scaredT<=0){C.state='wander';pickWander();catMsg('');}}
  else if(C.state==='toy'){const it=C.toy;pose='run';
    if(!it||it.state==='held'||it.state==='pulled'){C.state='hunt';}
    else{const lv=it.pos.y<0.12?-1:C.level;const d=goTo(lv,it.pos.x,it.pos.z,1.1,dt);C.t-=dt;
      if(d>=0&&d<0.15&&it.rest){it.rest=false;it.vel.set(Math.sin(C.yaw)*0.9,0.4,Math.cos(C.yaw)*0.9);C.swipe=0.3;sfx('tap');}
      if(C.t<=0){C.state='hunt';C.toy=null;catMsg('');}}}
  else if(C.state==='sleep'){pose='sleep';C.sleepT-=dt;catMsg('Кот спит… тише');
    if(C.sleepT<=0||(SP.p.distanceTo(C.pos)<0.35)){C.state='wander';catMsg('');meow();}}
  else if(C.state==='crouch'){pose='crouch';C.crouch-=dt;faceTo(SP.p.x,SP.p.z,dt);
    if(C.crouch<=0){const acc=spiderAccess();
      if(acc&&acc.level===C.level){const tgt=SP.p.clone();const dir=_g.set(tgt.x-C.pos.x,0,tgt.z-C.pos.z);const dl=dir.length();
        const land=V3(tgt.x-dir.x/dl*0.17,levelY(C.level),tgt.z-dir.z/dl*0.17);
        if(C.level>=0){const r=PLAT[C.level];land.x=clamp(land.x,r.x0,r.x1);land.z=clamp(land.z,r.z0,r.z1);}
        else{const [ci,ck]=cellOf(land.x,land.z);if(block[ci+ck*NX]){land.x=C.pos.x+dir.x/dl*Math.max(0,dl-0.2);land.z=C.pos.z+dir.z/dl*Math.max(0,dl-0.2);}}
        C.pounce={from:C.pos.clone(),to:land,tgt,t:0};C.state='pounce';sfx('pounce');}
      else C.state='hunt';}}
  else if(C.state==='pounce'){pose='jump';const P=C.pounce;P.t+=dt;const u=Math.min(1,P.t/0.3);
    C.pos.lerpVectors(P.from,P.to,u);C.pos.y=P.from.y+Math.sin(u*Math.PI)*0.12;
    if(u>=1){C.swipe=0.35;
      const paw=V3(C.pos.x+Math.sin(C.yaw)*0.17,C.pos.y,C.pos.z+Math.cos(C.yaw)*0.17);
      const acc=spiderAccess();
      const dxz=Math.hypot(SP.p.x-paw.x,SP.p.z-paw.z);
      if(acc&&dxz<0.12&&SP.inv<=0&&SP.mode!=='zip')hitSpider();
      C.state='hunt';C.cool=0.9;}}
  else if(C.state==='wander'){pose='walk';C.t-=dt;
    const d=goTo(C.goalLevel,C.goal.x,C.goal.z,0.32,dt);
    if(d>=0&&d<0.1){pose='sit';C.speed=0;}
    if(C.t<=0){if(Math.random()<0.25&&S.cat!=='3'){C.state='sleep';C.sleepT=rnd(7,12);}else pickWander();}
    // notice the spider
    const dist=C.pos.distanceTo(SP.p);
    if(running&&SP.inv<=0&&(dist<0.8||(dist<L.see&&canSee()))&&spiderAccess()){C.state='hunt';C.lost=0;meow();catMsg('Кот заметил паука!');setTimeout(()=>{if(C.state==='hunt')catMsg('');},1500);}}
  else if(C.state==='hunt'||C.state==='watch'){
    const acc=spiderAccess();
    if(!acc){C.lost+=dt;C.state='watch';pose='sit';
      // sit under the spider, look up, swish the tail
      const [ci,ck]=nearestFree(SP.p.x,SP.p.z);const wx=(ci+0.5)*CELL,wz=(ck+0.5)*CELL;
      const d=goTo(-1,wx,wz,0.6,dt);if(d>=0&&d<0.2){C.speed=0;faceTo(SP.p.x,SP.p.z,dt);}else pose='walk';
      if(C.meowT<0){C.meowT=rnd(3,6);meow(0.6);}
      if(C.lost>6){C.state='wander';pickWander();catMsg('Коту надоело ждать');setTimeout(()=>catMsg(''),1800);}}
    else{C.state='hunt';C.lost=Math.max(0,C.lost-dt*2);pose='run';
      const d=goTo(acc.level,acc.x,acc.z,L.run,dt);
      if(d>=0){const dd=Math.hypot(SP.p.x-C.pos.x,SP.p.z-C.pos.z);
        if(dd<0.42&&C.cool<=0){C.state='crouch';C.crouch=L.wind;C.speed=0;sfx('growl');}
        else if(d<0.15){C.speed=0;faceTo(SP.p.x,SP.p.z,dt);pose='sit';}}}}
  // distraction: a thrown item lands near the cat
  if(C.state==='hunt'||C.state==='wander'||C.state==='watch'){for(const it of ITEMS){if(it.state==='thrown'&&!it.big&&it.pos.distanceTo(C.pos)<1.2&&Math.random()<dt*3){C.state='toy';C.toy=it;C.t=3.5;catMsg('Кот отвлёкся на '+it.name+'!');break;}}}
  // a thrown thing that hits the cat scares it
  for(const it of ITEMS){if(it.state==='thrown'&&it.vel.lengthSq()>2&&it.pos.distanceTo(_a.set(C.pos.x,C.pos.y+0.2,C.pos.z))<0.2){cancelJump();C.state='scared';C.scaredT=4;it.state='free';it.vel.multiplyScalar(-0.3);sfx('hiss');catMsg('Кот испугался и убежал!');}}
  // pose and animation
  cat.position.copy(C.pos);cat.rotation.y=C.yaw;
  C.anim+=dt*(2+C.speed*9);
  const legSw=pose==='run'||pose==='walk'?Math.sin(C.anim)*Math.min(0.7,C.speed*1.1):0;
  CATP.legs.forEach((g,i)=>{g.rotation.x=(i===0||i===3?1:-1)*legSw;});
  let bodyY=0,bodyX=0,headX=0;
  if(pose==='sit'){bodyX=-0.35;bodyY=-0.03;CATP.legs[2].rotation.x=-1.2;CATP.legs[3].rotation.x=-1.2;headX=-0.3;}
  if(pose==='crouch'){bodyY=-0.08;bodyX=0.05;CATP.body.position.x=Math.sin(t*30)*0.006;}else CATP.body.position.x=0;
  if(pose==='sleep'){bodyY=-0.1;bodyX=0;CATP.legs.forEach(g=>g.rotation.x=1.4);headX=0.5;}
  if(pose==='jump'){CATP.legs[0].rotation.x=-0.9;CATP.legs[1].rotation.x=-0.9;CATP.legs[2].rotation.x=0.9;CATP.legs[3].rotation.x=0.9;}
  if(pose==='stuck'){bodyY=-0.04;CATP.body.rotation.z=Math.sin(t*25)*0.12;}else CATP.body.rotation.z=0;
  if(C.swipe>0){C.swipe-=dt;CATP.legs[0].rotation.x=-1.6*Math.sin((0.35-C.swipe)/0.35*Math.PI);}
  CATP.legs.forEach((g,i)=>{const r=g.rotation.x;CATP.knees[i].rotation.x=pose==='sleep'?-1.9:(i<2?(r<0?-r*1.25:-r*0.35):(r>0?-r*0.3:-r*1.1))+((pose==='run'||pose==='walk')?Math.max(0,Math.cos(C.anim+(i===0||i===3?0:Math.PI)))*0.55*Math.min(1,C.speed*1.4):0);});
  // breathing, blinking, ear flicks
  const br=1+Math.sin(t*(pose==='sleep'?1.2:2.4))*0.012;CATP.torso.scale.set(0.9*br,1.02*br,1);
  CATP.blink-=dt;if(CATP.blink<-0.13)CATP.blink=pose==='sleep'?0:rnd(1.5,5);const lidK=pose==='sleep'?0.08:(CATP.blink<0?0.1:1);CATP.eyes.forEach(e=>e.scale.y=lerp(e.scale.y,lidK,Math.min(1,dt*30)));
  const fl=Math.max(0,Math.sin(t*0.9+1.3)-0.97)*18;CATP.earL.rotation.z=0.36+fl;CATP.earR.rotation.z=-0.36-Math.max(0,Math.sin(t*0.7)-0.975)*18;
  CATP.body.position.y=lerp(CATP.body.position.y,bodyY,Math.min(1,dt*8));
  CATP.body.rotation.x=lerp(CATP.body.rotation.x,bodyX,Math.min(1,dt*8));
  if(C.state==='watch'||C.state==='crouch'||C.state==='hunt'){_g.set(SP.p.x-C.pos.x,0,SP.p.z-C.pos.z);const up=Math.atan2(SP.p.y-C.pos.y-0.3,_g.length());headX=-clamp(up,-0.6,1.0);}
  CATP.head.rotation.x=lerp(CATP.head.rotation.x,headX,Math.min(1,dt*6));
  const swish=C.state==='hunt'||C.state==='watch'||C.state==='crouch'?2.6:1;
  CATP.tail.forEach((g,i)=>{if(i)g.rotation.x=-0.14+Math.sin(t*1.5*swish-i*0.5)*0.03;g.rotation.y=Math.sin(t*1.2*swish-i*0.45)*0.12*swish*(pose==='sleep'?0.2:1);});
  const pupW=C.state==='crouch'||C.state==='pounce'||C.state==='hunt'?0.9:0.25;CATP.pupils.forEach(p=>p.scale.x=lerp(p.scale.x,pupW,dt*5));
  const earB=C.state==='scared'||C.state==='stuck'?1.1:0;CATP.earL.rotation.x=lerp(CATP.earL.rotation.x,-earB,dt*6);CATP.earR.rotation.x=lerp(CATP.earR.rotation.x,-earB,dt*6);
}
function cancelJump(){if(C.jump){C.pos.copy(C.jump.to);C.level=C.jump.level;C.jump=null;}if(C.pounce){C.pos.y=levelY(C.level);C.pounce=null;}}
function webCat(){if(C.webCool>0){toast('Кот ещё не отошёл от паутины');return;}
  cancelJump();C.state='stuck';C.stuckT=2.6;C.webCool=6;sfx('hiss');}

/* ---------- Post-processing ----------
   The scene is rendered in linear HDR into a half-float target (4× MSAA on high). Then, by quality level:
   sun shafts (ray-marched through the sun's shadow map), depth of field (the far room goes soft like in a macro shot),
   bloom (windows and sunlit things glow), and a final pass with exposure, ACES tone mapping, grade, vignette, grain, FXAA. */
const POST={shN:0,lumRef:0.12,on:HDR_OK,exposure:1.0,expT:1.0,bloom:Q>0,dof:Q>1&&!COARSE,shafts:Q>0,fxaa:Q===1,msaa:Q>1,w:0,h:0,
  cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1),scene:new THREE.Scene(),quad:null,rt:null,rtB:null,rtL:null,mips:[],rtS:null,rtS2:null};
const FS_VERT='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
function fsMat(frag,uni,defs){return new THREE.ShaderMaterial({vertexShader:FS_VERT,fragmentShader:frag,uniforms:uni,defines:defs||{},depthTest:false,depthWrite:false});}
const PM={};
if(POST.on){
  POST.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);POST.quad.frustumCulled=false;POST.scene.add(POST.quad);
  const DEPTH_FN=`uniform sampler2D tDepth;uniform float uNear;uniform float uFar;
    float viewZ(vec2 uv){float z=texture2D(tDepth,uv).x*2.0-1.0;return 2.0*uNear*uFar/(uFar+uNear-z*(uFar-uNear));}`;
  // bright-pass + first downsample
  PM.pre=fsMat(`uniform sampler2D tColor;uniform vec2 uTx;uniform float uThr;uniform float uKnee;varying vec2 vUv;
    void main(){vec3 c=0.25*(texture2D(tColor,vUv+uTx*vec2(-.5,-.5)).rgb+texture2D(tColor,vUv+uTx*vec2(.5,-.5)).rgb+texture2D(tColor,vUv+uTx*vec2(-.5,.5)).rgb+texture2D(tColor,vUv+uTx*vec2(.5,.5)).rgb);
      c=min(c,vec3(40.0));float br=max(c.r,max(c.g,c.b));float s=clamp(br-uThr+uKnee,0.0,2.0*uKnee);s=s*s/(4.0*uKnee+1e-4);
      gl_FragColor=vec4(c*max(s,br-uThr)/max(br,1e-4)+c*0.012,1.0);}`,{tColor:{value:null},uTx:{value:new THREE.Vector2()},uThr:{value:1.9},uKnee:{value:0.9}});
  PM.down=fsMat(`uniform sampler2D tColor;uniform vec2 uTx;varying vec2 vUv;
    void main(){gl_FragColor=vec4(0.25*(texture2D(tColor,vUv+uTx*vec2(-1.,-1.)).rgb+texture2D(tColor,vUv+uTx*vec2(1.,-1.)).rgb+texture2D(tColor,vUv+uTx*vec2(-1.,1.)).rgb+texture2D(tColor,vUv+uTx*vec2(1.,1.)).rgb),1.0);}`,{tColor:{value:null},uTx:{value:new THREE.Vector2()}});
  PM.up=fsMat(`uniform sampler2D tColor;uniform sampler2D tAdd;uniform vec2 uTx;uniform float uK;varying vec2 vUv;
    void main(){vec3 c=0.25*(texture2D(tColor,vUv+uTx*vec2(-1.,-1.)).rgb+texture2D(tColor,vUv+uTx*vec2(1.,-1.)).rgb+texture2D(tColor,vUv+uTx*vec2(-1.,1.)).rgb+texture2D(tColor,vUv+uTx*vec2(1.,1.)).rgb);
      gl_FragColor=vec4(texture2D(tAdd,vUv).rgb+c*uK,1.0);}`,{tColor:{value:null},tAdd:{value:null},uTx:{value:new THREE.Vector2()},uK:{value:1}});
  // sun shafts: march from the eye to the surface, count the steps that are in the sun (shadow map), forward-scattering phase
  PM.shaft=fsMat(`${DEPTH_FN}
    uniform sampler2D tShadow;uniform mat4 uShadowMat;uniform mat4 uInvProj;uniform mat4 uCamWorld;uniform vec3 uSunDir;uniform vec3 uSunCol;uniform float uTime;varying vec2 vUv;
    #include <packing>
    float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))));}
    void main(){
      float d=texture2D(tDepth,vUv).x;vec4 ndc=vec4(vUv*2.0-1.0,d*2.0-1.0,1.0);vec4 vp=uInvProj*ndc;vp/=vp.w;
      vec3 wp=(uCamWorld*vec4(vp.xyz,1.0)).xyz;vec3 ro=(uCamWorld*vec4(0.,0.,0.,1.)).xyz;vec3 rd=wp-ro;float len=min(length(rd),7.0);rd=normalize(rd);
      float j=ign(gl_FragCoord.xy+fract(uTime)*37.0);float acc=0.0;
      for(int i=0;i<SHAFT_STEPS;i++){vec3 p=ro+rd*len*((float(i)+j)/float(SHAFT_STEPS));vec4 sc=uShadowMat*vec4(p,1.0);
        if(sc.x>0.0&&sc.x<1.0&&sc.y>0.0&&sc.y<1.0&&sc.z<1.0)acc+=step(sc.z-0.002,unpackRGBAToDepth(texture2D(tShadow,sc.xy)));}
      float c=dot(rd,uSunDir);float g=0.55;float ph=(1.0-g*g)/pow(1.0+g*g-2.0*g*c,1.5)*0.25+0.35;
      gl_FragColor=vec4(uSunCol*(acc/float(SHAFT_STEPS))*len*ph,1.0);}`,
    {tDepth:{value:null},uNear:{value:0.004},uFar:{value:30},tShadow:{value:null},uShadowMat:{value:new THREE.Matrix4()},uInvProj:{value:new THREE.Matrix4()},uCamWorld:{value:new THREE.Matrix4()},uSunDir:{value:V3()},uSunCol:{value:V3()},uTime:{value:0}},{SHAFT_STEPS:Q>1?20:10});
  PM.blur=fsMat(`uniform sampler2D tColor;uniform vec2 uTx;varying vec2 vUv;
    void main(){vec3 c=texture2D(tColor,vUv).rgb*0.2270270+(texture2D(tColor,vUv+uTx*1.3846154).rgb+texture2D(tColor,vUv-uTx*1.3846154).rgb)*0.3162162+(texture2D(tColor,vUv+uTx*3.2307692).rgb+texture2D(tColor,vUv-uTx*3.2307692).rgb)*0.0702703;gl_FragColor=vec4(c,1.0);}`,{tColor:{value:null},uTx:{value:new THREE.Vector2()}});
  // depth of field: only things farther than the spider go soft; taps that are themselves sharp are not smeared in
  PM.dof=fsMat(`${DEPTH_FN}
    uniform sampler2D tColor;uniform vec2 uTx;uniform float uFocus;uniform float uAp;uniform float uMaxR;varying vec2 vUv;
    float coc(float z){return clamp((z-uFocus)/z*uAp,0.0,1.0);}
    void main(){float c0=coc(viewZ(vUv));vec3 acc=texture2D(tColor,vUv).rgb;float w=1.0;
      if(c0>0.02){float r=c0*uMaxR;
        for(int i=0;i<DOF_TAPS;i++){float fi=float(i)+0.5;float rr=sqrt(fi/float(DOF_TAPS));float a=fi*2.39996323;vec2 o=vec2(cos(a),sin(a))*rr*r*uTx;
          float ct=coc(viewZ(vUv+o));float ww=smoothstep(rr*c0-0.08,rr*c0+0.02,ct);acc+=texture2D(tColor,vUv+o).rgb*ww;w+=ww;}}
      gl_FragColor=vec4(acc/w,1.0);}`,{tDepth:{value:null},uNear:{value:0.004},uFar:{value:30},tColor:{value:null},uTx:{value:new THREE.Vector2()},uFocus:{value:0.3},uAp:{value:0.8},uMaxR:{value:7}},{DOF_TAPS:18});
  PM.final=fsMat(`
    uniform sampler2D tColor;uniform sampler2D tBloom;uniform sampler2D tShaft;uniform float uExp;uniform float uVig;uniform float uTime;uniform float uBloom;uniform float uShaft;uniform float uGrain;varying vec2 vUv;
    vec3 RRTAndODTFit(vec3 v){vec3 a=v*(v+0.0245786)-0.000090537;vec3 b=v*(0.983729*v+0.4329510)+0.238081;return a/b;}
    vec3 aces(vec3 c){
      const mat3 I=mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777));
      const mat3 O=mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602));
      c*=uExp/0.6;c=I*c;c=RRTAndODTFit(c);c=O*c;return clamp(c,0.0,1.0);}
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec3 c=texture2D(tColor,vUv).rgb;
      #ifdef USE_SHAFT
        c+=texture2D(tShaft,vUv).rgb*uShaft;
      #endif
      #ifdef USE_BLOOM
        c+=texture2D(tBloom,vUv).rgb*uBloom;
      #endif
      vec2 q=vUv-0.5;c*=1.0-uVig*dot(q,q)*1.5;
      c=aces(c);
      float l=dot(c,vec3(0.2126,0.7152,0.0722));c=mix(vec3(l),c,1.06);                 // a touch more colour
      c=mix(c,c*c*(3.0-2.0*c),0.12);                                                    // gentle S-curve
      c=mix(c*12.92,1.055*pow(max(c,vec3(0.0)),vec3(1.0/2.4))-0.055,step(vec3(0.0031308),c));
      c+=(hash(vUv*vec2(1917.0,1031.0)+uTime)-0.5)*uGrain;
      gl_FragColor=vec4(c,1.0);}`,{tColor:{value:null},tBloom:{value:null},tShaft:{value:null},uExp:{value:1},uVig:{value:0.38},uTime:{value:0},uBloom:{value:0.16},uShaft:{value:0.03},uGrain:{value:Q>0?0.018:0.006}},
    Object.assign({},POST.bloom?{USE_BLOOM:1}:{},POST.shafts?{USE_SHAFT:1}:{}));
  // auto exposure: tiny log-luminance image read back a few times a second (the eye adapting between the dark floor and the sunny sill)
  PM.lum=fsMat(`uniform sampler2D tColor;varying vec2 vUv;
    void main(){vec3 c=min(texture2D(tColor,vUv).rgb,vec3(30.0));float l=dot(c,vec3(0.2126,0.7152,0.0722));gl_FragColor=vec4(clamp((log2(max(l,1e-4))+10.0)/16.0,0.0,1.0),0.0,0.0,1.0);}`,{tColor:{value:null}});
  POST.rtE1=hdrRT(64,36);POST.rtE=new THREE.WebGLRenderTarget(8,8,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false});POST.rtE.texture.generateMipmaps=false;
  POST.ebuf=new Uint8Array(8*8*4);POST.ef=0;POST.lum=0;POST.auto=true;
  PM.fxaa=fsMat(`uniform sampler2D tColor;uniform vec2 uTx;varying vec2 vUv;
    void main(){
      vec3 rgbNW=texture2D(tColor,vUv+vec2(-1.,-1.)*uTx).rgb,rgbNE=texture2D(tColor,vUv+vec2(1.,-1.)*uTx).rgb,rgbSW=texture2D(tColor,vUv+vec2(-1.,1.)*uTx).rgb,rgbSE=texture2D(tColor,vUv+vec2(1.,1.)*uTx).rgb,rgbM=texture2D(tColor,vUv).rgb;
      vec3 luma=vec3(0.299,0.587,0.114);float lNW=dot(rgbNW,luma),lNE=dot(rgbNE,luma),lSW=dot(rgbSW,luma),lSE=dot(rgbSE,luma),lM=dot(rgbM,luma);
      float lMin=min(lM,min(min(lNW,lNE),min(lSW,lSE))),lMax=max(lM,max(max(lNW,lNE),max(lSW,lSE)));
      vec2 dir=vec2(-((lNW+lNE)-(lSW+lSE)),((lNW+lSW)-(lNE+lSE)));
      float red=max((lNW+lNE+lSW+lSE)*0.03125,1.0/128.0);float rcp=1.0/(min(abs(dir.x),abs(dir.y))+red);
      dir=min(vec2(8.0),max(vec2(-8.0),dir*rcp))*uTx;
      vec3 a=0.5*(texture2D(tColor,vUv+dir*(1.0/3.0-0.5)).rgb+texture2D(tColor,vUv+dir*(2.0/3.0-0.5)).rgb);
      vec3 b=a*0.5+0.25*(texture2D(tColor,vUv+dir*-0.5).rgb+texture2D(tColor,vUv+dir*0.5).rgb);
      float lB=dot(b,luma);gl_FragColor=vec4((lB<lMin||lB>lMax)?a:b,1.0);}`,{tColor:{value:null},uTx:{value:new THREE.Vector2()}});
}
function hdrRT(w,h,o){o=o||{};const rt=new (o.msaa?THREE.WebGLMultisampleRenderTarget:THREE.WebGLRenderTarget)(w,h,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:!!o.depth,stencilBuffer:false});
  rt.texture.encoding=THREE.LinearEncoding;rt.texture.generateMipmaps=false;
  if(o.msaa)rt.samples=4;
  if(o.depthTex){rt.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);rt.depthTexture.minFilter=rt.depthTexture.magFilter=THREE.NearestFilter;}
  return rt;}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
  if(!POST.on)return;
  const pw=Math.max(2,Math.round(w*PR*PRK)),ph=Math.max(2,Math.round(h*PR*PRK));POST.w=pw;POST.h=ph;
  [POST.rt,POST.rtB,POST.rtL,POST.rtS,POST.rtS2].concat(POST.mips).forEach(r=>{if(r){if(r.depthTexture)r.depthTexture.dispose();r.dispose();}});
  const needDepth=true;   // always a depth texture: with a plain depth buffer some photo textures get swapped (seen in r128 after switching the sun rays off)
  POST.rt=hdrRT(pw,ph,{depth:true,depthTex:needDepth,msaa:POST.msaa});
  POST.rtB=POST.dof?hdrRT(pw,ph):null;
  POST.rtL=POST.fxaa?new THREE.WebGLRenderTarget(pw,ph,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false}):null;
  POST.mips=[];
  if(POST.bloom){let mw=pw>>1,mh=ph>>1;const n=Q>1?6:5;for(let i=0;i<n&&mw>=4&&mh>=4;i++){POST.mips.push(hdrRT(mw,mh));mw>>=1;mh>>=1;}}
  if(POST.shafts){const sw=Math.max(2,pw>>1),sh=Math.max(2,ph>>1);POST.rtS=hdrRT(sw,sh);POST.rtS2=hdrRT(sw,sh);}else POST.rtS=POST.rtS2=null;}
addEventListener('resize',resize);resize();
function pass(mat,target){POST.quad.material=mat;renderer.setRenderTarget(target);renderer.render(POST.scene,POST.cam);}
function renderFrame(t,focus){
  // the sun shadow map only covers the children's room: redraw it only while something there can move in view
  if(SHADOWS){const p=camera.position,b=LIGHT.sunBox,m=1.2;
    if(POST.shN<3||(p.x>b[0]-m&&p.x<b[1]+m&&p.z>b[2]-m&&p.z<b[3]+m)||(POST.shN%30)===0)renderer.shadowMap.needsUpdate=true;POST.shN++;}
  if(!POST.on){renderer.setRenderTarget(null);renderer.render(scene,camera);return;}
  POST.exposure+=(POST.expT-POST.exposure)*0.04;
  renderer.setRenderTarget(POST.rt);renderer.render(scene,camera);
  let src=POST.rt.texture;const dt=POST.rt.depthTexture;
  if(POST.shafts&&sun.shadow.map){const u=PM.shaft.uniforms;u.tDepth.value=dt;u.uNear.value=camera.near;u.uFar.value=camera.far;u.tShadow.value=sun.shadow.map.texture;u.uShadowMat.value.copy(sun.shadow.matrix);
    u.uInvProj.value.copy(camera.projectionMatrixInverse);u.uCamWorld.value.copy(camera.matrixWorld);u.uSunDir.value.copy(LIGHT.sunDir);u.uSunCol.value.set(LIGHT.sunCol[0],LIGHT.sunCol[1],LIGHT.sunCol[2]).multiplyScalar(LIGHT.sunI);u.uTime.value=t;
    pass(PM.shaft,POST.rtS);
    PM.blur.uniforms.tColor.value=POST.rtS.texture;PM.blur.uniforms.uTx.value.set(1/POST.rtS.width,0);pass(PM.blur,POST.rtS2);
    PM.blur.uniforms.tColor.value=POST.rtS2.texture;PM.blur.uniforms.uTx.value.set(0,1/POST.rtS.height);pass(PM.blur,POST.rtS);
    PM.final.uniforms.tShaft.value=POST.rtS.texture;}
  if(POST.dof&&focus>0){const u=PM.dof.uniforms;u.tDepth.value=dt;u.uNear.value=camera.near;u.uFar.value=camera.far;u.tColor.value=src;u.uTx.value.set(1/POST.w,1/POST.h);u.uFocus.value=focus;u.uMaxR.value=POST.h/230;
    pass(PM.dof,POST.rtB);src=POST.rtB.texture;}
  if(POST.bloom&&POST.mips.length){const m=POST.mips;
    PM.pre.uniforms.tColor.value=src;PM.pre.uniforms.uTx.value.set(1/POST.w,1/POST.h);pass(PM.pre,m[0]);
    for(let i=1;i<m.length;i++){PM.down.uniforms.tColor.value=m[i-1].texture;PM.down.uniforms.uTx.value.set(1/m[i-1].width,1/m[i-1].height);pass(PM.down,m[i]);}
    // walk back up, adding each level into the one above (reuses the down chain: level i-1 = itself + blurred level i)
    renderer.autoClear=false;
    for(let i=m.length-1;i>0;i--){PM.upAdd.uniforms.tColor.value=m[i].texture;PM.upAdd.uniforms.uTx.value.set(1/m[i].width,1/m[i].height);pass(PM.upAdd,m[i-1]);}
    renderer.autoClear=true;
    PM.final.uniforms.tBloom.value=m[0].texture;}
  if(POST.auto&&(POST.ef++%24)===0){PM.down.uniforms.tColor.value=src;PM.down.uniforms.uTx.value.set(4/POST.w,4/POST.h);pass(PM.down,POST.rtE1);
    PM.lum.uniforms.tColor.value=POST.rtE1.texture;pass(PM.lum,POST.rtE);
    renderer.readRenderTargetPixels(POST.rtE,0,0,8,8,POST.ebuf);let a=0,w=0;
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){const k=1.0-0.09*(Math.abs(x-3.5)+Math.abs(y-3.5));a+=POST.ebuf[(y*8+x)*4]*k;w+=k;}
    const L=Math.pow(2,a/w/255*16-10);POST.lum=L;POST.expT=Math.min(1.25,Math.max(0.28,Math.pow(POST.lumRef/Math.max(L,1e-3),0.65)));}
  const f=PM.final.uniforms;f.tColor.value=src;f.uExp.value=POST.exposure;f.uTime.value=t%10;
  if(POST.fxaa){pass(PM.final,POST.rtL);PM.fxaa.uniforms.tColor.value=POST.rtL.texture;PM.fxaa.uniforms.uTx.value.set(1/POST.w,1/POST.h);pass(PM.fxaa,null);}
  else pass(PM.final,null);
}
if(POST.on){ // additive upsample (blends into the target, so no extra buffers are needed)
  PM.upAdd=new THREE.ShaderMaterial({vertexShader:FS_VERT,fragmentShader:`uniform sampler2D tColor;uniform vec2 uTx;varying vec2 vUv;
    void main(){gl_FragColor=vec4(0.25*(texture2D(tColor,vUv+uTx*vec2(-.5,-.5)).rgb+texture2D(tColor,vUv+uTx*vec2(.5,-.5)).rgb+texture2D(tColor,vUv+uTx*vec2(-.5,.5)).rgb+texture2D(tColor,vUv+uTx*vec2(.5,.5)).rgb),1.0);}`,
    uniforms:{tColor:{value:null},uTx:{value:new THREE.Vector2()}},depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,transparent:true});
}

/* ---------- Keeping it smooth: if frames are slow, first render fewer pixels, then drop to a simpler graphics level ---------- */
const PERF={t:0,n:0,warm:2.5,told:false,step:0};
function perfTick(raw,inMenu){
  if(!S.qAuto||BAKING||document.hidden||raw>0.5)return;
  if(PERF.warm>0){PERF.warm-=raw;return;}
  PERF.t+=raw;PERF.n++;if(PERF.t<2)return;
  const fps=PERF.n/PERF.t;PERF.t=0;PERF.n=0;PERF.fps=fps;
  if(fps>=44||!POST.on&&fps>=27)return;
  // cheap things first, right away, without a restart: blur and smoothing, then fewer pixels, then the sun rays
  if(POST.on){
    if(POST.dof||POST.msaa){POST.dof=false;if(POST.msaa){POST.msaa=false;POST.fxaa=true;}resize();PERF.warm=1;return;}
    if(PRK>0.82){PRK=0.8;resize();PERF.warm=1;return;}
    if(fps>=30)return;
    if(PRK>0.66){PRK=0.64;resize();PERF.warm=1;return;}
    if(POST.shafts){POST.shafts=false;PM.final.uniforms.uShaft.value=0;PM.final.uniforms.tShaft.value=null;resize();PERF.warm=1;return;}
  }
  if(fps<27&&Q>0){S.q=String(Q-1);save();if(inMenu)location.reload();else if(!PERF.told){PERF.told=true;toast('Графика станет проще при следующем запуске');}}
}

/* ---------- Sound: tiny WebAudio synth, no files ---------- */
let AC=null,buzzG=null,master=null,wingG=null,wingO=null,wingF=null;
function audioInit(){if(AC||S.snd==='0')return;try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=0.7;master.connect(AC.destination);
  const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=190;const lfo=AC.createOscillator();lfo.frequency.value=23;const lg=AC.createGain();lg.gain.value=25;lfo.connect(lg);lg.connect(o.frequency);
  const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=900;f.Q.value=1.2;buzzG=AC.createGain();buzzG.gain.value=0;o.connect(f);f.connect(buzzG);buzzG.connect(master);o.start();lfo.start();
  // the beetle's own wings: a low drone with a fast flutter, louder and higher with speed
  wingO=AC.createOscillator();wingO.type='sawtooth';wingO.frequency.value=92;const wl=AC.createOscillator();wl.type='square';wl.frequency.value=46;const wlg=AC.createGain();wlg.gain.value=14;wl.connect(wlg);wlg.connect(wingO.frequency);
  const wo2=AC.createOscillator();wo2.type='triangle';wo2.frequency.value=184;wingF=AC.createBiquadFilter();wingF.type='lowpass';wingF.frequency.value=650;wingF.Q.value=0.8;wingG=AC.createGain();wingG.gain.value=0;
  wingO.connect(wingF);wo2.connect(wingF);wingF.connect(wingG);wingG.connect(master);wingO.start();wl.start();wo2.start();}catch(e){AC=null;}}
function env(g,t0,a,peak,dur){g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(peak,t0+a);g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);}
function tone(f0,f1,dur,type,vol,delay){if(!AC)return;const t0=AC.currentTime+(delay||0);const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t0+dur);env(g,t0,0.01,vol,dur);o.connect(g);g.connect(master);o.start(t0);o.stop(t0+dur+0.05);}
let noiseBuf=null;
function noise(dur,f0,f1,q,vol,type){if(!AC)return;if(!noiseBuf){noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const t0=AC.currentTime;const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;const f=AC.createBiquadFilter();f.type=type||'bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t0);f.frequency.exponentialRampToValueAtTime(f1,t0+dur);
  const g=AC.createGain();env(g,t0,0.01,vol,dur);s.connect(f);f.connect(g);g.connect(master);s.start(t0);s.stop(t0+dur+0.05);}
function sfx(n){if(!AC)return;switch(n){
  case 'jump':tone(500,900,0.09,'triangle',0.05);break;
  case 'land':noise(0.06,900,400,1,0.08,'lowpass');break;
  case 'wing':noise(0.12,1800,3800,1.5,0.1);tone(70,110,0.18,'sawtooth',0.05);break;
  case 'fold':noise(0.1,3200,1200,1.5,0.08);break;
  case 'web':noise(0.16,4200,700,2,0.18);tone(1400,500,0.12,'sine',0.03);break;
  case 'grab':tone(800,1300,0.08,'triangle',0.06);break;
  case 'tap':noise(0.05,2500,1500,2,0.1);break;
  case 'eat':tone(320,140,0.06,'square',0.04);tone(300,120,0.06,'square',0.04,0.09);break;
  case 'hurt':tone(220,60,0.35,'sawtooth',0.12);noise(0.2,1200,300,1,0.15,'lowpass');break;
  case 'catjump':noise(0.12,500,200,1,0.06,'lowpass');break;
  case 'pounce':noise(0.18,700,250,1,0.12,'lowpass');break;
  case 'growl':{const t0=AC.currentTime;const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=85;const a=AC.createOscillator();a.frequency.value=28;const ag=AC.createGain();ag.gain.value=0.5;
    const g=AC.createGain();env(g,t0,0.05,0.07,0.55);const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=500;a.connect(ag);ag.connect(g.gain);o.connect(f);f.connect(g);g.connect(master);o.start();a.start();o.stop(t0+0.6);a.stop(t0+0.6);break;}
  case 'hiss':noise(0.7,5000,3000,0.8,0.12,'highpass');break;
  case 'win':[523,659,784,1047].forEach((f,i)=>tone(f,f,0.25,'triangle',0.07,i*0.12));break;
  case 'secret':[784,988,1175,1568,1976].forEach((f,i)=>tone(f,f*1.01,0.4,'sine',0.05,i*0.09));break;
  case 'lose':[392,330,262].forEach((f,i)=>tone(f,f*0.97,0.35,'triangle',0.07,i*0.18));break;}}
function meow(v){if(!AC)return;v=v||1;const t0=AC.currentTime,d=0.65;const o=AC.createOscillator();o.type='sawtooth';
  o.frequency.setValueAtTime(480,t0);o.frequency.linearRampToValueAtTime(820,t0+d*0.35);o.frequency.linearRampToValueAtTime(430,t0+d);
  const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=3;f.frequency.setValueAtTime(900,t0);f.frequency.linearRampToValueAtTime(1800,t0+d*0.4);f.frequency.linearRampToValueAtTime(800,t0+d);
  const g=AC.createGain();env(g,t0,0.06,0.09*v,d);o.connect(f);f.connect(g);g.connect(master);o.start(t0);o.stop(t0+d+0.05);}

/* ---------- Aim: what the crosshair points at ---------- */
const ZIP_R=4.5,PULL_R=3.6;
const AIM={kind:null,t:0,p:V3(),n:V3(),obj:null};
const _ao=new THREE.Vector3(),_oc=new THREE.Vector3();
function sphereT(o,d,c,r,tmin,tmax){_oc.subVectors(c,o);const t=_oc.dot(d);if(t<tmin||t>tmax)return -1;const p2=_oc.lengthSq()-t*t;return p2<r*r?t:-1;}
function computeAim(){
  const d=CAM.aim,o=camera.position;const tmin=o.distanceTo(_piv)+0.01;
  AIM.kind=null;AIM.obj=null;
  _ao.copy(o).addScaledVector(d,tmin);
  let wallT=1e9;
  if(castRay(_ao,d,ZIP_R)){wallT=HIT.t+tmin;AIM.kind='zip';AIM.p.copy(HIT.p);AIM.n.copy(HIT.n);AIM.t=wallT;}
  const assist=COARSE?1.8:1;let best=Math.min(wallT,PULL_R+tmin);
  for(const f of FLIES){if(f.eaten||f.pull)continue;const t=sphereT(o,d,f.pos,0.03*assist,tmin,best);if(t>=0){best=t;AIM.kind='fly';AIM.obj=f;}}
  if(!SP.held)for(const it of ITEMS){if(it.state!=='free')continue;const t=sphereT(o,d,it.pos,(it.r+0.025)*assist,tmin,best);if(t>=0){best=t;AIM.kind='item';AIM.obj=it;}}
  if(catOn){const cc=_a.set(C.pos.x,C.pos.y+0.22,C.pos.z+0);const t=sphereT(o,d,cc,0.2,tmin,best);if(t>=0){best=t;AIM.kind='cat';AIM.obj=cat;}
    const hc=_b.set(C.pos.x+Math.sin(C.yaw)*0.22,C.pos.y+0.3,C.pos.z+Math.cos(C.yaw)*0.22);const t2=sphereT(o,d,hc,0.11,tmin,best);if(t2>=0){best=t2;AIM.kind='cat';AIM.obj=cat;}}
  const cr=$('cross');cr.className=AIM.kind==='zip'?'zip':AIM.kind==='cat'?'cat':(AIM.kind==='fly'||AIM.kind==='item')?'pull':'';
  let tip='';
  if(SP.held)tip='В лапах '+SP.held.name+' · '+(COARSE?'ПРИТЯНУТЬ':'ПКМ')+' — бросить';
  else if(AIM.kind==='fly')tip='Притянуть муху';else if(AIM.kind==='item')tip='Притянуть '+AIM.obj.name;else if(AIM.kind==='cat')tip='Склеить кота паутиной';
  $('aimTip').textContent=tip;}
function clearLine(from,to){_v.subVectors(to,from);const d=_v.length();if(d<1e-4)return true;_v.divideScalar(d);return !castRay(from,_v,d-0.012);}
let webCD=0;
function doZip(){if(webCD>0||SP.mode==='zip')return;
  if(AIM.kind!=='zip'&&!(AIM.kind&&AIM.kind!=='cat')){toast('Слишком далеко для паутины');return;}
  if(AIM.kind!=='zip'){ // aiming at a fly or an item: zip to the surface behind it
    if(!castRay(_ao,CAM.aim,ZIP_R)){toast('Слишком далеко для паутины');return;}AIM.p.copy(HIT.p);AIM.n.copy(HIT.n);}
  const m=spMouth();_v.subVectors(AIM.p,m);const d=_v.length();_v.divideScalar(d);
  let P=AIM.p.clone(),N=AIM.n.clone();
  if(castRay(m,_v,d-0.005)){P=HIT.p.clone();N=HIT.n.clone();}
  if(P.distanceTo(SP.p)<0.03)return;
  SP.mode='zip';SP.zipP.copy(P).addScaledVector(N,0.001);SP.zipN.copy(N);SP.zipSpd=1.2;webCD=0.25;
  webs.length=0;addWeb(spMouth,()=>P,-1);sfx('web');}
function doPull(){if(webCD>0)return;webCD=0.25;
  if(SP.held){const it=SP.held;SP.held=null;it.state='thrown';it.rest=false;it.pos.copy(spMouth()).addScaledVector(CAM.aim,0.03).addScaledVector(SP.n,0.03);
    it.vel.copy(CAM.aim).multiplyScalar(3.4).addScaledVector(UP,0.9);sfx('web');return;}
  const m=spMouth();
  if(AIM.kind==='fly'){const f=AIM.obj;if(!clearLine(m,f.pos)){toast('Мешает препятствие');return;}f.pull=true;addWeb(spMouth,()=>f.pos,0.5);sfx('web');return;}
  if(AIM.kind==='item'){const it=AIM.obj;if(!clearLine(m,it.pos)){toast('Мешает препятствие');return;}it.state='pulled';it.rest=false;addWeb(spMouth,()=>it.pos,it.big?1.5:0.7);sfx('web');return;}
  if(AIM.kind==='cat'){const cc=V3(C.pos.x,C.pos.y+0.22,C.pos.z);addWeb(spMouth,()=>V3(C.pos.x,C.pos.y+0.22,C.pos.z),0.6);sfx('web');webCat();if(C.state==='stuck')catMsg('Кот запутался в паутине!');return;}
  if(AIM.kind==='zip'){const P=AIM.p.clone();addWeb(spMouth,()=>P,0.25);sfx('web');toast('Это не сдвинуть. Притянуться к месту — синяя кнопка / ЛКМ');return;}
  toast('Нечего притянуть');}
function hitSpider(){if(SP.inv>0)return;SP.hp--;SP.inv=1.8;sfx('hurt');
  $('hurt').style.opacity=1;setTimeout(()=>$('hurt').style.opacity=0,260);
  if(SP.held){const it=SP.held;SP.held=null;it.state='free';it.rest=false;it.vel.set(rnd(-.5,.5),0.6,rnd(-.5,.5));}
  _v.set(SP.p.x-C.pos.x,0,SP.p.z-C.pos.z).normalize();SP.mode='air';SP.v.copy(_v).multiplyScalar(1.3);SP.v.y=1.4;SP.airT=0;
  if(SP.hp<=0)setTimeout(()=>endGame(false),400);else toast('Кот задел паука! Осталось '+SP.hp+' ♥');}
function eatFly(f){f.eaten=true;f.pull=false;f.mesh.visible=false;sfx('eat');
  if(f.gold){SP.hp=Math.min(3,SP.hp+1);toast('Золотая муха! +1 ♥');return;}
  flyEaten++;
  if(flyEaten>=flyGoal){if(mode!=='free')setTimeout(()=>endGame(true),300);else toast('Все мухи пойманы!');}
  else toast('Муха поймана: '+flyEaten+' из '+flyGoal);}

/* ---------- Input: keyboard + mouse, touch, gamepad ---------- */
const keys=new Set();
const IN={lookX:0,lookY:0,zip:false,pull:false,jump:false,runT:false,fly:false,kUp:0,kYaw:0,kFwd:0,kSide:0};
addEventListener('keydown',e=>{if(e.repeat)return;keys.add(e.code);
  if(!running)return;
  if(e.code==='Space'){IN.jump=true;e.preventDefault();}
  if(e.code==='KeyQ')IN.zip=true;if(e.code==='KeyE')IN.pull=true;if(e.code==='KeyF')IN.fly=true;
  if(e.code.startsWith('Arrow'))e.preventDefault();
  if(e.code==='KeyR')resetPos();
  if(e.code==='Escape'||e.code==='KeyP'){if(!paused)pause();}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
const cv=renderer.domElement;
let locked=false;
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;if(!locked&&running&&!paused&&!COARSE)pause();});
cv.addEventListener('mousedown',e=>{audioInit();if(!running||paused||COARSE)return;
  if(!locked){cv.requestPointerLock&&cv.requestPointerLock();return;}
  if(e.button===0)IN.zip=true;if(e.button===2)IN.pull=true;});
cv.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(locked){IN.lookX+=e.movementX;IN.lookY+=e.movementY;}});
// touch: left stick + right-side look pad + buttons
const stick={id:null,x:0,y:0,cx:0,cy:0};
const stEl=$('stL'),knob=stEl.querySelector('i');
stEl.addEventListener('touchstart',e=>{audioInit();const t=e.changedTouches[0];const r=stEl.getBoundingClientRect();stick.id=t.identifier;stick.cx=r.left+r.width/2;stick.cy=r.top+r.height/2;moveStick(t);e.preventDefault();},{passive:false});
function moveStick(t){let dx=t.clientX-stick.cx,dy=t.clientY-stick.cy;const l=Math.hypot(dx,dy),R=58;if(l>R){dx*=R/l;dy*=R/l;}stick.x=dx/R;stick.y=dy/R;knob.style.transform=`translate(${dx}px,${dy}px)`;}
addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===stick.id)moveStick(t);if(t.identifier===look.id){IN.lookX+=(t.clientX-look.x)*1.6;IN.lookY+=(t.clientY-look.y)*1.6;look.x=t.clientX;look.y=t.clientY;}}},{passive:false});
function endTouch(e){for(const t of e.changedTouches){if(t.identifier===stick.id){stick.id=null;stick.x=stick.y=0;knob.style.transform='';}if(t.identifier===look.id)look.id=null;}}
addEventListener('touchend',endTouch);addEventListener('touchcancel',endTouch);
const look={id:null,x:0,y:0};
// second stick, shown only in flight: forward / sideways, like the right stick of a drone remote
const stickR={id:null,x:0,y:0,cx:0,cy:0};const stREl=$('stR'),knobR=stREl.querySelector('i');
function moveStickR(t){let dx=t.clientX-stickR.cx,dy=t.clientY-stickR.cy;const l=Math.hypot(dx,dy),R=58;if(l>R){dx*=R/l;dy*=R/l;}stickR.x=dx/R;stickR.y=dy/R;knobR.style.transform=`translate(${dx}px,${dy}px)`;}
stREl.addEventListener('touchstart',e=>{audioInit();const t=e.changedTouches[0];const r=stREl.getBoundingClientRect();stickR.id=t.identifier;stickR.cx=r.left+r.width/2;stickR.cy=r.top+r.height/2;moveStickR(t);e.preventDefault();e.stopPropagation();},{passive:false});
addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===stickR.id)moveStickR(t);},{passive:false});
function endTouchR(e){for(const t of e.changedTouches)if(t.identifier===stickR.id){stickR.id=null;stickR.x=stickR.y=0;knobR.style.transform='';}}
addEventListener('touchend',endTouchR);addEventListener('touchcancel',endTouchR);
$('lookPad').addEventListener('touchstart',e=>{audioInit();const t=e.changedTouches[0];look.id=t.identifier;look.x=t.clientX;look.y=t.clientY;e.preventDefault();},{passive:false});
const tbtn=(id,fn)=>$(id).addEventListener('touchstart',e=>{audioInit();fn();e.preventDefault();e.stopPropagation();},{passive:false});
tbtn('bZip',()=>IN.zip=true);tbtn('bPull',()=>IN.pull=true);tbtn('bJump',()=>IN.jump=true);tbtn('bFly',()=>IN.fly=true);
tbtn('bRun',()=>{IN.runT=!IN.runT;$('bRun').classList.toggle('on',IN.runT);});
tbtn('bPause',()=>pause());$('bPause').onclick=()=>pause();
let padPrev=[];
function readPad(dt,inp,fly){const ps=navigator.getGamepads?navigator.getGamepads():[];let p=null;for(const q of ps)if(q){p=q;break;}if(!p)return;
  const dz=v=>Math.abs(v)<0.15?0:v;
  if(fly){ // like a drone remote: left stick = up/down and turn, right stick = forward and sideways
    if(dz(p.axes[0])||dz(p.axes[1])){inp.fyaw=dz(p.axes[0]);inp.up=-dz(p.axes[1]);}
    if(dz(p.axes[2]||0)||dz(p.axes[3]||0)){inp.side=dz(p.axes[2]||0);inp.fwd=-dz(p.axes[3]||0);}}
  else{if(dz(p.axes[0])||dz(p.axes[1])){inp.mx=dz(p.axes[0]);inp.my=-dz(p.axes[1]);}
    inp.yaw+=dz(p.axes[2]||0)*dt*2.8*S.sens;inp.pitch+=dz(p.axes[3]||0)*dt*2.2*S.sens;}
  const b=i=>p.buttons[i]&&p.buttons[i].pressed,e=i=>b(i)&&!padPrev[i];
  if(e(0))IN.jump=true;if(e(3))IN.fly=true;if(e(7)||e(5))IN.zip=true;if(e(6)||e(4)||e(2))IN.pull=true;if(b(1)||b(10))inp.run=true;if(e(9))pause();
  padPrev=p.buttons.map(x=>x.pressed);}
function readInput(dt){
  const inp={mx:0,my:0,run:false,jump:false,yaw:0,pitch:0,up:0,fyaw:0,fwd:0,side:0,boost:false,fly:false};
  const fly=SP.mode==='fly',k=c=>keys.has(c)?1:0;
  inp.run=keys.has('ShiftLeft')||keys.has('ShiftRight')||IN.runT;
  if(fly){ // the controls of «Муха»: W/S up and down, A/D turn, arrows forward / back / sideways, Shift faster
    const sm=1-Math.exp(-dt*8);
    IN.kUp+=(k('KeyW')-k('KeyS')-IN.kUp)*sm;IN.kYaw+=(k('KeyD')-k('KeyA')-IN.kYaw)*sm;IN.kFwd+=(k('ArrowUp')-k('ArrowDown')-IN.kFwd)*sm;IN.kSide+=(k('ArrowRight')-k('ArrowLeft')-IN.kSide)*sm;
    inp.up=IN.kUp;inp.fyaw=IN.kYaw;inp.fwd=IN.kFwd;inp.side=IN.kSide;
    if(stick.id!==null){inp.fyaw=stick.x;inp.up=-stick.y;}
    if(stickR.id!==null){inp.side=stickR.x;inp.fwd=-stickR.y;}
  }else{IN.kUp=IN.kYaw=IN.kFwd=IN.kSide=0;
    inp.my=(k('KeyW')||k('ArrowUp'))-(k('KeyS')||k('ArrowDown'));inp.mx=k('KeyD')-k('KeyA');
    if(keys.has('ArrowLeft'))inp.yaw-=dt*2.2;if(keys.has('ArrowRight'))inp.yaw+=dt*2.2;
    if(stick.id!==null){inp.mx=stick.x;inp.my=-stick.y;if(Math.hypot(stick.x,stick.y)>0.95&&!COARSE)inp.run=true;}}
  const kk=0.0026*S.sens;inp.yaw+=IN.lookX*kk;inp.pitch+=IN.lookY*kk;IN.lookX=IN.lookY=0;
  readPad(dt,inp,fly);
  if(fly){const dzn=v=>Math.abs(v)<0.08?0:v;inp.yaw+=dzn(inp.fyaw)*Math.abs(inp.fyaw)*1.9*dt+dzn(inp.fyaw)*0.5*dt;inp.boost=inp.run;}
  inp.jump=IN.jump;IN.jump=false;inp.fly=IN.fly;IN.fly=false;
  return inp;}

/* ---------- UI screens ---------- */
let running=false,paused=false,mode='hunt',tGame=0;
function show(id){['sMenu','sSet','sHelp','sPause','sRes'].forEach(s=>$(s).hidden=s!==id);}
let toastT=0;function toast(t){const el=$('toast');el.textContent=t;el.style.opacity=1;toastT=2.2;}
function fmt(t){t=Math.floor(t);return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');}
function menu(){running=false;paused=false;show('sMenu');$('hud').hidden=true;$('touch').hidden=true;catMsg('');
  $('secretBadge').hidden=!S.secret;
  const tl=$('taskList');tl.innerHTML='';
  const card=(tag,title,txt,best,fn)=>{const b=document.createElement('button');b.className='task';b.innerHTML=`<span class="tag">${tag}</span><b>${title}</b><span>${txt}</span>${best?`<span class="best">${best}</span>`:''}`;b.onclick=fn;tl.appendChild(b);};
  card('С КОТОМ · 3 ♥','Охота на мух','Поймай все 14 мух в детской. Кот охотится на тебя: прячься выше, под кроватью или на ковре. Крылья помогут, но быстро устают.',S.best?'Лучшее время: '+fmt(S.best):'',()=>startGame('hunt'));
  card('БЕЗ КОТА · ВЕСЬ ДОМ','Жук в доме','Взлетай как майский жук и облети весь дом: спальня, коридор, гостиная, кухня и прихожая. Поймай все '+(FLY_SPOTS.length+FLY_HOUSE.length)+' мух.',S.bestH?'Лучшее время: '+fmt(S.bestH):'',()=>startGame('house'));
  card('БЕЗ КОТА','Прогулка','Гуляй и летай где хочешь, без времени. Найди секретную зону.','',()=>startGame('free'));}
function startGame(m){audioInit();mode=m;catOn=m==='hunt';wingLimit=m==='hunt';SP.flown=false;
  resetSpider();resetFlies();resetCat();resetItems();tGame=0;webs.length=0;
  running=true;paused=false;show(null);$('hud').hidden=false;$('touch').hidden=!COARSE;
  toast(m==='hunt'?'Лови мух! Кот где-то рядом…':m==='house'?'Дверь открыта. Взлетай: '+(COARSE?'кнопка ВЗЛЁТ':'клавиша F или дважды пробел'):'Прогулка: кота нет. Взлететь — '+(COARSE?'кнопка ВЗЛЁТ':'F или дважды пробел'));
  if(!COARSE&&cv.requestPointerLock)cv.requestPointerLock();}
function pause(){if(!running)return;paused=true;show('sPause');if(locked)document.exitPointerLock();if(wingG)wingG.gain.value=0;if(buzzG)buzzG.gain.value=0;}
function resume(){paused=false;show(null);if(!COARSE&&cv.requestPointerLock)cv.requestPointerLock();}
function endGame(win){if(!running)return;running=false;if(locked)document.exitPointerLock();$('hud').hidden=true;$('touch').hidden=true;catMsg('');
  show('sRes');
  if(win&&mode==='house'){sfx('win');const t=tGame;const stars=t<300?3:t<540?2:1;if(!S.bestH||t<S.bestH){S.bestH=t;save();}
    $('rTitle').textContent='Весь дом облетел!';$('rStars').innerHTML='★'.repeat(stars)+'<i>'+'★'.repeat(3-stars)+'</i>';$('rVal').textContent=fmt(t);
    $('rText').textContent='Все '+flyGoal+' мух пойманы. Лучшее время: '+fmt(S.bestH)+'. Три звезды дают за время меньше 5 минут.';}
  else if(win){sfx('win');const t=tGame;const stars=(t<240&&SP.hp===3)?3:(t<420||SP.hp>=2)?2:1;
    if(!S.best||t<S.best){S.best=t;save();}
    $('rTitle').textContent='Все мухи пойманы!';$('rStars').innerHTML='★'.repeat(stars)+'<i>'+'★'.repeat(3-stars)+'</i>';$('rVal').textContent=fmt(t);
    $('rText').textContent='Сердец осталось: '+SP.hp+'. Лучшее время: '+fmt(S.best)+'.'+(S.secret?'':' А секретную зону ты нашёл? Посмотри внимательно на рюкзак.');}
  else{sfx('lose');$('rTitle').textContent='Кот поймал паука';$('rStars').innerHTML='<i>★★★</i>';$('rVal').textContent='Мух: '+flyEaten+' из '+flyGoal;
    $('rText').textContent='Совет: кот достаёт только низко. Бегай по стенам повыше и по потолку, а на ковре с конструктором можно отдохнуть и вылечиться.';}}
$('pResume').onclick=resume;$('pRestart').onclick=()=>startGame(mode);$('pMenu').onclick=menu;$('pSet').onclick=()=>{setFrom='sPause';openSet();};
$('rAgain').onclick=()=>startGame(mode);$('rMenu').onclick=menu;
let setFrom='sMenu';
$('mSet').onclick=()=>{setFrom='sMenu';openSet();};$('mHelp').onclick=()=>show('sHelp');$('helpBack').onclick=()=>show('sMenu');
$('setBack').onclick=()=>show(setFrom);
function openSet(){show('sSet');syncSet();}
function syncSet(){document.querySelectorAll('.seg').forEach(seg=>{const k=seg.dataset.k;seg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',String(S[k])===b.dataset.v));});
  document.querySelectorAll('input[type=range]').forEach(r=>{r.value=S[r.dataset.k];});$('vSens').textContent=(+S.sens).toFixed(1);
  $('skinNote').textContent=S.secret?'':'Золотой паук откроется, когда найдёшь секретную зону.';}
document.querySelectorAll('.seg').forEach(seg=>seg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=seg.dataset.k,v=b.dataset.v;
  if(k==='skin'&&v==='gold'&&!S.secret){toast('Сначала найди секретную зону');return;}
  const old=S[k];S[k]=v;if(k==='q')S.qAuto=false;save();syncSet();
  if(k==='skin')setSkin();
  if(k==='q'&&old!==v){toast('Перезагружаю с новой графикой…');setTimeout(()=>location.reload(),600);}
  if(k==='snd'){if(v==='1')audioInit();else if(AC){AC.close();AC=null;}}}));
document.querySelectorAll('input[type=range]').forEach(r=>r.addEventListener('input',()=>{S[r.dataset.k]=+r.value;save();syncSet();}));

/* ---------- Items reset ---------- */
let ITEM0=null;
function resetItems(){if(!ITEM0)ITEM0=ITEMS.map(it=>it.pos.clone());ITEMS.forEach((it,i)=>{it.pos.copy(ITEM0[i]);it.vel.set(0,0,0);it.rest=true;it.state='free';it.mesh.position.copy(it.pos);it.mesh.rotation.set(0,0,0);});SP.held=null;}

/* ---------- Build and main loop ---------- */
buildRoom();buildHouse();buildBackpack();finalizeStatic();buildBricks();buildItems();buildFlies();buildGrid();buildDust();setSkin();
loadBaked();heroLayer(spider);
resetSpider();resetCat();resetItems();
let booted=false;
function boot(){if(booted)return;booted=true;
  captureEnv([spider,cat,blob,dust].concat(FLIES.map(f=>f.mesh)));
  $('load').hidden=true;}
if(loading<=0)boot();else onReady.push(boot);
menu();
let last=performance.now(),secretShown=false,tAll=0,hudZone=null,hudFly=null;const HINT0=$('hint').textContent;
let frozen=false,hudN=0;
function frame(now){requestAnimationFrame(frame);
  let dt=(now-last)/1000;last=now;if(!frozen)perfTick(dt,!running);if(dt>0.05)dt=0.05;if(dt<=0)return;tAll+=dt;
  if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').style.opacity=0;}
  if(running&&!paused){
    tGame+=dt;webCD-=dt;
    const inp=readInput(dt);
    if(IN.zip){IN.zip=false;doZip();}if(IN.pull){IN.pull=false;doPull();}
    stepSpider(dt,inp);
    updItems(dt);updFlies(dt,tAll);updCat(dt,tAll);updWebs(dt);
    if(SP.safe&&SP.hp<3){SP.healT+=dt;if(SP.healT>5){SP.healT=0;SP.hp++;toast('Отдохнул на ковре: +1 ♥');}}else SP.healT=0;
    if(SP.inPack){if(SECRET.light)SECRET.light.intensity=lerp(SECRET.light.intensity,1.6,dt*3);
      if(!secretShown){secretShown=true;sfx('secret');toast('★ СЕКРЕТНАЯ ЗОНА! Ты внутри рюкзака. Золотой паук открыт');if(!S.secret){S.secret=true;save();}}}
    else if(SECRET.light)SECRET.light.intensity=lerp(SECRET.light.intensity,0,dt*3);
    updCamera(dt);computeAim();updEnv(camera.position);
    if(HOUSE.drawTV&&(HOUSE.tvT-=dt)<0){HOUSE.tvT=0.2;HOUSE.drawTV(tAll);}
    // HUD
    if((hudN++%6)===0){   // ten times a second is plenty for the text on screen
    $('hearts').innerHTML='♥'.repeat(Math.max(0,SP.hp))+'<i>'+'♥'.repeat(Math.max(0,3-SP.hp))+'</i>';
    $('flies').innerHTML='Мухи: <b>'+flyEaten+'</b> / '+flyGoal;
    { const zn=zoneAt(SP.p.x,SP.p.z,0.16);if(zn&&zn!==hudZone){hudZone=zn;}
      let left=0;if(hudZone&&mode!=='hunt')for(const f of FLIES)if(!f.eaten&&!f.gold){const fz=zoneAt(f.home.x,f.home.z,0.3);if(fz===hudZone)left++;}
      $('zone').textContent=hudZone?hudZone.name+(mode!=='hunt'?' · мух здесь: '+left:''):'';
      const fl=SP.mode==='fly';if(fl!==hudFly){hudFly=fl;$('touch').classList.toggle('fly',fl);$('bFly').innerHTML=fl?'СЕСТЬ':'ВЗЛЁТ';$('bRun').textContent=fl?'УСКОР':'БЕГ';
        $('hint').textContent=fl?'ПОЛЁТ: W/S вверх-вниз · A/D поворот · стрелки вперёд и вбок · Shift быстрее · Пробел или F сложить крылья · ЛКМ паутина':HINT0;}
      $('wing').hidden=!wingLimit;if(wingLimit){$('wingBar').style.width=Math.round(SP.wing*100)+'%';$('wing').classList.toggle('low',SP.wing<0.25);} }
    $('htime').textContent=fmt(tGame);$('safe').hidden=!(SP.safe||SP.inPack);$('safe').textContent=SP.inPack?'СЕКРЕТНАЯ ЗОНА':'БЕЗОПАСНО · кот не достанет';
    $('hheld').textContent=catOn?({wander:'кот гуляет',sleep:'кот спит',hunt:'КОТ ОХОТИТСЯ',watch:'кот ждёт внизу',crouch:'КОТ ГОТОВИТСЯ К ПРЫЖКУ',pounce:'ПРЫЖОК!',stuck:'кот в паутине',scared:'кот убегает',toy:'кот играет'}[C.state]||''):'';
    }
    // fly buzz louder when a fly is near the camera
    if(wingG){const wk=WING.k,sp=SP.v.length();wingG.gain.value=lerp(wingG.gain.value,wk*(0.05+Math.min(0.05,sp*0.03)),0.2);wingO.frequency.value=88+sp*16;wingF.frequency.value=520+sp*260;}
    if(buzzG){let nd=9;for(const f of FLIES)if(!f.eaten)nd=Math.min(nd,f.pos.distanceTo(camera.position));buzzG.gain.value=lerp(buzzG.gain.value,clamp(0.05-nd*0.06,0,0.05),0.1);}
  }else if(!running){
    // menu: slow orbit around the room
    const a=tAll*0.08;camera.position.set(2.35+Math.cos(a)*1.3,1.25+Math.sin(a*0.7)*0.25,2.05+Math.sin(a)*1.2);camera.up.set(0,1,0);camera.lookAt(2.35,0.5,2.05);
    updFlies(dt,tAll);if(catOn||true){cat.visible=true;}updCatIdle(dt,tAll);
    if(buzzG)buzzG.gain.value=0;if(wingG)wingG.gain.value=0;
  }
  if(dust){dust.material.uniforms.uT.value=tAll;dust.material.uniforms.uPx.value=(POST.h||innerHeight)/(2*Math.tan(camera.fov*Math.PI/360));}
  if(SECRET.hint)SECRET.hint.material.opacity=0.2+Math.sin(tAll*2.4)*0.15;
  if(frozen)return;
  renderHero(SP.p,running&&SHADOWS);
  renderFrame(tAll,running?camera.position.distanceTo(SP.p):0);
}
// in the menu the cat just strolls around
function updCatIdle(dt,t){const keep=running;const sv=catOn;catOn=true;if(C.state==='hunt'||C.state==='watch'||C.state==='crouch'||C.state==='pounce'){C.state='wander';pickWander();}updCat(dt,t);catOn=sv;}
requestAnimationFrame(frame);
window.__P={world,ZONES,HB,THREE,LM,STAT,LIGHT,PKU,POST,renderer,scene,camera,freeze:(v)=>{frozen=false;if(v){renderHero(SP.p,running&&SHADOWS);for(let i=0;i<(POST.auto?2:1);i++){POST.ef=0;renderFrame(tAll,running?camera.position.distanceTo(SP.p):0);POST.exposure=POST.expT;}}frozen=v;},setCamD:(d)=>{S.camd=d;},showCat:(v)=>{catOn=v;cat.visible=v;},SP,C,FLIES,ITEMS,SOL,startGame,castRay,HIT,IN,keys,PLAT,spiderAccess,get running(){return running;}};
// test hook: run the simulation with fixed steps (headless browsers are slow)
window.__P.sim=(n,dt,inp,noCat)=>{for(let i=0;i<n;i++){tAll+=dt;const k=Object.assign({mx:0,my:0,run:false,jump:false,yaw:0,pitch:0,up:0,fwd:0,side:0,boost:false,fly:false},inp);if(i>0){k.jump=false;k.fly=false;}
  stepSpider(dt,k);updItems(dt);updFlies(dt,tAll);if(!noCat)updCat(dt,tAll);updWebs(dt);updCamera(dt);}computeAim();
  return {p:SP.p.toArray().map(v=>+v.toFixed(3)),n:SP.n.toArray().map(v=>+v.toFixed(2)),f:SP.f.toArray().map(v=>+v.toFixed(2)),mode:SP.mode,aim:AIM.kind,cat:C.state,hp:SP.hp};};
window.__P.zip=()=>{computeAim();doZip();};window.__P.pull=()=>{computeAim();doPull();};
window.__P.shot=(pos,tgt,foc)=>{frozen=true;updEnv(V3(pos[0],pos[1],pos[2]));camera.position.set(...pos);camera.up.set(0,1,0);camera.lookAt(...tgt);camera.updateMatrixWorld();renderHero(SP.p,SHADOWS);for(let i=0;i<2;i++){POST.ef=0;renderFrame(tAll,foc||camera.position.distanceTo(SP.p));POST.exposure=POST.expT;}};
window.__P.setSP=(p,n,f,pitch)=>{SP.p.set(...p);SP.n.set(...n).normalize();SP.f.set(...f).normalize();SP.mode='surf';if(pitch!=null)SP.pitch=pitch;camSnap=true;updCamera(0.016);computeAim();};

/* ---------- Export for tools/bake (only with ?bake=1) ---------- */
if(BAKING)window.__P.exportBake=function(){
  const b64=(ta)=>{const u=new Uint8Array(ta.buffer,ta.byteOffset,ta.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);};
  const albC=new Map();
  const s2l=c=>c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4);
  const albedo=(m)=>{if(albC.has(m))return albC.get(m);let a=[1,1,1];
    if(m.color)a=[m.color.r,m.color.g,m.color.b];
    if(m.map&&m.map.image){try{const c=document.createElement('canvas');c.width=c.height=24;const g=c.getContext('2d');g.drawImage(m.map.image,0,0,24,24);const d=g.getImageData(0,0,24,24).data;
      let r=0,gg=0,b=0;for(let i=0;i<d.length;i+=4){r+=s2l(d[i]/255);gg+=s2l(d[i+1]/255);b+=s2l(d[i+2]/255);}const n=d.length/4;a=[a[0]*r/n,a[1]*gg/n,a[2]*b/n];}catch(e){}}
    if(!m.isMeshStandardMaterial)a=[0,0,0];
    albC.set(m,a);return a;};
  // charts
  const ch=LM.charts;let nt=0;ch.forEach(c=>nt+=c.tris.length);
  const cmeta=new Float32Array(ch.length*15),ct=new Float32Array(nt*24);let o=0;
  const ax=new THREE.Vector3();
  ch.forEach((c,ci)=>{const e=c.e,P=e.g.attributes.position.array;
    cmeta.set([c.x0,c.y0,c.iw,c.ih,o,c.tris.length],ci*15);cmeta.set(albedo(e.mat),ci*15+12);
    ax.setFromMatrixColumn(e.m,c.iu).multiplyScalar(c.lw/(c.iw-1));cmeta.set([ax.x,ax.y,ax.z],ci*15+6);
    ax.setFromMatrixColumn(e.m,c.iv).multiplyScalar(c.lh/(c.ih-1));cmeta.set([ax.x,ax.y,ax.z],ci*15+9);
    for(const t of c.tris){for(let j=0;j<3;j++){const i=t+j;
        ct[o*24+j*2]=(P[i*3+c.iu]-c.u0)/c.lw*(c.iw-1);ct[o*24+j*2+1]=(P[i*3+c.iv]-c.v0)/c.lh*(c.ih-1);
        ct[o*24+6+j*3]=e.wp[i*3];ct[o*24+7+j*3]=e.wp[i*3+1];ct[o*24+8+j*3]=e.wp[i*3+2];
        ct[o*24+15+j*3]=e.wn[i*3];ct[o*24+16+j*3]=e.wn[i*3+1];ct[o*24+17+j*3]=e.wn[i*3+2];}
      o++;}});
  // occluders: every static triangle + the brick castle
  let no=0;for(const e of STAT)if(!e.noBake)no+=e.wp.length/9;no+=BR.length*12;
  const op=new Float32Array(no*9),oa=new Float32Array(no*3),ou=new Float32Array(no*6);let k=0;
  for(const e of STAT){if(e.noBake)continue;const al=albedo(e.mat),n=e.wp.length/9;
    for(let t=0;t<n;t++){for(let j=0;j<9;j++)op[k*9+j]=e.wp[t*9+j];oa.set(al,k*3);
      for(let j=0;j<3;j++){if(e.lm){ou[k*6+j*2]=e.uv2[(t*3+j)*2]*LM.size;ou[k*6+j*2+1]=e.uv2[(t*3+j)*2+1]*LM.size;}else{ou[k*6+j*2]=-1;ou[k*6+j*2+1]=-1;}}
      k++;}}
  const bg=new THREE.BoxGeometry(1,1,1).toNonIndexed().attributes.position.array,cc=new THREE.Color();
  for(const b of BR){cc.setHex(b.col).convertSRGBToLinear();for(let t=0;t<12;t++){for(let j=0;j<3;j++){op[k*9+j*3]=b.x+bg[(t*3+j)*3]*b.lx;op[k*9+j*3+1]=b.y+(bg[(t*3+j)*3+1]+0.5)*b.h;op[k*9+j*3+2]=b.z+bg[(t*3+j)*3+2]*b.lz;ou[k*6+j*2]=-1;ou[k*6+j*2+1]=-1;}oa.set([cc.r,cc.g,cc.b],k*3);k++;}}
  return {W,D,H,lm:{size:LM.size,dens:LM.dens,hash:LM.hash,used:LM.used,n:ch.length},
    light:{sunDir:LIGHT.sunDir.toArray(),sunCol:LIGHT.sunCol,sunI:LIGHT.sunI,skyZen:LIGHT.skyZen,skyHor:LIGHT.skyHor,gnd:LIGHT.gnd,em:LIGHT.em,sunBox:LIGHT.sunBox},
    vol:{min:[HB.x0+0.4,0.05,HB.z0+0.35],max:[HB.x1-0.35,H-0.05,HB.z1-0.5]},zones:ZONES.map(z=>[z.x0,z.x1,z.z0,z.z1]),
    cmeta:b64(cmeta),ct:b64(ct),op:b64(op),oa:b64(oa),ou:b64(ou)};
};
