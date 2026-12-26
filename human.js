import * as T from './three.module.min.js';
const BASE=new URL('./human/',import.meta.url);
let meta,buf,tex={},ready;
export const load=()=>ready||(ready=(async()=>{const L=new T.TextureLoader(),t=(n,c)=>L.loadAsync(new URL(n,BASE).href).then(x=>{if(c)x.colorSpace=T.SRGBColorSpace;x.flipY=false;x.anisotropy=4;tex[n.split('.')[0]]=x});
 [meta,buf]=await Promise.all([fetch(new URL('human.json',BASE)).then(r=>r.json()),fetch(new URL('human.bin',BASE)).then(r=>r.arrayBuffer()),t('skin.jpg',1),t('shirt.jpg',1),t('shirtn.jpg'),t('teeth.jpg',1),t('eye.webp',1)])})());
const F=(o,n)=>new Float32Array(buf,o,n),S=(o,n)=>new Int16Array(buf,o,n),U=(o,n)=>new Uint16Array(buf,o,n);
/* Build one mesh for a person: base shape plus identity, smooth normals across texture seams. */
function shape(name,who){const m=meta.meshes[name],P=F(...m.P).slice(),[s,r]=m.who[who],d=S(...r);for(let i=0;i<P.length;i++)P[i]+=d[i]*s;
 const I=U(...m.I),W=U(...m.W),n=new Float32Array(P.length),A=new Float32Array(P.length);
 for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const q of[I[i],I[i+1],I[i+2]]){const w=W[q]*3;A[w]+=x;A[w+1]+=y;A[w+2]+=z}}
 for(let i=0;i<W.length;i++){const w=W[i]*3,l=Math.hypot(A[w],A[w+1],A[w+2])||1;n[i*3]=A[w]/l;n[i*3+1]=A[w+1]/l;n[i*3+2]=A[w+2]/l}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',new T.BufferAttribute(F(...m.UV),2));g.setIndex(new T.BufferAttribute(I,1));
 const names=Object.keys(m.T);g.morphTargetsRelative=true;if(names.length)g.morphAttributes.position=names.map(k=>{const[s,r]=m.T[k],d=S(...r),f=new Float32Array(d.length);for(let i=0;i<f.length;i++)f[i]=d[i]*s;return new T.BufferAttribute(f,3)});g.userData.names=names;g.setAttribute('rest',new T.BufferAttribute(F(...m.P),3));return g}

/* ---------- where things are on the face, in the neutral pose (metres) ---------- */
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
function scalp(x,y,z){const ax=Math.abs(x);
 const front=z>.06?sm(-.004,.004,y-(1.724-Math.pow(ax/.075,3)*.026-(ax<.02?.003*(1-ax/.02):0))):0;
 const side=z<=.095&&z>.055?sm(-.004,.004,Math.min(y-1.668,(.066+(y-1.668)*.62)-z+.016)):0;
 const burn=z>.052&&z<.078&&ax>.055?sm(1.634,1.642,y)*sm(.052,.058,z)*(1-sm(.07,.076,z)):0;
 const over=z<=.06?sm(-.003,.004,y-(z>.012?1.673:1.673-(.012-z)*2.6)):0;
 const nape=z<.012?sm(1.566,1.578,y):0;return Math.max(front,side,burn,over,nape)}
function beardMask(x,y,z){const ax=Math.abs(x),lip=Math.pow(ax/.027,2)+Math.pow((y-1.579)/.0125,2);if(z<.02||lip<1||y<1.522)return 0;const top=ax<.03?1.566+(ax/.03)*.02:1.586+(ax-.03)*1.15;return sm(0,.007,top-y)*sm(1.522,1.532,y)*sm(1,1.35,lip)}
const stacheMask=(x,y,z)=>{const ax=Math.abs(x),top=1.6015-ax*.32,bot=1.5905-ax*.22;return z>.13&&ax<.031&&y<top&&y>bot?1:0};
const HEAD=[0,1.665,.045];

const HEADVS=`uniform mat3 uHead;const vec3 PV=vec3(0.,1.505,.03);vec3 headTurn(vec3 p){float w=smoothstep(1.43,1.545,p.y);return mix(p,PV+uHead*(p-PV),w);}`;
const lin=h=>new T.Color(h);
const SKINS=['#eec3a4','#dba582','#c08a63','#99643f','#70442b','#4a2b1c'],HAIRS=['#17100d','#3b2114','#6b3f20','#a87838','#6e2411','#8f8b86'],TOPS=['#e9a21a','#0f8f88','#55307e','#cf4a26','#2257a5','#e9e6e2'],IRIS={lucia:'#5a3418',mateo:'#432512',carmen:'#5d7a4e',diego:'#5583a3',rosa:'#4b2c17',ines:'#38200f',javi:'#6b4520',manuel:'#6f8da3'};
export const EYES=IRIS;
function skinMat(p,u){const m=new T.MeshPhysicalMaterial({map:tex.skin,roughness:.52,sheen:.35,sheenRoughness:.5,sheenColor:lin('#ffb090'),specularIntensity:.55});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uTone:{value:lin(SKINS[p.skin])},uHair:{value:lin(HAIRS[p.hair])},uAge:{value:p.age?1:0},uMale:{value:p.male?1:0},uBald:{value:p.style==='bald'?1:0},uGrey:{value:p.hair===5?1:0}});
 s.vertexShader='attribute vec3 rest;attribute vec3 mask;varying vec3 vR;varying vec3 vM;'+HEADVS+'\n'+s.vertexShader.replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\nvR=rest;vM=mask;transformed=headTurn(transformed);');
 s.fragmentShader='varying vec3 vR;varying vec3 vM;uniform vec3 uTone,uHair;uniform float uAge,uMale,uBald,uGrey;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n'+
 `float wr(vec3 r){float ax=abs(r.x);float f=0.;float n=ns(vec2(r.x*60.,3.))*.0032;for(int i=0;i<3;i++){float y=1.682+float(i)*.0095+n-ax*ax*1.3;f+=exp(-pow((r.y-y)/.0011,2.))*smoothstep(.052,.03,ax);}for(int i=0;i<3;i++){float k=float(i)-1.;float y=1.6535+(ax-.053)*k*.55;f+=.8*exp(-pow((r.y-y)/.0009,2.))*smoothstep(.052,.056,ax)*smoothstep(.071,.062,ax);}float nl=.0195+(1.606-r.y)*.62;f+=1.1*exp(-pow((ax-nl)/.0017,2.))*smoothstep(1.574,1.582,r.y)*smoothstep(1.608,1.6,r.y);f+=.7*exp(-pow((r.y-(1.6335-abs(ax-.034)*.12))/.0012,2.))*smoothstep(.018,.024,ax)*smoothstep(.05,.044,ax);return f*step(.05,r.z);}\n`+
 s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 {vec3 q=diffuseColor.rgb/vec3(.62,.345,.225);float L=dot(uTone,vec3(.3,.6,.1));float lum=dot(q,vec3(.3,.5,.2));q=mix(vec3(lum),q,.62);q=pow(max(q,vec3(.02)),vec3(mix(1.25,.95,smoothstep(.02,.35,L))));q=mix(q,vec3(1.),vM.x);vec3 c=uTone*q;
 float lip=1.-smoothstep(.75,1.12,length(vec2(vR.x/.0265,(vR.y-1.5785)/.0115)));lip*=step(.13,vR.z);c=mix(c,c*mix(vec3(.98,.56,.62),vec3(1.0,.84,.82),uMale),lip*.75);
 float ck=exp(-pow(length(vec2((abs(vR.x)-.045)/.017,(vR.y-1.611)/.014)),2.))*step(.08,vR.z);c=mix(c,c*vec3(1.1,.78,.75),ck*(uMale>.5?.28:.5));
 float bx=(abs(vR.x)-.0125)/.045;float by=1.6655+.0055*sin(clamp(bx,0.,1.)*2.5)-.0035*bx;float bw=mix(.0042,.0016,clamp(bx,0.,1.));float bm=exp(-pow((vR.y-by)/bw,2.))*smoothstep(-.06,.1,bx)*smoothstep(1.02,.8,bx)*step(.09,vR.z);c=mix(c,mix(uHair,c*.3,.45),bm*(uGrey>.5?.45:.72)*(.7+.5*ns(vR.xy*vec2(2600.,900.))));
 float mot=ns(vR.xy*420.+vR.z*200.)*.5+ns(vR.xy*1300.)*.5;c*=.95+.1*mot;
 c=mix(c,mix(c*.35,uHair*1.2,.6)*(.75+.5*ns(vR.xz*2600.)),vM.x*(uBald>.5?.42:.88));
 float st=vM.y*uMale*(1.-vM.x);c=mix(c,c*mix(vec3(.62,.66,.7),vec3(.9),uGrey),st*(.32+.35*step(.62,ns(vR.xy*2300.+vR.z*900.))));
 c*=1.-.42*vM.z;c*=1.-uAge*.17*clamp(wr(vR),0.,1.2);if(uAge>.5)c=mix(c,c*vec3(.93,.86,.82),smoothstep(.62,.85,ns(vR.xy*130.+4.))*.4);
 diffuseColor.rgb=c;}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float e=.35;float hh=ns(vR.xy*900.+vR.z*500.)*.00005+uAge*-wr(vR)*.0007;vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float hx=dFdx(hh),hy=dFdy(hh);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);normal=normalize(abs(det)*normal-e*2.2*sign(det)*(hx*r1+hy*r2));}`).replace('#include <opaque_fragment>',`{float w=dot(normal,normalize(vec3(-.45,.6,.75)));float tr=smoothstep(-.35,.12,w)*(1.-smoothstep(.12,.6,w));outgoingLight+=diffuseColor.rgb*vec3(.55,.12,.05)*tr*.34;}
 #include <opaque_fragment>`)};m.customProgramCacheKey=()=>'skin';return m}
function plain(o,u,extra){const m=new T.MeshStandardMaterial(o);m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=HEADVS+'\n'+s.vertexShader.replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\ntransformed=headTurn(transformed);');extra?.(s)};m.customProgramCacheKey=()=>'p'+(extra?extra.name:'');return m}
function eyeMat(c,u){const m=new T.MeshPhysicalMaterial({map:tex.eye,alphaTest:.5,roughness:.35,clearcoat:1,clearcoatRoughness:.04});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uIris:{value:lin(c)}});s.vertexShader='varying vec3 vP;'+HEADVS+'\n'+s.vertexShader.replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\nvP=position;transformed=headTurn(transformed);');
 s.fragmentShader='uniform vec3 uIris;varying vec3 vP;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 {float d=min(length(vMapUv-vec2(.7070,.2970)),length(vMapUv-vec2(.2930,.7090)));float k=1.-smoothstep(.108,.116,d);float l=dot(diffuseColor.rgb,vec3(.6,.3,.1));float ring=smoothstep(.07,.112,d);vec3 ir=uIris*(.35+l*9.)*(1.-.72*ring)*smoothstep(.034,.042,d);diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.98,.95,.93)*.9,ir,k);}`)};m.customProgramCacheKey=()=>'eye';return m}

/* ---------- hair: every strand is grown from the scalp ---------- */
function rand(s){return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646}}
function radii(body){const N=48,M=32,R=new Float32Array(N*M),p=body.attributes.position.array,r0=body.attributes.rest.array;for(let i=0;i<p.length;i+=3){if(r0[i+1]<1.52)continue;const ear=Math.abs(r0[i])>.073&&r0[i+1]<1.69&&r0[i+2]>.0&&r0[i+2]<.075;if(ear)continue;const x=p[i]-HEAD[0],y=p[i+1]-HEAD[1],z=p[i+2]-HEAD[2],r=Math.hypot(x,y,z),a=Math.floor((Math.atan2(x,z)/6.2832+.5)*N)%N,b=Math.min(M-1,Math.floor(Math.acos(y/r)/3.1416*M));R[b*N+a]=Math.max(R[b*N+a],r)}
 for(let q=0;q<6;q++)for(let b=0;b<M;b++)for(let a=0;a<N;a++)if(!R[b*N+a]){let s=0,c=0;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const bb=b+v;if(bb<0||bb>=M)continue;const t=R[bb*N+(a+u+N)%N];if(t){s+=t;c++}}if(c)R[b*N+a]=s/c}
 return(x,y,z,r)=>{const fa=(Math.atan2(x,z)/6.2832+.5)*N-.5,fb=Math.acos(Math.max(-1,Math.min(1,y/r)))/3.1416*M-.5,a=Math.floor(fa),b=Math.max(0,Math.min(M-2,Math.floor(fb))),u=fa-a,v=Math.max(0,Math.min(1,fb-b)),g=(i,j)=>R[j*N+((i%N)+N)%N];return(g(a,b)*(1-u)+g(a+1,b)*u)*(1-v)+(g(a,b+1)*(1-u)+g(a+1,b+1)*u)*v}}
function roots(body,mask,n,rnd){const p=body.attributes.position.array,r=body.attributes.rest.array,I=body.index.array,nn=body.attributes.normal.array,T_=[];let A=0;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,mx=(r[a]+r[b]+r[c])/3,my=(r[a+1]+r[b+1]+r[c+1])/3,mz=(r[a+2]+r[b+2]+r[c+2])/3;if(my<1.5)continue;if(Math.max(mask(mx,my,mz),mask(r[a],r[a+1],r[a+2]),mask(r[b],r[b+1],r[b+2]),mask(r[c],r[c+1],r[c+2]))<=0)continue;const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];A+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);T_.push([a,b,c,A])}
 const out=[];let g=0;while(out.length<n&&g++<n*8){const k=rnd()*A;let lo=0,hi=T_.length-1;while(lo<hi){const m=(lo+hi)>>1;if(T_[m][3]<k)lo=m+1;else hi=m}const[a,b,c]=T_[lo];let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v}const w=1-u-v,L=(q,o)=>q[a+o]*w+q[b+o]*u+q[c+o]*v,R=[L(r,0),L(r,1),L(r,2)];if(mask(...R)<rnd())continue;out.push({p:[L(p,0),L(p,1),L(p,2)],n:[L(nn,0),L(nn,1),L(nn,2)],r:R})}return out}
const nrm=v=>{const l=Math.hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]};
function strandMesh(list,seg,width,col,u,opt={}){const n=list.length,V=n*(seg+1)*2,P=new Float32Array(V*3),D=new Float32Array(V*3),N=new Float32Array(V*3),X=new Float32Array(V*4),I=new Uint32Array(n*seg*6);let v=0,k=0;
 for(const s of list){const q=s.pts;for(let i=0;i<=seg;i++){const a=q[Math.max(0,i-1)],b=q[Math.min(seg,i+1)],d=nrm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),c=q[i],o=nrm([c[0]-HEAD[0],(c[1]-HEAD[1])*.6,c[2]-HEAD[2]]);for(const e of[-1,1]){P.set(c,v*3);D.set(d,v*3);N.set(s.n?nrm([s.n[0]*.6+o[0]*.4,s.n[1]*.6+o[1]*.4,s.n[2]*.6+o[2]*.4]):o,v*3);X.set([e,i/seg,s.v,s.depth??1],v*4);v++}if(i<seg){const w=v-2;I.set([w,w+1,w+2,w+1,w+3,w+2],k);k+=6}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('dir',new T.BufferAttribute(D,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('inf',new T.BufferAttribute(X,4));g.setIndex(new T.BufferAttribute(I,1));
 const base=lin(col),grey=opt.grey?1:0;const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...u,uC:{value:base},uW:{value:width},uGrey:{value:grey},uTal:u.uTal||{value:0}},vertexShader:HEADVS+`attribute vec3 dir;attribute vec4 inf;uniform float uW;varying vec3 vT,vN,vV;varying vec4 vI;void main(){vec3 p=headTurn(position);vec3 vd=normalize(cameraPosition-p);vec3 sd=normalize(cross(dir,vd));p+=sd*inf.x*uW*(1.-.75*pow(inf.y,3.));vT=dir;vN=normalize(normal+sd*inf.x*.35);vV=vd;vI=inf;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`precision highp float;uniform vec3 uC;uniform float uGrey;varying vec3 vT,vN,vV;varying vec4 vI;
 float sp(vec3 t,vec3 h,float e){float d=dot(t,h);return pow(max(0.,sqrt(1.-d*d)),e)*smoothstep(-1.,0.,d);}
 void main(){vec3 T_=normalize(vT+vN*(vI.z-.5)*.12),N=normalize(vN),V=normalize(vV);vec3 K=normalize(vec3(-.5,.85,.62)),R=normalize(vec3(.65,.55,-.55)),F=normalize(vec3(.6,.1,.8));
 vec3 c=uC*mix(.55,1.5,vI.z*vI.z)*mix(.45,1.08,smoothstep(0.,.35,vI.y))*mix(.42,1.,vI.w);c=mix(c,c*vec3(1.25,1.08,.9),vI.y*.5*(1.-uGrey));
 float wk=max(0.,(dot(N,K)+.45)/1.45),wf=max(0.,(dot(N,F)+.5)/1.5),wr=max(0.,dot(N,R));
 vec3 o=c*(wk*2.1*vec3(1.,.93,.84)+wf*.55*vec3(.85,.9,1.)+vec3(.24,.23,.25));
 float s1=sp(T_,normalize(K+V),90.),s2=sp(normalize(T_+N*.12),normalize(K+V),22.);o+=(vec3(.34,.3,.27)*s1*mix(.55,.22,uGrey)+c*1.6*s2*mix(.7,.35,uGrey))*smoothstep(-.1,.5,dot(N,K))*vI.w;
 o+=(c*1.4+.05)*wr*sp(T_,normalize(R+V),14.)*1.5;
 o=(o*(2.51*o+.03))/(o*(2.43*o+.59)+.14);gl_FragColor=vec4(pow(clamp(o,0.,1.),vec3(1./2.2)),1.);}`});const M=new T.Mesh(g,m);M.frustumCulled=false;return M}
function grow(style,body,rnd,q){const R=radii(body),out=[],long=style==='long',bob=style==='bob',bun=style==='bun',curly=style==='curly',afro=style==='afro',quiff=style==='quiff',short=style==='short';
 const n=Math.round(q*(afro?10000:curly?6500:short||quiff?11000:bun?9000:9500)),seg=long?16:bob?13:bun?10:curly?20:afro?14:7;const bd=nrm([0,1,-.42]),br=R(...bd,1)+.004,B=[0,HEAD[1]+bd[1]*br,HEAD[2]+bd[2]*br];
 const part=.016;const rs=roots(body,(x,y,z)=>scalp(x,y,z),n,rnd);
 for(const r of rs){const v=rnd(),lay=rnd(),[x,y,z]=r.r,top=sm(1.70,1.755,y),front=sm(.07,.13,z);let p=[...r.p],d,len,off,pts=[[...p]];const side=x>part?1:-1;const phase=rnd()*6.28,wob=rnd()-.5;let e1,e2;
  if(long||bob){len=long?(.19+.13*rnd()*rnd()+.05*rnd())+(top*.1):9;off=.002+lay*(bob?.011:.008)+top*.002;d=nrm([side*.75,.12+.2*top,-.3*front+.03])}
  else if(bun){off=.0015+lay*.005;d=nrm([r.n[0]*.3,r.n[1]*.3+.3,r.n[2]*.3-.4])}
  else if(curly){len=(.036+.03*rnd())*(.5+.6*top);off=.002+lay*.015*(.35+.65*top);d=nrm([r.n[0]+wob*.4,r.n[1]+.2,r.n[2]])}
  else if(afro){len=.036+.02*rnd();off=0;d=nrm([r.n[0]+wob*.35,r.n[1]+.12,r.n[2]+(rnd()-.5)*.35])}
  else if(quiff){len=.009+.058*sm(1.703,1.742,y)*(.6+.55*front)*(0.8+.3*rnd());off=.0015+lay*(.003+.013*sm(1.70,1.745,y)*(.35+front));d=nrm([r.n[0]*.5+.12,r.n[1]*.5+.9*top,r.n[2]*.5+(top*.35-.2)])}
  else{len=.008+.03*sm(1.695,1.74,y)*(.7+.5*rnd());off=.0012+lay*(.002+.010*top);d=nrm([r.n[0]*.5+.35*top,r.n[1]*.5+.75*top*front+.1*top-.25*(1-top),r.n[2]*.5-.15*top-.25*(1-top)])}
  const st=(long?len:bob?.21+.02*rnd():bun?0:len)/seg;
  if(bun){const a=nrm([p[0]-HEAD[0],p[1]-HEAD[1],p[2]-HEAD[2]]),b=nrm([B[0]-HEAD[0]+wob*.02,B[1]-HEAD[1],B[2]-HEAD[2]+(rnd()-.5)*.02]),w=Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])))||.01;for(let i=1;i<=seg;i++){const t=i/seg,s0=Math.sin((1-t)*w)/Math.sin(w),s1=Math.sin(t*w)/Math.sin(w),m=[a[0]*s0+b[0]*s1,a[1]*s0+b[1]*s1,a[2]*s0+b[2]*s1],rr=R(m[0],m[1],m[2],1)+off+.004*Math.sin(t*3.14);pts.push([HEAD[0]+m[0]*rr,HEAD[1]+m[1]*rr,HEAD[2]+m[2]*rr])}}
  else{const cr=curly?.0052+.003*rnd():.0024+.0012*rnd(),cf=curly?(150+60*rnd()):(330+120*rnd());let c=[...p],l=0;
  for(let i=1;i<=seg;i++){const t=i/seg;let g;
   if(long||bob){const low=sm(1.72,1.62,c[1]);g=[side*(.5-.5*low),-.75-1.2*sm(.05,.35,t)-low,(-.75*sm(.085,.13,c[2])*(1-low*.6))+(low*.06)];if(bob&&c[1]<1.59)g[0]-=side*.55;d=nrm([d[0]*.9+g[0]*.75,d[1]*.9+g[1]*.75,d[2]*.9+g[2]*.75])}
   else if(curly)d=nrm([d[0]+wob*.1,d[1]-.10-.12*t,d[2]+.05*front]);
   else if(quiff)d=nrm([d[0]+.10,d[1]-.10*t*2,d[2]-.42*top]);
   else if(short)d=nrm([d[0]+.16*top,d[1]-.20*top-.1,d[2]-.16*top]);
   const s_=bob&&c[1]<1.549+.02*v*v?.0006:st;c=[c[0]+d[0]*s_,c[1]+d[1]*s_,c[2]+d[2]*s_];l+=s_;
   if(c[1]>1.53){let dx=c[0]-HEAD[0],dy=c[1]-HEAD[1],dz=c[2]-HEAD[2],rr=Math.hypot(dx,dy,dz),need=R(dx,dy,dz,rr)+off*Math.min(1,t*4)+.0012;if((long||bob)&&Math.abs(dx)>.05&&c[1]<1.69)need=Math.max(need,.0);if(rr<need){const k=need/rr;c=[HEAD[0]+dx*k,HEAD[1]+dy*k,HEAD[2]+dz*k]}}
   if((long||bob)&&c[1]<1.70){const ex=.0745+lay*.010+(long?-.012*sm(1.6,1.45,c[1]):.006*sm(1.62,1.57,c[1])),ez=.095,dx=c[0]/ex,dz=(c[2]-.012)/ez,rr=Math.hypot(dx,dz),w=sm(1.70,1.655,c[1]);const lim=1.16+.22*lay;if(rr>lim){const k=1-(1-lim/rr)*.45*w;c=[c[0]*k,c[1],.012+(c[2]-.012)*k]}else if(rr<1&&rr>0){const k=1+(1/rr-1)*w;c=[c[0]*k,c[1],.012+(c[2]-.012)*k]}{const m=.072+.012*lay-(long?.02*sm(1.56,1.46,c[1])*(r.r[2]<.05?0:-1):0);if(c[2]>m)c[2]-=(c[2]-m)*.5*w}}
   let o=c;if(curly||afro){const a=l*cf+phase,ax=nrm([d[1]*0-d[2]*1,0,d[0]]),ay=[d[1]*ax[2]-d[2]*ax[1],d[2]*ax[0]-d[0]*ax[2],d[0]*ax[1]-d[1]*ax[0]],k=cr*Math.min(1,t*3);o=[c[0]+(ax[0]*Math.cos(a)+ay[0]*Math.sin(a))*k,c[1]+(ax[1]*Math.cos(a)+ay[1]*Math.sin(a))*k,c[2]+(ax[2]*Math.cos(a)+ay[2]*Math.sin(a))*k]}
   else if(long||bob){const a=l*(long?30:38)+Math.floor(phase*3)*.7+v,k=(long?.0045:.003)*t*sm(1.70,1.6,c[1]);o=[c[0]+Math.sin(a)*k,c[1],c[2]+Math.cos(a)*k]}
   pts.push(o)}}
  out.push({pts,v,n:bun?null:short||quiff?r.n:null,depth:afro||curly?.35+.65*lay:.4+.6*lay})}
 if(bun)for(let i=0;i<2600*q;i++){const a=rnd()*6.28,ph=rnd()*6.28,rr=.017+.0,pts=[],r2=.0135*Math.sqrt(.55+.45*rnd());for(let k=0;k<=seg;k++){const u=a+k/seg*1.5,w=ph+k/seg*1.9,x=(rr+r2*Math.cos(w));pts.push([B[0]+Math.cos(u)*x,B[1]+.013+r2*1.0*Math.sin(w),B[2]-.006+Math.sin(u)*x])}out.push({pts,v:rnd(),n:null,depth:.6+.4*rnd()})}
 return{list:out,seg}}
function facial(body,mask,n,len,rnd,down){return roots(body,mask,n,rnd).map(r=>{const s=r.r[0]>0?1:-1,L=len*(.6+.6*rnd());let d=nrm(down?[r.n[0]*.5+s*.05+(rnd()-.5)*.3,r.n[1]*.3-.8,r.n[2]*.5]:[s*(.5+Math.abs(r.r[0])*22)+(rnd()-.5)*.25,-.75,r.n[2]*.5]),c=[...r.p],pts=[[...c]];for(let i=1;i<=3;i++){d=nrm([d[0],d[1]-.12,d[2]-.1]);c=[c[0]+d[0]*L/3+r.n[0]*.0004,c[1]+d[1]*L/3,c[2]+d[2]*L/3+r.n[2]*.0004];pts.push([...c])}return{pts,v:rnd(),n:r.n,depth:.55+.45*rnd()}})}

/* ---------- one person ---------- */
export function buildPerson(who,p,q=1){p={...p,x:p.x||[]};const has=k=>p.x.includes(k),G=new T.Group(),u={uHead:{value:new T.Matrix3()}},parts=[],rnd=rand(1234+who.length*77);
 const body=shape('body',who),r=body.attributes.rest.array,mk=new Float32Array(r.length);for(let i=0;i<r.length;i+=3){const s=scalp(r[i],r[i+1],r[i+2]);mk[i]=s;mk[i+1]=r[i+1]>1.51?Math.max(beardMask(r[i],r[i+1],r[i+2]),stacheMask(r[i],r[i+1],r[i+2])*.9):0;
  let ao=r[i+2]>.02&&r[i+1]>1.6&&p.style!=='bald'?Math.max(scalp(r[i],r[i+1]+.007,r[i+2]-.006),scalp(r[i],r[i+1]+.014,r[i+2]-.01)*.55):0;ao=Math.max(ao,sm(1.535,1.505,r[i+1])*sm(1.425,1.5,r[i+1])*.95*sm(-.02,.05,r[i+2]));mk[i+2]=ao*(1-s)}
 body.setAttribute('mask',new T.BufferAttribute(mk,3));{const P=body.attributes.position.array;for(let i=0;i<P.length;i+=3){const y=r[i+1],ax=Math.abs(r[i]),k=sm(.062,.1,ax)*sm(1.47,1.44,y)+sm(1.415,1.39,y);if(k>0){P[i+1]-=.02*Math.min(1,k);P[i+2]-=(r[i+2]-.02)*.12*Math.min(1,k)}}}
 const add=(g,m)=>{const o=new T.Mesh(g,m);o.frustumCulled=false;if(g.userData.names?.length){o.morphTargetInfluences=g.userData.names.map(()=>0);parts.push(o)}G.add(o);return o};
 add(body,skinMat(p,u));const top=lin(TOPS[p.top]);
 const shirt=new T.MeshPhysicalMaterial({color:top,normalMap:tex.shirtn,normalScale:new T.Vector2(1.1,1.1),roughness:.86,sheen:.6,sheenRoughness:.6,sheenColor:top.clone().lerp(new T.Color('#fff'),.35)});add(shape('shirt',who),shirt);
 add(shape('eyes',who),eyeMat(p.eye||IRIS[who],u));const bc=p.hair===5?'#a8a29b':['#17100d','#2c1910','#4d2f1a','#7d5a30','#6b2f18'][p.hair];
 add(shape('brows',who),plain({color:bc,roughness:.8},u));add(shape('lashes',who),plain({color:'#0d0706',roughness:.7},u));add(shape('teeth',who),plain({map:tex.teeth,roughness:.25,color:'#efe9e0'},u));add(shape('tongue',who),plain({color:'#a8484c',roughness:.4},u));
 const hc=HAIRS[p.hair],go={grey:p.hair===5};
 if(p.style!=='bald'){const h=grow(p.style,body,rnd,q);G.add(strandMesh(h.list,h.seg,({afro:.00062,curly:.00085,short:.00052,quiff:.0006}[p.style]||.00078)/Math.sqrt(q),hc,u,go))}
 if(has('beard'))G.add(strandMesh(facial(body,beardMask,5200*q,.0075,rnd,true),3,.00036/Math.sqrt(q),hc,u,go));
 if(has('beard')||has('stache'))G.add(strandMesh(facial(body,stacheMask,(has('stache')?1900:1200)*q,has('stache')?.0085:.0065,rnd,false),3,.00036/Math.sqrt(q),hc,u,go));
 /* accessories sit on this person's own face */
 const pos=body.attributes.position.array,near=(x,y,z)=>{let b=0,m=9;for(let i=0;i<r.length;i+=3){const d=(r[i]-x)**2+(r[i+1]-y)**2+(r[i+2]-z)**2;if(d<m){m=d;b=i}}return[pos[b],pos[b+1],pos[b+2]]};
 if(has('glasses')){const br=near(0,1.643,.158),el=near(.0325,1.651,.146),ear=near(.079,1.662,.055),gm=plain({color:'#17100f',roughness:.25,metalness:.1},u),lens=new T.MeshPhysicalMaterial({color:'#fff',transparent:true,opacity:.09,roughness:.02,clearcoat:1,depthWrite:false});lens.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=HEADVS+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=headTurn(transformed);')};lens.customProgramCacheKey=()=>'lens';
  const cx=Math.abs(el[0])+.001,cy=el[1]-.003,cz=br[2]+.0075,W=.0245,H=.0185,rim=s=>{const a=[];for(let i=0;i<48;i++){const t=i/48*6.2832,c=Math.cos(t),n=Math.sin(t),e=.62;const X=Math.sign(c)*Math.pow(Math.abs(c),e)*W,Y=Math.sign(n)*Math.pow(Math.abs(n),e)*H;a.push(new T.Vector3(s*cx+X,cy+Y,cz-Math.abs(s*cx+X)*Math.abs(s*cx+X)*3.4))}return a};
  for(const s of[-1,1]){const a=rim(s),c=new T.CatmullRomCurve3(a,true);add(new T.TubeGeometry(c,72,.0012,8,true),gm);const sh=[];for(const v of a)sh.push(v);const lg=new T.BufferGeometry(),ce=new T.Vector3(s*cx,cy,cz-cx*cx*3.4),arr=[];for(let i=0;i<48;i++){const v=a[i],w=a[(i+1)%48];arr.push(ce.x,ce.y,ce.z,v.x,v.y,v.z,w.x,w.y,w.z)}lg.setAttribute('position',new T.Float32BufferAttribute(arr,3));lg.computeVertexNormals();add(lg,lens);
   const ox=s*(cx+W);add(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(ox,cy+.006,cz-ox*ox*3.4),new T.Vector3(s*(Math.abs(ear[0])+.003),cy+.008,cz-.045),new T.Vector3(s*(Math.abs(ear[0])+.002),ear[1]+.008,ear[2])]),20,.0012,6),gm)}
  add(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-cx+W,cy+.004,cz-.0005),new T.Vector3(0,cy+.0075,cz+.001),new T.Vector3(cx-W,cy+.004,cz-.0005)]),14,.0013,8),gm)}
 if(has('hoops')){const m=plain({color:'#e2ab3a',metalness:1,roughness:.2},u);let L=null,Rr=null;for(let i=0;i<r.length;i+=3){if(r[i+1]>1.596&&r[i+1]<1.615&&r[i+2]>.02&&r[i+2]<.075&&Math.abs(r[i])>.066){if(r[i]>0){if(!L||pos[i+1]<L[1])L=[pos[i],pos[i+1],pos[i+2]]}else if(!Rr||pos[i+1]<Rr[1])Rr=[pos[i],pos[i+1],pos[i+2]]}}for(const e of[L,Rr])if(e){const t=new T.TorusGeometry(.0125,.0010,10,48);t.rotateY(.45*Math.sign(e[0]));t.translate(e[0]*1.02,e[1]-.0095,e[2]+.002);add(t,m)}}
 if(has('flower')){const c=near(.078,1.70,.06),m=plain({color:'#d9327a',roughness:.6,side:T.DoubleSide},u),ce=new T.Vector3(c[0]+.022,c[1]+.004,c[2]+.034);for(let i=0;i<6;i++){const g=new T.SphereGeometry(.0105,14,10);g.scale(.8,1.2,.3);g.translate(0,.0115,0);g.rotateX(-.2);g.rotateZ(i/6*6.283);g.rotateY(.45);g.translate(ce.x,ce.y,ce.z);add(g,m)}const g=new T.SphereGeometry(.0048,14,10);g.translate(ce.x+.0025,ce.y,ce.z+.005);add(g,plain({color:'#f0b429',roughness:.7},u))}
 const names=[...new Set(parts.flatMap(o=>o.geometry.userData.names))],cur={};
 return{group:G,u,set(n,v){if(cur[n]===v)return;cur[n]=v;for(const o of parts){const i=o.geometry.userData.names.indexOf(n);if(i>=0)o.morphTargetInfluences[i]=v}},turn(y,x,z){u.uHead.value.setFromMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(x,y,z,'YXZ')))},dispose(){G.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}}}

/* ---------- lights and camera ---------- */
const envs=new WeakMap();
export function studio(r){const s=new T.Scene();let env=envs.get(r);if(!env){const e=new T.Scene(),b=(c,i,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);e.add(m)};e.background=new T.Color('#2a2426');b('#fff0dc',9,-3,3.2,3,2.2,2.2,.1);b('#cfdcff',4,4,1,2,.1,3,3);b('#ffd9e6',5,2,2.5,-4,3,2,.1);b('#ffffff',2,0,5,0,4,.1,4);b('#6b4a40',1,0,-4,0,8,.1,8);const pm=new T.PMREMGenerator(r);env={t:pm.fromScene(e,.03).texture};envs.set(r,env)}s.environment=env.t;s.environmentIntensity=.62;
 const k=new T.DirectionalLight('#ffe3c6',2.7);k.position.set(-1.1,2.7,1.9);const f=new T.DirectionalLight('#d8e4ff',.55);f.position.set(1.6,1.7,1.7);const h=new T.DirectionalLight('#ffd6e4',2.2);h.position.set(1.3,2.3,-1.5);for(const l of[k,f,h]){l.target.position.set(0,1.62,.05);s.add(l,l.target)}return s}
export function camera(a=1){const c=new T.PerspectiveCamera(17.5,a,.05,20);c.position.set(.03,1.655,1.42);c.lookAt(0,1.625,.05);return c}
export function renderer(canvas,px){const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:!px,powerPreference:'low-power'});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.02;return r}

/* ---------- live instructor: blinking, glances, small head movements and lip-sync ---------- */
const VIS={a:['aa',.95],e:['E',.8],i:['I',.8],o:['O',.95],u:['U',.9],m:['PP',1],b:['PP',.9],p:['PP',1],v:['PP',.75],f:['FF',.9],s:['SS',.7],z:['SS',.7],c:['SS',.55],x:['SS',.6],l:['nn',.6],n:['nn',.55],d:['nn',.55],t:['nn',.6],r:['nn',.6],y:['I',.55],j:['E',.35],g:['E',.35],q:['E',.3],k:['E',.3]};
export function speechTrack(text,rate){const t=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/qu(?=[ei])/g,'k').replace(/gu(?=[ei])/g,'g').replace(/h/g,'').replace(/ll/g,'y').replace(/rr/g,'r'),out=[];let at=.05;for(const c of t){if(/[.,;:!?¡¿…]/.test(c)){at+=/[¡¿]/.test(c)?0:.16/rate;continue}if(c===' '){at+=.022/rate;continue}const v=VIS[c];if(!v)continue;const d=(/[aeiou]/.test(c)?.092:.058)/rate;out.push([at,d,v[0],v[1]]);at+=d}return out}
export class Live{
 constructor(){this.cv=document.createElement('canvas');this.cv.className='h3d';this.r=renderer(this.cv,1);this.s=studio(this.r);this.c=camera(300/330);this.key='';this.track=null;this.sm={};this.blink=2;this.gz=[0,0,0,0];this.gt=1;this.raf=0;this.last=0;this.w=0}
 show(who,p){const k=who+JSON.stringify(p);if(k===this.key)return;this.key=k;if(this.p){this.s.remove(this.p.group);this.p.dispose()}this.p=buildPerson(who,p,.85);this.s.add(this.p.group);this.age=p.age}
 size(w){if(w===this.w)return;this.w=w;this.r.setPixelRatio(Math.min(2.2,devicePixelRatio||1));this.r.setSize(w,Math.round(w*1.1),false)}
 talk(text,rate){this.track=text?{v:speechTrack(text,rate),t0:performance.now()/1000}:null}
 frame(now){const t=now/1000,dt=Math.min(.1,t-this.last);this.last=t;const P=this.p,g={smile:.36,squint:.14,brow:0,jaw:0,aa:0,E:0,I:0,O:0,U:0,PP:0,FF:0,SS:0,nn:0};
  if(this.track){const e=t-this.track.t0;let on=false;for(const[a,d,v,k]of this.track.v){if(a>e+.12)break;const m=(e+.035-(a+d/2))/(d*.95+.03);const w=Math.exp(-m*m*2.2)*k;if(w>.02){g[v]=Math.max(g[v],w);on=true}}if(on){g.smile=.2;g.jaw=.05+.16*Math.max(g.aa,g.O*.6);g.brow=.12+.16*Math.sin(t*1.9)}}
  this.blink-=dt;let b=0;if(this.blink<.16)b=Math.sin(Math.max(0,Math.min(1,(.16-this.blink)/.16))*3.14);if(this.blink<=0)this.blink=1.8+Math.random()*3.6;
  this.gt-=dt;if(this.gt<=0){this.gt=.8+Math.random()*2.4;this.gz[2]=(Math.random()-.5)*(Math.random()<.7?.12:.4);this.gz[3]=(Math.random()-.4)*.16}this.gz[0]+=(this.gz[2]-this.gz[0])*Math.min(1,dt*18);this.gz[1]+=(this.gz[3]-this.gz[1])*Math.min(1,dt*18);
  for(const k in g){this.sm[k]=(this.sm[k]||0)+(g[k]-(this.sm[k]||0))*Math.min(1,dt*(k==='smile'||k==='brow'?5:24));P.set(k,+this.sm[k].toFixed(3))}
  P.set('blink',b);P.set('look',this.gz[0]);P.set('lookU',this.gz[1]);const T_=this.track?1:.45;P.turn(-.03+.05*Math.sin(t*.53)+.035*T_*Math.sin(t*1.31),.015+.02*Math.sin(t*.71)+.03*T_*Math.sin(t*2.1)*(this.track?1:.2),.018*Math.sin(t*.43)+.02*T_*Math.sin(t*.97));this.r.render(this.s,this.c)}
 run(){cancelAnimationFrame(this.raf);const f=n=>{this.raf=requestAnimationFrame(f);if(document.hidden||!this.cv.isConnected||n/1000-this.last<.028)return;this.frame(n)};this.raf=requestAnimationFrame(f)}}
let shot=null;export function still(who,p){if(!shot){const cv=document.createElement('canvas'),r=renderer(cv);r.setSize(330,363,false);shot={cv,r,s:studio(r),c:camera(300/330)}}const P=buildPerson(who,p,.8);P.set('smile',.36);P.set('squint',.14);P.turn(-.04,.02,.015);shot.s.add(P.group);shot.r.render(shot.s,shot.c);const u=shot.cv.toDataURL('image/webp',.9);shot.s.remove(P.group);P.dispose();return u}
export function endStills(){if(shot){shot.r.dispose();shot.r.forceContextLoss();shot=null}}
