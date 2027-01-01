import * as THREE from 'three';
import {forge,BONES,J,PAR} from './forge.js';
const {sin,cos,PI,min,max,abs,exp}=Math,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),sst=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
/* uPow: how strongly the spirit burns. uDis: 0 he is here, 1 he is gone */
export const GU={uT:{value:0},uPow:{value:.5},uDis:{value:0},gust:{value:V()},tN:{value:null},tM:{value:null},tC:{value:null},tG:{value:null},tS:{value:null}};
export async function loadTex(an=4){const T=(await import('./tex.js')).default;await Promise.all([['tN','n'],['tM','m'],['tC','c'],['tG','g'],['tS','s']].map(async([u,k])=>{const b=atob(T[k]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);const im=await createImageBitmap(new Blob([a],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),t=new THREE.Texture(im);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=an;t.minFilter=THREE.LinearMipmapLinearFilter;t.flipY=false;t.needsUpdate=true;GU[u].value=t;T[k]=''}))}
export const HEAD='uniform float uT,uPow,uDis;uniform sampler2D tN,tM,tC,tG,tS;const vec3 SP=vec3(.16,.62,1.45);vec3 bump(vec3 N,vec2 uv,vec2 n,vec3 px,vec3 py){vec2 ux=dFdx(uv),uy=dFdy(uv);vec3 a=cross(py,N),b=cross(N,px),T=a*ux.x+b*uy.x,B=a*ux.y+b*uy.y;float d=max(dot(T,T),dot(B,B));if(d<1e-20)return N;return normalize((T*n.x+B*n.y)*inversesqrt(d)*sign(dot(N,cross(px,py)))+N);}\n#define XY(t) (t.xy*2.-1.)\n';
export const wire=(m,key,vh,vb,frag,nrm)=>{m.onBeforeCompile=h=>{Object.assign(h.uniforms,GU);h.vertexShader=h.vertexShader.replace('#include <common>','#include <common>\n'+vh).replace('#include <begin_vertex>','#include <begin_vertex>\n'+vb);h.fragmentShader=h.fragmentShader.replace('#include <common>','#include <common>\n'+vh.replace(/(attribute|uniform)[^;]*;/g,'')+HEAD).replace('#include <map_fragment>','vec3 em=vec3(0.),c=vec3(0.);float mt=0.,rg=.8,ao=1.;'+frag+'diffuseColor.rgb=c;').replace('#include <roughnessmap_fragment>','float roughnessFactor=rg;').replace('#include <metalnessmap_fragment>','float metalnessFactor=mt;').replace('#include <normal_fragment_maps>','{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);'+nrm+'}').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=em;').replace('#include <aomap_fragment>','{float a=clamp(ao*1.15,0.,1.);reflectedLight.indirectDiffuse*=a;reflectedLight.indirectSpecular*=mix(a*a,a,.3);reflectedLight.directSpecular*=.25+.75*smoothstep(.05,.5,a);reflectedLight.directDiffuse*=.5+.5*a;}')};m.customProgramCacheKey=()=>key;return m};
/* old iron, torn mail, leather, bone. aU: place on the plate, distance to its borders (m). aA: kind, shade. aG: damage, seed */
const ironMat=(sp=0)=>wire(new THREE.MeshStandardMaterial({side:2}),'wr-iron'+sp,'attribute vec4 aU;attribute vec2 aA,aG;varying vec4 vU;varying vec2 vA,vG;varying vec3 vR;flat varying float vK;','vU=aU;vA=aA;vG=aG;vK=floor(aA.x*255.+.5);vR=position;',`
 int k=int(vK+.5);ao=vA.y;vec2 q=vU.zw-abs(vU.xy);float d=min(q.x,q.y),dm=vG.x;vec2 uv=vU.xy+vec2(vG.y*7.3,vG.y*3.1);
 vec4 t1=texture2D(tN,uv*2.1),t2=texture2D(tM,uv*1.25+.37),t3=texture2D(tN,uv*8.3+.5);const float BD=${sp?'0.':'1.'};bool plate=vU.w<5.${sp?'&&false':''};float hd=BD*step(1.76,vR.y)*step(abs(vR.x),.16);
 /* where he is missing */
 float lim=9.,brk=t2.b;if(plate){float e=1.-smoothstep(0.,.006+.034*dm,d);lim=1.03-dm*(k==1?.42:.20)-brk-e*.62*smoothstep(.15,.6,dm+brk*.35);}
 if(BD>.5&&k!=5){float feet=smoothstep(.56,.12,vR.y);lim=min(lim,1.02-brk*.55-feet*1.12+step(.56,vR.y)*9.);}
 lim=min(lim,1.05-uDis*1.12-brk*.9+step(uDis,.001)*9.);
 float wd=9.;if(BD>.5&&(k<5&&k!=2&&k!=4||plate)){vec3 o=vR-vec3(.072,1.505,.195);wd=length(o*vec3(1.,.85,.6))-.026-.034*(brk-.5);if(abs(vR.x)<.2&&vR.z>.05)lim=min(lim,wd*9.);}
 float slit=9.;
 if(k==6||(k==4&&plate&&hd>.5&&vR.z>.06)){float x=abs(vR.x),y=vR.y;vec2 e=vec2(x-.042,y-1.9515-.40*(x-.042));slit=max(e.y-.0022,-e.y-.0098*(1.-e.x*e.x/.00080));if(abs(e.x)>.0282)slit=9.;
  float n=floor((x-.0015)/.0138);float sx=abs(x-.0015-(n+.5)*.0138),top=1.858-.004*n-.002*sin(n*5.+step(0.,vR.x)*3.),bt=1.800+.007*n;if(n<4.)slit=min(slit,max(sx-.0021,max(y-top,bt-y)));
  float jb=max(y-(1.990-.34*max(0.,vR.x-.055)+(brk-.5)*.034),(.006+(t2.r-.5)*.020-.10*(y-1.90)*step(1.90,y))-vR.x);lim=min(lim,jb*14.);if(slit<0.)discard;}
 if(hd>.5&&k!=5&&plate&&vR.z>.0){float cx=.050+.013*sin(vR.y*88.)+.006*sin(vR.y*231.);float cr=abs(vR.x-cx)-.0030*smoothstep(2.115,2.03,vR.y)*smoothstep(1.95,1.985,vR.y);slit=min(slit,cr);if(cr<0.)discard;}
 if(lim<0.)discard;
 float rag=1.-smoothstep(0.,.055,lim),lip=1.-smoothstep(.0,.0028,slit);
 float co=t2.r,ba=t2.g,cav=t1.b,crv=1.-smoothstep(.0,.0075,d);
 if(k==1){vec2 p=vU.xy/.0092;p.x+=.5*mod(floor(p.y),2.);vec2 e=fract(p)-.5;float r=length(e*vec2(1.,1.2)),f=1.-smoothstep(.15,.6,fwidth(p.x)),ring=1.-smoothstep(.08,.18,abs(r-.36));if(f>.4&&ring<.05&&r<.22)discard;c=mix(vec3(.022,.030,.046),vec3(.13,.17,.24),mix(.35,ring,f))*(.5+.8*(1.-co));mt=.85;rg=mix(.6,.38,ring*f)+.25*co;}
 else if(k==5){c=mix(vec3(.055,.065,.075),vec3(.30,.33,.33),smoothstep(.25,.85,cav*.6+(1.-co)*.5+(t3.b-.5)*.5));ao=smoothstep(.02,.42,ao);c*=.10+1.15*ao;ao=.35+.65*ao;rg=.62;em+=c*vec3(.25,.42,.70)*(.10+.30*uPow)*max(0.,dot(normalize(vNormal),normalize(vec3(-.55,.45,.7))));vec2 e=vec2(abs(vR.x)-.030,vR.y-1.951);float s=exp(-dot(e,e)*5200.)*step(0.,vR.z);em+=SP*(s*(.35+1.3*uPow)+.018*uPow*(1.-ao)+.35*uPow*exp(-pow((vR.y-1.873)/.007,2.))*step(.05,vR.z)*(1.-smoothstep(.1,.5,ao)));}
 else if(k==4){c=mix(vec3(.010,.012,.018),vec3(.050,.056,.072),cav*.7+ba*.5);mt=.55;rg=.62+.2*co;}
 else{/* iron: black-blue, eaten by salt, bare where it was struck */
  vec3 base=mix(vec3(.030,.052,.110),vec3(.085,.135,.235),cav);if(k==2)base=mix(vec3(.12,.16,.23),vec3(.36,.44,.56),cav);
  float eat=smoothstep(.50,.80,co+(.5-ao)*.35-(k==2?.18:0.)),br=clamp(ba*.9+crv*smoothstep(.25,.75,t2.b*.5+cav*.7)*.95,0.,1.)*(1.-eat*.65);
  vec3 salt=mix(vec3(.040,.058,.085),vec3(.17,.23,.31),smoothstep(.35,.8,t3.b*.6+t2.b*.5));
  c=mix(base,salt,eat);mt=mix(1.,.18,eat);rg=mix(.30+.22*(1.-cav)+.16*t2.b,.88,eat);c=mix(c,vec3(.40,.50,.66),br*.80);rg=mix(rg,.24,br*.7);mt=mix(mt,1.,br);
  float gv=smoothstep(.0026,.0010,abs(d-.0145))*step(d,1.)*float(plate);c*=1.-.65*gv;float soot=1.-smoothstep(.08,.52,ao);c*=1.-.78*soot;rg=mix(rg,.9,soot*.6);}
 c*=1.-.80*max(rag*.8,lip);c*=1.-.75*(1.-smoothstep(.0,.030,wd));rg=mix(rg,.9,rag);
 em+=SP*(rag*rag*(.008+.10*uPow*uPow)*float(plate)+pow(rag,3.)*uDis*3.)*(k==4?.4:1.);em+=SP*(1.-smoothstep(.0,.014,wd))*(.04+.34*uPow);em+=SP*lip*(.03+.35*uPow)*hd;
 if(!gl_FrontFacing){c*=.35;em+=SP*.02*uPow;}
 vec2 bn=XY(t1)*(k==5?.35:k==1?.3:1.)+XY(t3)*(k==5?.25:.42);if(k==6||plate)bn*=1.;`,
 'normal=bump(normal,uv,vec2(bn.x,bn.y)*1.05,px,py);');
/* spirit: seen only through the holes */
const ghostMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:GU,vertexShader:`attribute vec4 aU;varying vec4 vU;varying vec3 vN,vP,vR;
#include <common>
#include <skinning_pars_vertex>
void main(){vU=aU;vR=position;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vN=normalMatrix*objectNormal;vec4 m=modelViewMatrix*vec4(transformed,1.);vP=-m.xyz;gl_Position=projectionMatrix*m;}`,fragmentShader:HEAD+`varying vec4 vU;varying vec3 vN,vP,vR;void main(){float f=1.-abs(dot(normalize(vN),normalize(vP)));float a=texture2D(tM,vU.xy*vec2(1.7,.7)+vec2(0.,uT*.10)).b,b=texture2D(tM,vU.xy*vec2(3.1,1.2)-vec2(.3,-uT*.21)).b;float s=smoothstep(.45,.95,a*.65+b*.5);float ft=smoothstep(.02,.42,vR.y);gl_FragColor=vec4(SP*(.010+.10*f*f+.42*s*s)*(.15+.85*uPow)*ft*(1.-uDis),1.);}`});
/* rags */
const clothMat=()=>wire(new THREE.MeshStandardMaterial({side:2,roughness:1}),'wr-cloth','attribute vec4 aU;attribute vec2 aG;uniform vec3 gust;uniform float uT;varying vec4 vU;varying vec2 vG;varying vec3 vR;',`vU=aU;vG=aG;vR=position;{float f=aG.x,g=f*f,s=aG.y*40.,t=uT;vec3 w=vec3(sin(position.y*4.2+t*1.5+s)+.6*sin(position.x*5.+position.y*7.-t*2.3+s),.35*sin(t*1.9+position.x*6.+s),sin(position.x*5.5+position.y*3.1-t*1.8+s)+.5*sin(position.y*9.+t*2.9));transformed+=w*vec3(.030,.018,.040)*(f*.6+g*1.6)+gust*g;}`.replace('float f=','float f='),`
 float v=vU.w,hair=step(.79,vG.y);vec2 uv=vU.xy+vG.y*3.;vec3 w=texture2D(tC,uv*4.).rgb,w2=texture2D(tM,uv*1.3).rgb;float tr=texture2D(tC,vec2(uv.y*.62,uv.x*1.05)).b*.75+w2.b*.25,lim;
 if(hair>.5){float st=texture2D(tC,vec2(v*.25+vG.y,vU.z*.9+vG.y*9.)).b;lim=.98-v*.75-st*.55-abs(vU.z-.5)*.9*v;c=vec3(.05,.07,.10);rg=.6;em=SP*(.03+.22*uPow)*(1.-v)*(.15+st)*smoothstep(.02,.22,v);if(lim<0.)discard;}
 else{lim=1.16-tr-v*v*.95-smoothstep(.95,1.,w2.b)*.4;lim=min(lim,(min(vU.z,1.-vU.z)+(step(.29,vG.y)*step(vG.y,.56)))*6.-tr*.35+.05);lim=min(lim,1.05-uDis*1.12-w2.b*.9+step(uDis,.001)*9.);if(lim<0.)discard;
  float fr=1.-smoothstep(0.,.07,lim);c=mix(vec3(.013,.018,.031),vec3(.040,.050,.072),w2.r*.7+v*.35)*(.55+.6*tr);c=mix(c,vec3(.085,.10,.13),smoothstep(.6,.95,w2.b)*.35*v);c*=1.-.5*fr;rg=.95;em=SP*(pow(fr,3.)*(.03+.15*uPow)*v+pow(fr,2.)*uDis*2.);ao=.55+.45*smoothstep(.0,.25,v);}
 `,'normal=bump(normal,uv,XY(texture2D(tC,uv*4.))*.55*(1.-hair)+XY(texture2D(tN,uv*1.6))*.5,px,py);');
const gun=async s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const o=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());let l=0;for(let i=0;i<o.length;i++)o[i]=l=(l+o[i])&255;return o};
function geo(m,sh,skin){const n=m.p.length,g=new THREE.BufferGeometry(),P=new Float32Array(n*3),N=new Int16Array(n*4),U=new Float32Array(n*4),A=new Uint8Array(n*2),D=new Float32Array(n*2);for(let i=0;i<n;i++){P.set(m.p[i],i*3);for(let j=0;j<3;j++)N[i*4+j]=m.n[i][j]*32767;U.set(m.u[i],i*4);A[i*2]=m.k[i];A[i*2+1]=sh?sh[i]:255;D.set(m.g[i],i*2)}
 g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('aU',new THREE.BufferAttribute(U,4));g.setAttribute('aA',new THREE.BufferAttribute(A,2,true));g.setAttribute('aG',new THREE.BufferAttribute(D,2));if(skin){const I=new Uint8Array(n*4),W=new Uint8Array(n*4);for(let i=0;i<n;i++){I[i*4]=m.b[i][0];I[i*4+1]=m.b[i][1];const w=Math.round(m.w[i]*255);W[i*4]=w;W[i*4+1]=255-w}g.setAttribute('skinIndex',new THREE.BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4,true))}g.setIndex(new THREE.BufferAttribute(new Uint32Array(m.f),1));return g}
const PALM={r:V(-1.0,1.632,.004),l:V(1.0,1.632,.004)};
export async function mkGuard(MV){const F=forge(),S=(await import('./shade.js')).default,gB=geo(F.body,await gun(S.body),1),gS=geo(F.spear,await gun(S.spear),0),gG=geo(F.ghost,null,1),gC=geo(F.cloth,null,1),root=new THREE.Group(),bones=[],by={},wp={};
 for(const n of BONES){const b=new THREE.Bone();b.name=n;wp[n]=V(...J[n]);const p=PAR[n];if(p){b.position.copy(wp[n]).sub(wp[p]);by[p].add(b)}else{b.position.copy(wp[n]);root.add(b)}by[n]=b;bones.push(b)}
 root.updateMatrixWorld(true);const mat=ironMat(),sk=new THREE.Skeleton(bones),mk=(g,m,sh)=>{const o=new THREE.SkinnedMesh(g,m);o.frustumCulled=false;o.castShadow=!!sh;o.receiveShadow=!!sh;root.add(o);o.bind(sk,o.matrixWorld.clone());return o},body=mk(gB,mat,1),cloth=mk(gC,clothMat(),1),ghost=mk(gG,ghostMat());ghost.renderOrder=4;
 const spear=new THREE.Mesh(gS,ironMat(1));spear.castShadow=spear.receiveShadow=true;spear.frustumCulled=false;root.add(spear);
 /* eyes: a hard point deep in the socket and a haze in front of the iron */
 const gm=(c,off,hard)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...GU,c:{value:c}},vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy;m.z+=${off};gl_Position=projectionMatrix*m;}`,fragmentShader:HEAD+`varying vec2 v;uniform float c;void main(){float r=length(v),fl=.88+.12*sin(uT*13.)*sin(uT*7.3);gl_FragColor=vec4((${hard?'mix(SP,vec3(.8,1.5,2.),exp(-r*r*14.))*exp(-r*r*5.)*2.2':'SP*(exp(-r*r*7.)*.22+exp(-abs(v.y)*26.)*exp(-abs(v.x)*3.2)*.16)'})*c*fl*(.35+uPow)*smoothstep(1.,.6,r)*(1.-uDis),1.);}`}),glow=(b,p,s,c,off,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(s,s),gm(c,off,h));m.position.set(...p).sub(wp[b]);m.renderOrder=6;m.frustumCulled=false;by[b].add(m);return m};
 for(const s of[1,-1]){glow('head',[s*.031,1.950,.074],s>0?.030:.036,1,'0.',1);glow('head',[s*.036,1.951,.12],.15,s>0?.9:.55,'.04',0)}glow('upperChest',[.072,1.505,.17],.26,.35,'.05',0);
 const acc=new Float32Array(MV.bones.length*4),hip=V(),hp0=by.hips.position.clone(),q=Q(),q2=Q(),E=new THREE.Euler(),eul=(x,y,z)=>q.setFromEuler(E.set(x,y,z));let t=0,tw=0,twT=1,twA=0,twB=0;
 const add=(n,u,w,loop)=>{const c=MV.clips[n],B=acc.length,A=acc;u=loop?u-Math.floor(u):min(.9999,max(0,u));const f=u*(c.n-1),i=min(c.n-2,f|0),k=f-i,q=c.q,a=i*B,b=a+B,W=w/32767;for(let j=0;j<B;j+=4){const x=q[a+j]+(q[b+j]-q[a+j])*k,y=q[a+j+1]+(q[b+j+1]-q[a+j+1])*k,z=q[a+j+2]+(q[b+j+2]-q[a+j+2])*k,v=q[a+j+3]+(q[b+j+3]-q[a+j+3])*k,s=A[j]*x+A[j+1]*y+A[j+2]*z+A[j+3]*v<0?-W:W;A[j]+=x*s;A[j+1]+=y*s;A[j+2]+=z*s;A[j+3]+=v*s}const h=c.hip,T=i*3;hip.x+=w*(h[T]+(h[T+3]-h[T])*k);hip.y+=w*(h[T+1]+(h[T+4]-h[T+1])*k);hip.z+=w*(h[T+2]+(h[T+5]-h[T+2])*k)};
 const gw=(b,p,o)=>o.copy(p).sub(wp[b]).applyMatrix4(by[b].matrixWorld),wq=(b,o)=>by[b].getWorldQuaternion(o),setW=(b,Qw)=>{by[b].parent.getWorldQuaternion(q2).invert();by[b].quaternion.copy(q2.multiply(Qw))};
 /* bend an arm so that the palm comes to a point; pole says where the elbow goes */
 const reach=(s,T,pole,hq,w)=>{const sd=s==='right'?-1:1,U=by[s+'UpperArm'],L=by[s+'LowerArm'],H=by[s+'Hand'],o0=U.quaternion.clone(),o1=L.quaternion.clone(),o2=H.quaternion.clone();const palm=V(sd*1.0,1.632,.004).sub(wp[s+'Hand']).applyQuaternion(hq),W=T.clone().sub(palm),A=U.getWorldPosition(V()),a=.31,b=.28,d=W.clone().sub(A),D=min(a+b-.004,max(.12,d.length()));d.normalize();const po=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),ca=min(1,max(-1,(a*a+D*D-b*b)/(2*a*D))),el=A.clone().addScaledVector(d,a*ca).addScaledVector(po,a*Math.sqrt(1-ca*ca)),X=el.clone().sub(A).normalize(),Y=A.clone().addScaledVector(d,D).sub(el).normalize();
  const basis=(x,back)=>{/* bone runs along x*sd; its back (-z) to the elbow side */const bx=x.clone().multiplyScalar(sd),bz=back.clone().multiplyScalar(-1).addScaledVector(bx,back.dot(bx)).normalize(),byy=V().crossVectors(bz,bx);return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(bx,byy,bz))};
  const qu=basis(X,po),ql=basis(Y,po);setW(s+'UpperArm',qu);U.updateMatrixWorld(true);/* wrist turn is shared with the forearm */setW(s+'LowerArm',ql);L.updateMatrixWorld(true);const rel=wq(s+'LowerArm',Q()).invert().multiply(hq),tw=2*Math.atan2(rel.x,rel.w);let z=tw>PI?tw-2*PI:tw<-PI?tw+2*PI:tw;L.quaternion.multiply(Q().setFromAxisAngle(V(1,0,0),z*.55));L.updateMatrixWorld(true);setW(s+'Hand',hq);if(w<1){U.quaternion.slerp(o0,1-w);L.quaternion.slerp(o1,1-w);H.quaternion.slerp(o2,1-w)}U.updateMatrixWorld(true)};
 const G={root,by,body,cloth,ghost,spear,wp,tris:(gB.index.count+gS.index.count+gG.index.count+gC.index.count)/3,sway:V(),look:null,
  claw(s,k,sp=0){const g=s==='left'?-1:1;['Index','Middle','Ring','Little'].forEach((f,i)=>{const e=k<.99?.10*sin(t*2.1+i*1.3):0;by[s+f+'Proximal'].quaternion.setFromEuler(E.set(0,g*sp*(i-1.5)*-.12,(k<.99?-.25+1.3*k+e:1.05)*g));by[s+f+'Intermediate'].quaternion.setFromAxisAngle(V(0,0,1),(k<.99?.55+.6*k+e*.6:1.42)*g);by[s+f+'Distal'].quaternion.setFromAxisAngle(V(0,0,1),(k<.99?.40+.4*k:.95)*g)})},
  bend(n,x,y,z){by[n].quaternion.multiply(eul(x,y,z))},
  /* list: [clip, place, weight, loops]. hunt: spear upright, free claw reaches out. two: both hands on the shaft. thrust: along the arm. hang: how much the legs hang */
  pose(list,dt,o){t+=dt;acc.fill(0);hip.set(0,0,0);for(const[n,u,w,l]of list)if(w>.001)add(n,u,w,l??1);MV.bones.forEach((n,i)=>{const b=by[n];if(b)b.quaternion.set(acc[i*4],acc[i*4+1],acc[i*4+2],acc[i*4+3]).normalize()});by.hips.position.set(hp0.x+hip.x,hp0.y+hip.y*(1-.6*(o.hang??1)),hp0.z+hip.z);
   const br=sin(t*1.25),hu=o.hunt??0,sc=o.scream??0,H=o.hang??1;
   by.hips.quaternion.slerp(Q(),.75*hu);for(const n of['spine','chest','upperChest'])by[n].quaternion.slerp(Q(),.75*hu);
   this.bend('spine',.10*hu-.10*sc,0,.02*sin(t*.7)*hu);this.bend('chest',.10*hu-.14*sc,.05*sin(t*.5)*hu,0);this.bend('upperChest',.13*hu-.018*br-.20*sc,0,0);this.bend('neck',.20*hu-.15*sc,0,0);
   for(const s of['left','right']){const g=s==='left'?1:-1,U=by[s+'UpperLeg'].quaternion,L=by[s+'LowerLeg'].quaternion,Fo=by[s+'Foot'].quaternion;U.slerp(eul(-.16+(g>0?.24:0)+.05*sin(t*1.1+g),0,g*.035),H);L.slerp(eul(.42+(g>0?.18:0)+.06*sin(t*1.1+g+.8),0,0),H);Fo.slerp(eul(.75,0,0),H);if(!hu)by[s+'UpperArm'].quaternion.premultiply(eul(0,0,g*(o.wide??.06)))}
   /* the head watches you; now and then it jerks as if something pulled it */
   if((twT-=dt)<0){twT=.09+(Math.random()<.35?2.2+Math.random()*3:.05);const on=Math.random()<.5;twA=on?(Math.random()-.5)*.55:0;twB=on?(Math.random()-.5)*.7:0}tw+=(twB-tw)*(1-exp(-dt*26));this.twx=(this.twx??0)+(twA-(this.twx??0))*(1-exp(-dt*26));o.fix?.(this);root.updateMatrixWorld(true);
   const rq=root.getWorldQuaternion(Q()),iv=rq.clone().invert();
   if(this.look){const h=by.head.getWorldPosition(V()),d=root.worldToLocal(this.look.clone()).sub(root.worldToLocal(h));const ya=max(-1.05,min(1.05,Math.atan2(d.x,d.z))),pi=max(-.6,min(.6,-Math.atan2(d.y,Math.hypot(d.x,d.z)))),k=o.watch??1;const want=rq.clone().multiply(eul(pi*.8-.12*sc,ya,0).clone()).multiply(eul(this.twx*.5+.04*sc*sin(t*47),this.twx*.3,tw*.6+.10+.05*sin(t*41)*sc).clone()),cur_=wq('head',Q());cur_.slerp(want,k);setW('head',cur_);by.head.updateMatrixWorld(true)}
   by.jaw.quaternion.copy(eul(.10+.05*sin(t*1.7)+.55*sc+.05*sc*sin(t*38),0,0));
   const W2=o.two??0,TH=o.thrust??0;
   if(hu>.001){const z=V(-.16,.97,.20).normalize(),x=V(-.30,0,-.95).addScaledVector(z,-V(-.30,0,-.95).dot(z)).normalize(),y=V().crossVectors(z,x),hq=rq.clone().multiply(Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z)));reach('right',root.localToWorld(V(-.50,1.20+.012*br,.26)),V(-.75,-.35,-.6).applyQuaternion(rq),hq,hu)}
   const cl=o.reach??0;if(hu>.001||cl>.001){const R=max(hu,cl),T=V(.40,1.09+.02*sin(t*.9),.30).lerp(V(.16,1.56+.03*sin(t*9),.60),cl),x=V(.10,-.45,.9).lerp(V(-.05,.05,1),cl).normalize(),y=V(.45,.85,.2).addScaledVector(x,-V(.45,.85,.2).dot(x)).normalize(),z=V().crossVectors(x,y),hq=rq.clone().multiply(Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z)));reach('left',root.localToWorld(T),V(.8,-.55,-.4).applyQuaternion(rq),hq,R)}
   root.updateMatrixWorld(true);
   const gr=root.worldToLocal(gw('rightHand',PALM.r,V())),gl=root.worldToLocal(gw('leftHand',PALM.l,V())),hr=iv.clone().multiply(wq('rightHand',Q())),dir=V(0,0,1).applyQuaternion(hr),up=V(0,1,0);
   if(W2>0){const e=gl.clone().sub(gr);if(e.length()>.04){e.normalize();dir.lerp(e,W2).normalize()}}if(TH>0)dir.lerp(V(.03,.02,1),TH).normalize();
   const qs=Q().setFromUnitVectors(up,dir);if(hu>.5)qs.multiply(Q().setFromAxisAngle(up,.55));spear.quaternion.copy(qs);spear.position.copy(gr).addScaledVector(dir,o.slide??0);
   this.claw('right',1);this.claw('left',o.lf??.2,1-(o.lf??.2));
   for(const s of['left','right']){const a=by[s+'Shoulder'].quaternion.clone().multiply(by[s+'UpperArm'].quaternion);by[s+'Paul'].quaternion.identity().slerp(a,.40);const l=by[s+'UpperLeg'].quaternion,f=2*Math.atan2(l.x,l.w),zz=2*Math.atan2(l.z,l.w);by[s+'Tas'].quaternion.copy(eul(min(.06,f*.85),0,zz*.5));by[s+'TasB'].quaternion.copy(eul(max(-.02,f*.6),0,zz*.25))}
   const s=this.sway;by.cape1.quaternion.copy(eul(.02+s.z*.35,0,s.x*.3));by.cape2.quaternion.copy(eul(s.z*.5+.03*sin(t*1.0),0,s.x*.4));by.cape3.quaternion.copy(eul(s.z*.5+.05*sin(t*1.0-.7),0,s.x*.4));by.cape4.quaternion.copy(eul(s.z*.5+.06*sin(t*1.0-1.4),0,s.x*.4));
   for(let i=1;i<5;i++)setW('ch'+i,rq.clone().multiply(eul(.05*sin(t*1.7-i*.6)+s.z*.22*i,0,.06*sin(t*1.35-i*.5)+s.x*.22*i).clone())),by['ch'+i].updateMatrixWorld(true);
   root.updateMatrixWorld(true)}};
 return G}
