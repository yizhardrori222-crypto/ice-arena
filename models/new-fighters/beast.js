import * as THREE from 'three';
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
export const U={uT:{value:0},uGlow:{value:1},tD:{value:null},kL:{value:new THREE.Vector3(.5,.7,.6)}};
/* fine grain seen only from close: rg = pores and scratches, ba = woven thread */
function grain(){const N=512,h=new Float32Array(N*N),w=new Float32Array(N*N),o=new Uint8Array(N*N*4);let sd=7;const rn=()=>(sd=(sd*1103515245+12345)&0x7fffffff)/0x7fffffff;
  for(const[f,a]of[[32,.9],[64,.8],[128,.7],[256,.5]]){const g=new Float32Array(f*f);for(let i=0;i<f*f;i++)g[i]=rn();const c=N/f;for(let y=0;y<N;y++){const v=y/c,j=v|0,q=v-j,b=q*q*(3-2*q),j1=(j+1)%f;for(let x=0;x<N;x++){const u=x/c,i=u|0,p=u-i,d=p*p*(3-2*p),i1=(i+1)%f;h[y*N+x]+=a*((g[j*f+i]*(1-d)+g[j*f+i1]*d)*(1-b)+(g[j1*f+i]*(1-d)+g[j1*f+i1]*d)*b)}}}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=Math.PI*2/N*32,a=Math.sin(x*k),b=Math.sin(y*k),t=((x/16|0)+(y/16|0))&1;w[y*N+x]=(t?Math.abs(a)*.9:Math.abs(b)*.9)+.12*h[y*N+x]}
  const g=(A,x,y)=>A[((y+N)%N)*N+(x+N)%N],q=v=>Math.max(0,Math.min(255,128+v*127));for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4;o[i]=q((g(h,x-1,y)-g(h,x+1,y))*1.5);o[i+1]=q((g(h,x,y-1)-g(h,x,y+1))*1.5);o[i+2]=q((g(w,x-1,y)-g(w,x+1,y))*1.1);o[i+3]=q((g(w,x,y-1)-g(w,x,y+1))*1.1)}
  const t=new THREE.DataTexture(o,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
async function unpack(D){const u=new Uint8Array(await new Response(new Blob([b64(D.z)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());let o=0;
  const rd=(n,c,T)=>{const s=T.BYTES_PER_ELEMENT,N=n*c,r=new T(N),raw=new Uint8Array(N*s);for(let b=0;b<s;b++)for(let i=0;i<N;i++)raw[i*s+b]=u[o+b*N+i];o+=N*s;const p=new T(raw.buffer);for(let k=0;k<c;k++){let a=0;for(let i=0;i<n;i++){a+=p[k*n+i];r[i*c+k]=a;a=r[i*c+k]}}return r};
  const n=D.n,p=rd(n,3,Uint16Array),nn=rd(n,4,Uint8Array),uv=rd(n,2,Uint16Array),kd=rd(n,1,Uint8Array),ix=rd(n,4,Uint8Array),w=rd(n,4,Uint8Array),f=rd(D.t*3,1,Uint32Array),P=new Float32Array(n*3);for(let i=0;i<n*3;i++)P[i]=p[i]/65535*D.sz[i%3]+D.lo[i%3];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(nn.buffer),4,true));g.setAttribute('uv',new THREE.BufferAttribute(uv,2,true));g.setAttribute('kd',new THREE.BufferAttribute(new Float32Array(kd),1));g.setAttribute('skinIndex',new THREE.BufferAttribute(ix,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(w,4,true));g.setIndex(new THREE.BufferAttribute(f,1));return g}
const tex=async(s,srgb,an)=>{const im=await createImageBitmap(new Blob([b64(s)],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),t=new THREE.Texture(im);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=an;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;return t};
export async function mk(D,{an=4}={}){
  U.tD.value??=grain();const S=D.sets||[D],made=await Promise.all(S.map(d=>mkSet(d,D,an)));
  const B=D.bones.map(([n])=>{const b=new THREE.Bone();b.name=n;return b}),bones={},J={};D.bones.forEach(([n,p,q],i)=>{bones[n]=B[i];J[n]=q});const root=new THREE.Group();D.bones.forEach(([n,p,q],i)=>{const o=p?J[p]:[0,0,0];B[i].position.set(q[0]-o[0],q[1]-o[1],q[2]-o[2]);(p?bones[p]:root).add(B[i])});
  const sk=new THREE.Skeleton(B),mm=made.map(({g,m})=>{const me=new THREE.SkinnedMesh(g,m);me.castShadow=me.receiveShadow=true;me.frustumCulled=false;root.add(me);return me});root.updateMatrixWorld(true);sk.calculateInverses();for(const me of mm)me.bind(sk);
  const R=Math.PI/180,e=new THREE.Euler(),P={};for(const n in D.pose||{}){if(n==='@'){continue}P[n]=new THREE.Quaternion().setFromEuler(e.set(...D.pose[n].map(x=>x*R),'YXZ'))}
  const rest={};for(const n in bones)rest[n]=bones[n].position.clone();
  const q=new THREE.Quaternion(),hum=!!bones.leftUpperArm,off=D.pose?.['@'];
  const add=(n,x,y,z)=>{const b=bones[n];if(b)b.quaternion.multiply(q.setFromEuler(e.set(x*R,y*R,z*R,'XYZ')))};
  const pose=(t,k=1)=>{for(const n in bones){bones[n].quaternion.copy(P[n]||q.identity());bones[n].position.copy(rest[n])}if(off&&bones.hips){bones.hips.position.x+=off[0];bones.hips.position.y+=off[1];bones.hips.position.z+=off[2]}
    const s=Math.sin(t*1.7)*k;if(hum){add('spine',s*.7,0,0);add('chest',-s*1.1,Math.sin(t*.6)*1.2*k,0);add('upperChest',-s*.7,0,0);add('head',s*.9,Math.sin(t*.43)*4*k,0);for(const[a,d]of[['left',1],['right',-1]]){add(a+'UpperArm',0,0,s*1.1*d);add(a+'LowerArm',-s*.9,0,0)}bones.hips.position.y+=(D.fly?Math.sin(t*1.1)*.05:s*.003)*k}
    for(const[n,x,y,z,f,ph]of D.sway||[]){const a=Math.sin(t*f+ph)*k,b=Math.sin(t*f*.63+ph*1.7)*k;add(n,x*a,y*b,z*(a*.6+b*.4))}for(const[n,x,y,z]of D.spin||[])add(n,x*t*57.3,y*t*57.3,z*t*57.3);root.updateMatrixWorld(true)};
  pose(0);return{root,bones,mesh:mm[0],meshes:mm,pose,D,dispose(){for(const{g,m,texs}of made){g.dispose();m.dispose();texs.forEach(t=>{t.image.close?.();t.dispose()})}}}
}
async function mkSet(d,D,an){const [g,tc,tn,tp]=await Promise.all([unpack(d),tex(d.tex[0],1,an),tex(d.tex[1],0,an),tex(d.tex[2],0,an)]);
  const m=new THREE.MeshStandardMaterial({map:tc,normalMap:tn,side:THREE.DoubleSide,alphaTest:d.alpha?.45:0,shadowSide:THREE.DoubleSide});const own={tP:{value:tp},rimC:{value:new THREE.Color(D.rim||'#6fb8ff')},rimK:{value:D.rimk??.35},uMu:{value:d.mu||0}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,own);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;attribute float kd;varying float vK;varying vec3 vB;').replace('#include <begin_vertex>','#include <begin_vertex>\nvK=kd;vB=position;if(mod(kd,8.)>5.5&&mod(kd,8.)<6.5){float w=uT*7.+position.x*31.+position.z*23.;transformed+=vec3(sin(w+position.y*26.),.6*sin(w*1.3+position.y*17.),cos(w*.9+position.y*21.))*.0085;}');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D tP,tD;uniform float uT,uGlow,rimK,uMu;uniform vec3 rimC,kL;float kd_,cl_;vec4 dt;varying float vK;varying vec3 vB;vec3 gT,gP;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 stars(vec3 d){vec3 c=vec3(0.);for(int k=0;k<3;k++){float s=34.+float(k)*27.;vec3 g=d*s,i=floor(g),f=fract(g)-.5;float h=h31(i+float(k)*7.);vec3 o=vec3(h31(i+3.1),h31(i+5.7),h31(i+9.2))-.5;float r=length(f-o*.6);c+=step(.90,h)*exp(-r*r*(70.+40.*float(k)))*mix(vec3(.7,.85,1.),vec3(1.,.85,.6),h31(i+1.7))*(1.4+1.2*sin(uT*2.+h*90.));}return c;}`)
    .replace('#include <map_fragment>',`#include <map_fragment>
cl_=floor(vK/8.+.01);kd_=vK-8.*cl_;dt=vec4(.5);if(uMu>0.){float f=cl_<1.5?14.:cl_<2.5?16.:cl_<3.5?11.:cl_<4.5?5.:cl_<5.5?9.:cl_<6.5?4.:0.;vec2 q=vMapUv*uMu*f;dt=texture2D(tD,cl_<1.5?q*vec2(.35,1.9):q);}gT=texture2D(normalMap,vNormalMapUv).xyz;gP=texture2D(tP,vMapUv).xyz;
if(kd_>1.5&&kd_<2.5){vec3 q=vB+normalize(vViewPosition)*.10;float a=vn(q*7.+uT*.05),b=vn(q*19.-uT*.04),n=a*.65+b*.35;vec3 neb=mix(vec3(.006,.008,.05),vec3(.17,.04,.40),smoothstep(.38,.72,n));neb=mix(neb,vec3(.10,.42,.75),smoothstep(.58,.85,a)*.8);neb+=vec3(.9,.35,.45)*pow(smoothstep(.55,.95,b),2.)*.35;diffuseColor.rgb=mix(diffuseColor.rgb*.35,neb*.7,.85);}`)
    .replace('#include <normal_fragment_maps>','vec3 mapN=vec3(gT.xy*2.-1.,0.);if(cl_>.5){vec2 dn=(cl_>1.5&&cl_<2.5?dt.ba:dt.rg)*2.-1.;mapN.xy+=dn*(cl_<1.5?.10:cl_<2.5?.22:cl_<3.5?.16:cl_<4.5?.42:cl_<5.5?.16:.10);}mapN.z=sqrt(max(.02,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(max(gP.x,gP.y*.24)+(cl_>.5?(dt.r-.5)*.35:0.),.06,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=gP.y;')
    .replace('#include <emissivemap_fragment>',`vec3 vd=normalize(vViewPosition);float nv=abs(dot(vd,normal)),fr=pow(1.-nv,3.);
float E=gP.z;vec3 ec=diffuseColor.rgb;{float mx_=max(ec.r,max(ec.g,ec.b))+1e-4;vec3 hu=pow(ec/mx_,vec3(1.9-.9*nv*nv));totalEmissiveRadiance+=hu*mx_*E*(3.1+.7*sin(uT*2.1+vB.y*5.))*uGlow;}diffuseColor.rgb*=1.-.85*E;
if(kd_>.5&&kd_<1.5){float b=pow(1.-abs(dot(vd,normal)),1.6);totalEmissiveRadiance+=ec*(.05+.42*b)*gT.z+vec3(.45,.8,1.)*fr*.5;}
else if(kd_>1.5&&kd_<2.5){totalEmissiveRadiance+=diffuseColor.rgb*.9+stars(vB*1.25+normalize(vViewPosition)*.07)*2.6+vec3(.26,.24,.95)*fr*1.1;}
else if(kd_>2.5&&kd_<3.5){float s=vn(vB*9.-vec3(0.,uT*1.6,0.))*.6+vn(vB*21.-vec3(0.,uT*2.6,0.))*.4;if(s<.22+.5*(1.-gT.z*0.-diffuseColor.a))discard;totalEmissiveRadiance+=rimC*fr*1.2;}
totalEmissiveRadiance+=rimC*fr*rimK*gT.z*(1.-E);if(cl_>2.5&&cl_<3.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.13,.05,.045)*(.5+nv)*gT.z;`)
    .replace('#include <opaque_fragment>','outgoingLight=min(outgoingLight,vec3(7.));\n#include <opaque_fragment>').replace('#include <aomap_fragment>',`if(cl_>6.5){vec3 T=normalize(tbn[1]),L=normalize((viewMatrix*vec4(kL,0.)).xyz),H=normalize(L+normalize(vViewPosition));float a=dot(T,H)+(dt.r-.5)*.3,s1=pow(max(0.,1.-a*a),40.),b=dot(T,normalize(H+normal*.12)),s2=pow(max(0.,1.-b*b),12.);reflectedLight.directSpecular+=(vec3(.55)*s1+diffuseColor.rgb*.5*s2)*gT.z*max(.15,dot(normal,L)*.6+.4);}float ao=gT.z;reflectedLight.indirectDiffuse*=ao;reflectedLight.directDiffuse*=mix(1.,ao,.45);float so=clamp(pow(clamp(dot(normal,normalize(vViewPosition)),0.,1.)+ao,2.)-1.+ao,0.,1.);reflectedLight.indirectSpecular*=so;reflectedLight.directSpecular*=mix(1.,ao,.6);`)};
  m.customProgramCacheKey=()=>'beast'+(d.alpha?1:0);
  return{g,m,texs:[tc,tn,tp]}}
