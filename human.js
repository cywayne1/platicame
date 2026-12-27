import * as T from './three.module.min.js';
const BASE=new URL('./cast/',import.meta.url);
let meta,buf,tex={},ready;
export const load=()=>ready||(ready=(async()=>{const L=new T.TextureLoader(),t=(n,c)=>L.loadAsync(new URL(n,BASE).href).then(x=>{if(c)x.colorSpace=T.SRGBColorSpace;x.flipY=false;x.anisotropy=4;tex[n.split('.')[0]]=x});
 [meta,buf]=await Promise.all([fetch(new URL('human.json',BASE)).then(r=>r.json()),fetch(new URL('human.bin',BASE)).then(r=>r.arrayBuffer()),t('skin.jpg',1),t('cloth.jpg'),t('shirtn.jpg'),t('teeth.jpg',1),t('eye.webp',1)])})());
const F=(o,n)=>new Float32Array(buf,o,n),S=(o,n)=>new Int16Array(buf,o,n),U=(o,n)=>new Uint16Array(buf,o,n);
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/* Animated-film proportions: larger eyes, softer nose and jaw, fuller cheeks, bigger head on a slimmer neck. */
function warp(p,o,soft,hair){let x=p[o],y=p[o+1],z=p[o+2];
 if(y>1.4&&Math.abs(x)<.2){if(!hair){const t=sm(1.545,1.49,y)*sm(1.40,1.455,y)*sm(.1,.06,Math.abs(x));x*=1-.15*t*soft;z=.012+(z-.012)*(1-.13*t*soft)}
  const h=sm(1.472,1.56,y),g=1+.4*h;x*=g;y=1.5+(y-1.5)*g-.03*h;z=.03+(z-.03)*g+.004*h}
 p[o]=x;p[o+1]=y;p[o+2]=z}
/* Build one mesh for a person: base shape plus identity, smooth normals across texture seams. */
const EK=(x,y,z,k)=>{const d=Math.hypot(Math.abs(x)-.032,y-1.652,z-.124);return 1+k*(1-sm(.021,.046,d))};
function shape(name,who,soft,raw){const m=meta.meshes[name],P0=F(...m.P),P=P0.slice(),[s,r]=m.who[who],d=S(...r);for(let i=0;i<P.length;i++)P[i]+=d[i]*s;{const[a,b]=m.S[soft<.6?'m':'f'],q=S(...b);for(let i=0;i<P.length;i++)P[i]+=q[i]*a}if(!raw)for(let i=0;i<P.length;i+=3)warp(P,i,soft);
 const I=U(...m.I),W=U(...m.W),n=new Float32Array(P.length),A=new Float32Array(P.length);
 for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const q of[I[i],I[i+1],I[i+2]]){const w=W[q]*3;A[w]+=x;A[w+1]+=y;A[w+2]+=z}}
 for(let i=0;i<W.length;i++){const w=W[i]*3,l=Math.hypot(A[w],A[w+1],A[w+2])||1;n[i*3]=A[w]/l;n[i*3+1]=A[w+1]/l;n[i*3+2]=A[w+2]/l}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setIndex(new T.BufferAttribute(I,1));g.setAttribute('rest',new T.BufferAttribute(P0,3));if(raw)return g;
 g.setAttribute('uv',new T.BufferAttribute(F(...m.UV),2));g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(buf,...m.JN),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(buf,...m.JW),4,true));
 const names=Object.keys(m.T);g.morphTargetsRelative=true;if(names.length){const B=P0.slice(),K=meta.K[soft<.6?'m':'f'];for(let i=0;i<B.length;i+=3)warp(B,i,soft);g.morphAttributes.position=names.map(k=>{const[s,r]=m.T[k],d=S(...r),f=new Float32Array(d.length);for(let i=0;i<f.length;i++)f[i]=P0[i]+d[i]*s*EK(P0[i-i%3],P0[i-i%3+1],P0[i-i%3+2],K);for(let i=0;i<f.length;i+=3)if(d[i]||d[i+1]||d[i+2])warp(f,i,soft);else{f[i]=B[i];f[i+1]=B[i+1];f[i+2]=B[i+2]}for(let i=0;i<f.length;i++)f[i]-=B[i];return new T.BufferAttribute(f,3)})}g.userData.names=names;return g}

/* ---------- where things are on the face, in the neutral pose (metres) ---------- */
function scalp(x,y,z){const ax=Math.abs(x);if(ax>.125||y<1.5)return 0;
 const front=z>.06?sm(-.004,.004,y-(1.724-Math.pow(ax/.075,3)*.026-(ax<.02?.003*(1-ax/.02):0))):0;
 const side=z<=.095&&z>.055?sm(-.004,.004,Math.min(y-1.668,(.066+(y-1.668)*.62)-z+.016)):0;
 const burn=z>.052&&z<.078&&ax>.055?sm(1.634,1.642,y)*sm(.052,.058,z)*(1-sm(.07,.076,z)):0;
 const over=z<=.06?sm(-.003,.004,y-(z>.012?1.673:1.673-(.012-z)*2.6)):0;
 const nape=z<.012?sm(1.566,1.578,y):0;return Math.max(front,side,burn,over,nape)}
function beardMask(x,y,z){const ax=Math.abs(x),lip=Math.pow(ax/.027,2)+Math.pow((y-1.579)/.0125,2);if(z<.02||lip<1||y<1.522)return 0;const top=ax<.03?1.566+(ax/.03)*.02:1.586+(ax-.03)*1.15;return sm(0,.007,top-y)*sm(1.522,1.532,y)*sm(1,1.35,lip)}
const stacheMask=(x,y,z)=>{const ax=Math.abs(x),top=1.6015-ax*.32,bot=1.5905-ax*.22;return z>.13&&ax<.031&&y<top&&y>bot?1:0};
const HEAD=[0,1.665,.045],HW=[0,1.70,.055];

const HEADVS=`uniform mat4 uHead,uChest;vec3 headTurn(vec3 p){float w=smoothstep(1.40,1.56,p.y);return mix((uChest*vec4(p,1.)).xyz,(uHead*vec4(p,1.)).xyz,w);}`;
const lin=h=>new T.Color(h);
const SKINS=['#efbd9c','#e3a884','#d3966c','#a86c44','#80492d','#55301f'],HAIRS=['#1d1411','#3b2419','#80491f','#c8923f','#8c2d12','#a5a19c'],TOPS=['#f2a91c','#12a79c','#6a3fa8','#ef5b3a','#2f6fd0','#f4f1ec'],IRIS={lucia:'#6b3a18',mateo:'#5a3216',carmen:'#6a4018',diego:'#3f7fb0',rosa:'#5f3819',ines:'#56300f',javi:'#4f7a3a',manuel:'#4f84a8'};
export const EYES=IRIS;
function skinMat(p,u){const m=new T.MeshPhysicalMaterial({map:tex.skin,roughness:.46,sheen:.5,sheenRoughness:.42,sheenColor:lin('#ffb59a'),specularIntensity:.5});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uTone:{value:lin(SKINS[p.skin])},uHair:{value:lin(HAIRS[p.hair])},uAge:{value:p.age?1:0},uMale:{value:p.male?1:0},uBald:{value:p.style==='bald'?1:0},uGrey:{value:p.hair===5?1:0}});
 s.vertexShader='attribute vec3 rest;attribute vec3 mask;varying vec3 vR;varying vec3 vM;\n'+s.vertexShader.replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\nvR=rest;vM=mask;');
 s.fragmentShader='varying vec3 vR;varying vec3 vM;uniform vec3 uTone,uHair;uniform float uAge,uMale,uBald,uGrey;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n'+
 `float wr(vec3 r){float ax=abs(r.x);float f=0.;float n=ns(vec2(r.x*60.,3.))*.0032;for(int i=0;i<3;i++){float y=1.682+float(i)*.0095+n-ax*ax*1.3;f+=exp(-pow((r.y-y)/.0011,2.))*smoothstep(.052,.03,ax);}for(int i=0;i<3;i++){float k=float(i)-1.;float y=1.6535+(ax-.053)*k*.55;f+=.8*exp(-pow((r.y-y)/.0009,2.))*smoothstep(.052,.056,ax)*smoothstep(.071,.062,ax);}float nl=.0195+(1.606-r.y)*.62;f+=1.1*exp(-pow((ax-nl)/.0017,2.))*smoothstep(1.574,1.582,r.y)*smoothstep(1.608,1.6,r.y);f+=.7*exp(-pow((r.y-(1.6335-abs(ax-.034)*.12))/.0012,2.))*smoothstep(.018,.024,ax)*smoothstep(.05,.044,ax);return f*step(.05,r.z);}\n`+
 s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 {vec3 q=diffuseColor.rgb/vec3(.62,.345,.225);float L=dot(uTone,vec3(.3,.6,.1));float lum=dot(q,vec3(.3,.5,.2));q=mix(vec3(lum),q,.5);q=mix(vec3(1.),q,.62);q=pow(max(q,vec3(.02)),vec3(mix(1.25,.95,smoothstep(.02,.35,L))));q=mix(q,vec3(1.),vM.x);vec3 c=uTone*q;
 float lip=1.-smoothstep(.75,1.12,length(vec2(vR.x/.0265,(vR.y-1.5785)/.0115)));lip*=step(.13,vR.z);c=mix(c,c*mix(vec3(1.02,.5,.56),vec3(1.0,.84,.82),uMale),lip*.75);
 float ck=exp(-pow(length(vec2((abs(vR.x)-.045)/.017,(vR.y-1.611)/.014)),2.))*step(.08,vR.z);c=mix(c,c*vec3(1.1,.78,.75),ck*(uMale>.5?.42:.78));
 float bx=(abs(vR.x)-.0125)/.045;float by=1.6655+.0055*sin(clamp(bx,0.,1.)*2.5)-.0035*bx;float bw=mix(.0050,.0021,clamp(bx,0.,1.));float bm=exp(-pow((vR.y-by)/bw,2.))*smoothstep(-.06,.1,bx)*smoothstep(1.02,.8,bx)*step(.09,vR.z);c=mix(c,mix(uHair,c*.3,.45),bm*(uGrey>.5?.6:.92)*(.88+.2*ns(vR.xy*vec2(1500.,500.))));
 float mot=ns(vR.xy*420.+vR.z*200.)*.5+ns(vR.xy*1300.)*.5;c*=.985+.03*mot;{float nt=exp(-pow(length(vec2(vR.x/.016,(vR.y-1.617)/.013)),2.))*step(.13,vR.z);c=mix(c,c*vec3(1.08,.8,.76),nt*.5);}
 c=mix(c,mix(c*.35,uHair*1.2,.6)*(.75+.5*ns(vR.xz*2600.)),vM.x*(uBald>.5?.42:.88));
 float st=vM.y*uMale*(1.-vM.x);c=mix(c,c*mix(vec3(.62,.66,.7),vec3(.9),uGrey),st*.34);
 c*=1.-.42*vM.z;c*=1.-uAge*.13*clamp(wr(vR),0.,1.2);
 diffuseColor.rgb=c;}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float e=.35;float hh=uAge*-wr(vR)*.0005;vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float hx=dFdx(hh),hy=dFdy(hh);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);normal=normalize(abs(det)*normal-e*2.2*sign(det)*(hx*r1+hy*r2));}`).replace('#include <opaque_fragment>',`{float w=dot(normal,normalize(vec3(-.45,.6,.75)));float tr=smoothstep(-.35,.12,w)*(1.-smoothstep(.12,.6,w));outgoingLight+=diffuseColor.rgb*vec3(.7,.2,.1)*tr*.30;float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*vec3(1.,.62,.5)*fr*.35;}
 #include <opaque_fragment>`)};m.customProgramCacheKey=()=>'skin';return m}
function plain(o,u,extra){const m=new T.MeshStandardMaterial(o);m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);extra?.(s)};m.customProgramCacheKey=()=>'p'+(extra?extra.name:'');return m}
function eyeMat(c,u){const m=new T.MeshPhysicalMaterial({map:tex.eye,alphaTest:.5,roughness:.3,clearcoat:.7,clearcoatRoughness:.08,envMapIntensity:.7});m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uIris:{value:lin(c)}});s.vertexShader='varying vec3 vP;varying vec3 vNo;\n'+s.vertexShader.replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\nvP=position;vNo=normal;');
 s.fragmentShader='uniform vec3 uIris;varying vec3 vP;varying vec3 vNo;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 {vec2 c0=length(vMapUv-vec2(.7070,.2970))<length(vMapUv-vec2(.2930,.7090))?vec2(.7070,.2970):vec2(.2930,.7090);float d=length(vMapUv-c0)/1.36;float k=1.-smoothstep(.109,.117,d);float a=atan(vMapUv.y-c0.y,vMapUv.x-c0.x);float fib=.5+.5*sin(a*46.+sin(a*17.)*2.)*.5+.25*sin(a*91.);float t=clamp((d-.050)/.062,0.,1.);
 vec3 ir=mix(uIris*.55,uIris*2.5,smoothstep(.0,.55,t)*(.72+.28*fib));ir=mix(ir,uIris*.16,smoothstep(.72,1.,t));float up=dot(normalize(vNo),vec3(0.,1.,0.));ir*=mix(1.5,.6,smoothstep(-.2,.28,up));ir*=smoothstep(.050,.056,d);
 vec3 wh=mix(vec3(.93,.92,.91),vec3(.62,.55,.56),smoothstep(.05,.62,up));diffuseColor.rgb=mix(wh,ir,k);}`).replace('#include <opaque_fragment>',`{vec3 vn=normalize(vNormal);float h1=smoothstep(.9835,.989,dot(vn,normalize(vec3(-.2,.26,.94))));float h2=smoothstep(.9945,.9975,dot(vn,normalize(vec3(.2,-.17,.96))));outgoingLight=mix(outgoingLight,vec3(1.25),h1*.96);outgoingLight+=vec3(.5)*h2;}
 #include <opaque_fragment>`)};m.customProgramCacheKey=()=>'eye';return m}

/* ---------- hair: every strand is grown from the scalp ---------- */
function rand(s){return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646}}
function radii(body){const N=48,M=32,R=new Float32Array(N*M),p=body.attributes.position.array,r0=body.attributes.rest.array;for(let i=0;i<p.length;i+=3){if(r0[i+1]<1.52)continue;const ear=Math.abs(r0[i])>.073&&r0[i+1]<1.69&&r0[i+2]>.0&&r0[i+2]<.075;if(ear)continue;const x=p[i]-HEAD[0],y=p[i+1]-HEAD[1],z=p[i+2]-HEAD[2],r=Math.hypot(x,y,z),a=Math.floor((Math.atan2(x,z)/6.2832+.5)*N)%N,b=Math.min(M-1,Math.floor(Math.acos(y/r)/3.1416*M));R[b*N+a]=Math.max(R[b*N+a],r)}
 for(let q=0;q<6;q++)for(let b=0;b<M;b++)for(let a=0;a<N;a++)if(!R[b*N+a]){let s=0,c=0;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const bb=b+v;if(bb<0||bb>=M)continue;const t=R[bb*N+(a+u+N)%N];if(t){s+=t;c++}}if(c)R[b*N+a]=s/c}
 return(x,y,z,r)=>{const fa=(Math.atan2(x,z)/6.2832+.5)*N-.5,fb=Math.acos(Math.max(-1,Math.min(1,y/r)))/3.1416*M-.5,a=Math.floor(fa),b=Math.max(0,Math.min(M-2,Math.floor(fb))),u=fa-a,v=Math.max(0,Math.min(1,fb-b)),g=(i,j)=>R[j*N+((i%N)+N)%N];return(g(a,b)*(1-u)+g(a+1,b)*u)*(1-v)+(g(a,b+1)*(1-u)+g(a+1,b+1)*u)*v}}
function roots(body,mask,n,rnd){const p=body.attributes.position.array,r=body.attributes.rest.array,I=body.index.array,nn=body.attributes.normal.array,T_=[];let A=0;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,mx=(r[a]+r[b]+r[c])/3,my=(r[a+1]+r[b+1]+r[c+1])/3,mz=(r[a+2]+r[b+2]+r[c+2])/3;if(my<1.5)continue;if(Math.max(mask(mx,my,mz),mask(r[a],r[a+1],r[a+2]),mask(r[b],r[b+1],r[b+2]),mask(r[c],r[c+1],r[c+2]))<=0)continue;const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];A+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);T_.push([a,b,c,A])}
 const out=[];let g=0;while(out.length<n&&g++<n*8){const k=rnd()*A;let lo=0,hi=T_.length-1;while(lo<hi){const m=(lo+hi)>>1;if(T_[m][3]<k)lo=m+1;else hi=m}const[a,b,c]=T_[lo];let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v}const w=1-u-v,L=(q,o)=>q[a+o]*w+q[b+o]*u+q[c+o]*v,R=[L(r,0),L(r,1),L(r,2)];if(mask(...R)<rnd())continue;out.push({p:[L(p,0),L(p,1),L(p,2)],n:[L(nn,0),L(nn,1),L(nn,2)],r:R})}return out}
const nrm=v=>{const l=Math.hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]};
function strandMesh(list,seg,width,col,u,opt={}){const n=list.length,V=n*(seg+1)*2,P=new Float32Array(V*3),D=new Float32Array(V*3),N=new Float32Array(V*3),X=new Float32Array(V*4),I=new Uint32Array(n*seg*6);let v=0,k=0;
 for(const s of list){const q=s.pts;for(let i=0;i<=seg;i++){const a=q[Math.max(0,i-1)],b=q[Math.min(seg,i+1)],d=nrm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),c=q[i],o=nrm([c[0]-HW[0],(c[1]-HW[1])*.6,c[2]-HW[2]]);for(const e of[-1,1]){P.set(c,v*3);D.set(d,v*3);N.set(s.n?nrm([s.n[0]*.6+o[0]*.4,s.n[1]*.6+o[1]*.4,s.n[2]*.6+o[2]*.4]):o,v*3);X.set([e,i/seg,s.v,s.depth??1],v*4);v++}if(i<seg){const w=v-2;I.set([w,w+1,w+2,w+1,w+3,w+2],k);k+=6}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('dir',new T.BufferAttribute(D,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('inf',new T.BufferAttribute(X,4));g.setIndex(new T.BufferAttribute(I,1));
 const base=lin(col),grey=opt.grey?1:0;const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...u,uC:{value:base},uW:{value:width},uGrey:{value:grey},uTal:u.uTal||{value:0}},vertexShader:HEADVS+`attribute vec3 dir;attribute vec4 inf;uniform float uW;varying vec3 vT,vN,vV;varying vec4 vI;void main(){vec3 p=headTurn(position);vec3 vd=normalize(cameraPosition-p);vec3 sd=normalize(cross(dir,vd));p+=sd*inf.x*uW*(1.-.75*pow(inf.y,3.));vT=dir;vN=normalize(normal+sd*inf.x*.35);vV=vd;vI=inf;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`precision highp float;uniform vec3 uC;uniform float uGrey;varying vec3 vT,vN,vV;varying vec4 vI;
 float sp(vec3 t,vec3 h,float e){float d=dot(t,h);return pow(max(0.,sqrt(1.-d*d)),e)*smoothstep(-1.,0.,d);}
 void main(){vec3 T_=normalize(vT+vN*(vI.z-.5)*.12),N=normalize(vN),V=normalize(vV);vec3 K=normalize(vec3(-.5,.85,.62)),R=normalize(vec3(.65,.55,-.55)),F=normalize(vec3(.6,.1,.8));
 vec3 c=uC*mix(.74,1.3,vI.z)*mix(.55,1.1,smoothstep(0.,.4,vI.y))*mix(.4,1.08,vI.w);c=mix(c,c*vec3(1.25,1.08,.9),vI.y*.5*(1.-uGrey));
 float wk=max(0.,(dot(N,K)+.45)/1.45),wf=max(0.,(dot(N,F)+.5)/1.5),wr=max(0.,dot(N,R));
 vec3 o=c*(wk*2.1*vec3(1.,.93,.84)+wf*.55*vec3(.85,.9,1.)+vec3(.24,.23,.25));
 float s1=sp(T_,normalize(K+V),42.),s2=sp(normalize(T_+N*.12),normalize(K+V),12.);o+=(vec3(.34,.3,.27)*s1*mix(.34,.16,uGrey)+c*1.9*s2*mix(.8,.35,uGrey))*smoothstep(-.1,.5,dot(N,K))*vI.w;
 o+=(c*1.4+.05)*wr*sp(T_,normalize(R+V),14.)*1.5;
 o=(o*(2.51*o+.03))/(o*(2.43*o+.59)+.14);gl_FragColor=vec4(pow(clamp(o,0.,1.),vec3(1./2.2)),1.);}`});const M=new T.Mesh(g,m);M.frustumCulled=false;return M}
function grow(style,body,rnd,q,soft){const R=radii(body),out=[],long=style==='long'||style==='wavy',wavy=style==='wavy',bob=style==='bob',bun=style==='bun',curly=style==='curly',afro=style==='afro',quiff=style==='quiff',short=style==='short';
 const n=Math.round(q*(afro?10000:curly?7000:short||quiff?10500:bun?9000:9000)),seg=long?18:bob?14:bun?10:curly?20:afro?14:7;const bd=nrm([0,1,-.42]),br=R(...bd,1)+.004,B=[0,HEAD[1]+bd[1]*br,HEAD[2]+bd[2]*br];
 const part=.016;const rs=roots(body,(x,y,z)=>scalp(x,y,z),n,rnd);
 for(const r of rs){const v=rnd(),lay=rnd(),[x,y,z]=r.r,top=sm(1.70,1.755,y),front=sm(.07,.13,z);let p=[...r.p],d,len,off,pts=[[...p]];const side=x>part?1:-1;const phase=rnd()*6.28,wob=rnd()-.5;let e1,e2;
  if(long||bob){len=long?(.19+.13*rnd()*rnd()+.05*rnd())+(top*.1):9;off=.002+lay*(wavy?.022:bob?.012:.009)+top*(wavy?.006:.002);d=nrm([side*.75,.12+.2*top,-.3*front+.03])}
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
   if((long||bob)&&c[1]<1.70){const ex=.0745+lay*(wavy?.022:.010)+(wavy?.012*sm(1.66,1.55,c[1]):long?-.010*sm(1.6,1.45,c[1]):.006*sm(1.62,1.57,c[1])),ez=.095,dx=c[0]/ex,dz=(c[2]-.012)/ez,rr=Math.hypot(dx,dz),w=sm(1.70,1.655,c[1]);const lim=1.16+.22*lay;if(rr>lim){const k=1-(1-lim/rr)*.45*w;c=[c[0]*k,c[1],.012+(c[2]-.012)*k]}else if(rr<1&&rr>0){const k=1+(1/rr-1)*w;c=[c[0]*k,c[1],.012+(c[2]-.012)*k]}{const m=.072+.012*lay-(long?.02*sm(1.56,1.46,c[1])*(r.r[2]<.05?0:-1):0);if(c[2]>m)c[2]-=(c[2]-m)*.5*w}}
   let o=c;if(curly||afro){const a=l*cf+phase,ax=nrm([d[1]*0-d[2]*1,0,d[0]]),ay=[d[1]*ax[2]-d[2]*ax[1],d[2]*ax[0]-d[0]*ax[2],d[0]*ax[1]-d[1]*ax[0]],k=cr*Math.min(1,t*3);o=[c[0]+(ax[0]*Math.cos(a)+ay[0]*Math.sin(a))*k,c[1]+(ax[1]*Math.cos(a)+ay[1]*Math.sin(a))*k,c[2]+(ax[2]*Math.cos(a)+ay[2]*Math.sin(a))*k]}
   else if(long||bob){const a=l*(long?30:38)+Math.floor(phase*3)*.7+v,k=(long?.0045:.003)*t*sm(1.70,1.6,c[1]);o=[c[0]+Math.sin(a)*k,c[1],c[2]+Math.cos(a)*k]}
   pts.push(o)}}
  out.push({pts,v,n:bun?null:short||quiff?r.n:null,depth:afro||curly?.35+.65*lay:.4+.6*lay})}
 if(bun)for(let i=0;i<2600*q;i++){const a=rnd()*6.28,ph=rnd()*6.28,rr=.017+.0,pts=[],r2=.0135*Math.sqrt(.55+.45*rnd());for(let k=0;k<=seg;k++){const u=a+k/seg*1.5,w=ph+k/seg*1.9,x=(rr+r2*Math.cos(w));pts.push([B[0]+Math.cos(u)*x,B[1]+.013+r2*1.0*Math.sin(w),B[2]-.006+Math.sin(u)*x])}out.push({pts,v:rnd(),n:null,depth:.6+.4*rnd()})}
 
 /* gather strands into locks that share a wave, the way styled hair falls */
 if(!bun){const L=wavy?120:long||bob?150:curly?210:afro?0:260,G=[];for(let i=0;i<L;i++)G.push({o:out[Math.floor(rnd()*rs.length)],p:rnd()*6.28,a:.7+.6*rnd(),v:rnd()});
  if(L)for(const s of out){const q=s.pts[0];let b=null,m=9;for(const g of G){const c=g.o.pts[0],d=(c[0]-q[0])**2+(c[1]-q[1])**2+(c[2]-q[2])**2+((c[0]>part)!==(q[0]>part)&&(long||bob)?.01:0);if(d<m){m=d;b=g}}s.lock=b}
  const src=new Map(G.map(g=>[g,g.o.pts.map(p=>[...p])]));if(L)for(const s of out){const g=s.lock,c=src.get(g),pull=wavy?.72:long||bob?.42:curly?.45:.36;s.v=.25+.5*g.v+.25*s.v;for(let i=1;i<s.pts.length;i++){const t=i/seg,k=pull*Math.pow(t,.8),p=s.pts[i],h=c[Math.min(i,c.length-1)];for(let a=0;a<3;a++)p[a]+=(h[a]-p[a])*k;
   if(wavy){const low=sm(1.70,1.62,p[1]),w=(1.72-p[1])*31+g.p*.9,A=.0135*g.a*low,ou=nrm([p[0],0,p[2]-.02]);p[0]+=ou[0]*Math.sin(w)*A+ou[2]*Math.cos(w)*A*.8;p[2]+=ou[2]*Math.sin(w)*A-ou[0]*Math.cos(w)*A*.8}}}}
 if(long||bob)for(let i=out.length;i--;)if(out[i].pts.some(p=>p[1]<1.60&&p[2]>-.045&&Math.abs(p[0])<.058))out.splice(i,1);
 for(const s of out)for(const p of s.pts)warp(p,0,soft,true);
 return{list:out,seg}}
function facial(body,mask,n,len,rnd,down,soft){return roots(body,mask,n,rnd).map(r=>{const s=r.r[0]>0?1:-1,L=len*(.6+.6*rnd());let d=nrm(down?[r.n[0]*.5+s*.05+(rnd()-.5)*.3,r.n[1]*.3-.8,r.n[2]*.5]:[s*(.5+Math.abs(r.r[0])*22)+(rnd()-.5)*.25,-.75,r.n[2]*.5]),c=[...r.p],pts=[[...c]];for(let i=1;i<=3;i++){d=nrm([d[0],d[1]-.12,d[2]-.1]);c=[c[0]+d[0]*L/3+r.n[0]*.0004,c[1]+d[1]*L/3,c[2]+d[2]*L/3+r.n[2]*.0004];pts.push([...c])}for(const p of pts)warp(p,0,soft);return{pts,v:.3+.4*rnd(),n:r.n,depth:.6+.4*rnd()}})}

/* ---------- one person ---------- */
export function buildPerson(who,p,q=1){p={...p,x:p.x||[]};const has=k=>p.x.includes(k),G=new T.Group(),soft=p.male?.55:p.age?.75:1,u={uHead:{value:new T.Matrix4()},uChest:{value:new T.Matrix4()}},parts=[],rnd=rand(1234+who.length*77);
 const J=meta.J[who].map(v=>{const a=[...v];warp(a,0,soft);return a}),bones=meta.bones.map(n=>{const b=new T.Bone();b.name=n;return b});meta.par.forEach((q,i)=>{const a=J[i],b=q<0?[0,0,0]:J[q];bones[i].position.set(a[0]-b[0],a[1]-b[1],a[2]-b[2]);(q<0?G:bones[q]).add(bones[i])});G.updateMatrixWorld(true);const sk=new T.Skeleton(bones),B=Object.fromEntries(bones.map((b,i)=>[b.name,{b,j:new T.Vector3(...J[i])}]));
 const rawBody=shape('body',who,soft,true),body=shape('body',who,soft),r=body.attributes.rest.array,mk=new Float32Array(r.length);for(let i=0;i<r.length;i+=3){const s=scalp(r[i],r[i+1],r[i+2]);mk[i]=s;mk[i+1]=r[i+1]>1.51?Math.max(beardMask(r[i],r[i+1],r[i+2]),stacheMask(r[i],r[i+1],r[i+2])*.9):0;
  let ao=r[i+2]>.02&&r[i+1]>1.6&&p.style!=='bald'?Math.max(scalp(r[i],r[i+1]+.007,r[i+2]-.006),scalp(r[i],r[i+1]+.014,r[i+2]-.01)*.55):0;ao=Math.max(ao,sm(1.535,1.505,r[i+1])*sm(1.425,1.5,r[i+1])*.95*sm(-.02,.05,r[i+2]));mk[i+2]=ao*(1-s)}
 body.setAttribute('mask',new T.BufferAttribute(mk,3));{const P=body.attributes.position.array;for(let i=0;i<P.length;i+=3){const y=r[i+1],ax=Math.abs(r[i]);if(ax<.2){const k=sm(.062,.1,ax)*sm(1.475,1.41,y)+sm(1.415,1.38,y);if(k>0){P[i+1]-=.02*Math.min(1,k);P[i+2]-=(r[i+2]-.02)*.12*Math.min(1,k)}}}}
 const hang=new T.Group();hang.matrixAutoUpdate=false;G.add(hang);const put=(g,m)=>{const o=new T.Mesh(g,m);o.frustumCulled=false;hang.add(o);return o};
 const add=(g,m)=>{const o=new T.SkinnedMesh(g,m);o.frustumCulled=false;o.bind(sk,new T.Matrix4());if(g.userData.names?.length){o.morphTargetInfluences=g.userData.names.map(()=>0);parts.push(o)}G.add(o);return o};
 add(body,skinMat(p,u));const top=lin(TOPS[p.top]);
 const shirt=new T.MeshPhysicalMaterial({map:tex.cloth,normalMap:tex.shirtn,normalScale:new T.Vector2(.8,.8),roughness:.82,sheen:.5,sheenRoughness:.55,sheenColor:top.clone().lerp(new T.Color('#fff'),.4)});shirt.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTop:{value:top},uTrim:{value:p.top===5?lin('#d9487a'):lin('#ffffff')},uPants:{value:lin({lucia:'#3f6fae',mateo:'#4a4238',carmen:'#2f3e63',diego:'#6b5a44',rosa:'#5a4668',ines:'#3a6bb0',javi:'#56708f',manuel:'#4a4a4a'}[who])}});s.fragmentShader='uniform vec3 uTop,uTrim,uPants;\n'+s.fragmentShader.replace('#include <map_fragment>',`{vec3 m=texture2D(map,vMapUv).rgb;float d=m.r/.588;vec3 c=uTop*mix(1.,d,.8);c=mix(c,uTrim*.86,smoothstep(.4,.7,m.g)*.9);diffuseColor.rgb=mix(c,uPants*pow(m.r*1.9,1.2),step(.5,m.b));}`)};shirt.customProgramCacheKey=()=>'cloth';add(shape('shirt',who,soft),shirt);
 add(shape('eyes',who,soft),eyeMat(p.eye||IRIS[who],u));const bc=p.hair===5?'#a8a29b':['#17100d','#2c1910','#4d2f1a','#7d5a30','#6b2f18'][p.hair];
 add(shape('brows',who,soft),plain({color:bc,roughness:.8},u));add(shape('lashes',who,soft),plain({color:'#0d0706',roughness:.7},u));add(shape('teeth',who,soft),plain({map:tex.teeth,roughness:.25,color:'#efe9e0'},u));add(shape('tongue',who,soft),plain({color:'#a8484c',roughness:.4},u));
 const hc=HAIRS[p.hair],go={grey:p.hair===5};
 if(p.style!=='bald'){const h=grow(p.style,rawBody,rnd,q,soft);G.add(strandMesh(h.list,h.seg,({afro:.0008,curly:.0011,short:.00085,quiff:.00095,wavy:.00125}[p.style]||.0011)/Math.sqrt(q),hc,u,go))}
 if(has('beard'))G.add(strandMesh(facial(rawBody,beardMask,5200*q,.0075,rnd,true,soft),3,.0005/Math.sqrt(q),hc,u,go));
 if(has('beard')||has('stache'))G.add(strandMesh(facial(rawBody,stacheMask,(has('stache')?1900:1200)*q,has('stache')?.0085:.0065,rnd,false,soft),3,.0005/Math.sqrt(q),hc,u,go));
 /* accessories sit on this person's own face */
 const pos=body.attributes.position.array,near=(x,y,z)=>{let b=0,m=9;for(let i=0;i<r.length;i+=3){const d=(r[i]-x)**2+(r[i+1]-y)**2+(r[i+2]-z)**2;if(d<m){m=d;b=i}}return[pos[b],pos[b+1],pos[b+2]]};
 if(has('glasses')){const br=near(0,1.643,.158),el=near(.0325,1.651,.146),ear=near(.079,1.662,.055),gm=plain({color:'#17100f',roughness:.25,metalness:.1},u),lens=new T.MeshPhysicalMaterial({color:'#fff',transparent:true,opacity:.09,roughness:.02,clearcoat:1,depthWrite:false});
  const cx=.0535,cy=1.688,cz=br[2]+.012,W=.0435,H=.0365,rim=s=>{const a=[];for(let i=0;i<48;i++){const t=i/48*6.2832,c=Math.cos(t),n=Math.sin(t),e=.62;const X=Math.sign(c)*Math.pow(Math.abs(c),e)*W,Y=Math.sign(n)*Math.pow(Math.abs(n),e)*H;a.push(new T.Vector3(s*cx+X,cy+Y,cz-Math.abs(s*cx+X)*Math.abs(s*cx+X)*2.2))}return a};
  for(const s of[-1,1]){const a=rim(s),c=new T.CatmullRomCurve3(a,true);put(new T.TubeGeometry(c,72,.0017,8,true),gm);const sh=[];for(const v of a)sh.push(v);const lg=new T.BufferGeometry(),ce=new T.Vector3(s*cx,cy,cz-cx*cx*2.2),arr=[];for(let i=0;i<48;i++){const v=a[i],w=a[(i+1)%48];arr.push(ce.x,ce.y,ce.z,v.x,v.y,v.z,w.x,w.y,w.z)}lg.setAttribute('position',new T.Float32BufferAttribute(arr,3));lg.computeVertexNormals();put(lg,lens);
   const ox=s*(cx+W);put(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(ox,cy+.006,cz-ox*ox*2.2),new T.Vector3(s*(Math.abs(ear[0])+.003),cy+.008,cz-.045),new T.Vector3(s*(Math.abs(ear[0])+.002),ear[1]+.008,ear[2])]),20,.0016,6),gm)}
  put(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-cx+W,cy+.004,cz-.0005),new T.Vector3(0,cy+.0075,cz+.001),new T.Vector3(cx-W,cy+.004,cz-.0005)]),14,.0018,8),gm)}
 if(has('hoops')){const m=plain({color:'#e2ab3a',metalness:1,roughness:.2},u);let L=null,Rr=null;for(let i=0;i<r.length;i+=3){if(r[i+1]>1.596&&r[i+1]<1.615&&r[i+2]>.02&&r[i+2]<.075&&Math.abs(r[i])>.066){if(r[i]>0){if(!L||pos[i+1]<L[1])L=[pos[i],pos[i+1],pos[i+2]]}else if(!Rr||pos[i+1]<Rr[1])Rr=[pos[i],pos[i+1],pos[i+2]]}}for(const e of[L,Rr])if(e){const t=new T.TorusGeometry(.0155,.0014,10,48);t.rotateY(.45*Math.sign(e[0]));t.translate(e[0]*1.02,e[1]-.012,e[2]+.002);put(t,m)}}
 if(has('flower')){const c=near(.078,1.70,.06),m=plain({color:'#d9327a',roughness:.6,side:T.DoubleSide},u),ce=new T.Vector3(c[0]+.022,c[1]+.004,c[2]+.034);for(let i=0;i<6;i++){const g=new T.SphereGeometry(.0135,14,10);g.scale(.8,1.2,.3);g.translate(0,.0150,0);g.rotateX(-.2);g.rotateZ(i/6*6.283);g.rotateY(.45);g.translate(ce.x,ce.y,ce.z);put(g,m)}const g=new T.SphereGeometry(.0062,14,10);g.translate(ce.x+.0025,ce.y,ce.z+.005);put(g,plain({color:'#f0b429',roughness:.7},u))}
 const names=[...new Set(parts.flatMap(o=>o.geometry.userData.names))],cur={};
 return{group:G,u,set(n,v){if(cur[n]===v)return;cur[n]=v;for(const o of parts){const i=o.geometry.userData.names.indexOf(n);if(i>=0)o.morphTargetInfluences[i]=v}},B,J:Object.fromEntries(meta.bones.map((n,i)=>[n,new T.Vector3(...J[i])])),pose(){G.updateMatrixWorld(true);const t=new T.Matrix4(),h=B.Head,c=B.Spine2,inv=v=>t.makeTranslation(-v.x,-v.y,-v.z);u.uHead.value.multiplyMatrices(h.b.matrixWorld,inv(h.j));u.uChest.value.multiplyMatrices(c.b.matrixWorld,inv(c.j));hang.matrix.copy(u.uHead.value);hang.matrixWorldNeedsUpdate=true},turn(y,x,z){B.Head.b.rotation.set(x*.62,y*.62,z*.62,'YXZ');B.Neck.b.rotation.set(x*.38,y*.38,z*.38,'YXZ')},dispose(){G.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}}}

/* ---------- arms: point the hand somewhere and the elbow follows ---------- */
const V=(x,y,z)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
const FN=['Thumb','Index','Middle','Ring','Pinky'];
function rig(P){const o={};for(const s of['Left','Right']){const j=k=>P.J[s+k],m=s==='Left'?1:-1,f=j('HandMiddle1').clone().sub(j('Hand')).normalize(),v=j('HandPinky1').clone().sub(j('HandIndex1')).normalize(),n=f.clone().cross(v).multiplyScalar(-m).normalize();
 o[s]={m,l1:j('ForeArm').distanceTo(j('Arm')),l2:j('Hand').distanceTo(j('ForeArm')),u:j('ForeArm').clone().sub(j('Arm')).normalize(),e:j('Hand').clone().sub(j('ForeArm')).normalize(),f,n,ax:f.clone().cross(n).normalize(),B0:new T.Matrix4().makeBasis(f,n,f.clone().cross(n)).transpose()}}return o}
function solveArm(P,R,s,g){const o=R[s],b=k=>P.B[s+k].b,chest=P.B.Spine2.b;const rise=Math.max(0,g.w[1]-1.25)*.55;b('Shoulder').rotation.set(0,0,o.m*Math.min(.22,rise));P.group.updateMatrixWorld(true);
 const cq=chest.getWorldQuaternion(Q()),sq=b('Shoulder').getWorldQuaternion(Q()),S=b('Arm').getWorldPosition(V()),c=chest.getWorldPosition(V());
 const w=V(g.w[0]*o.m,g.w[1],g.w[2]).sub(P.J.Spine2).applyQuaternion(cq).add(c),pole=V(g.e[0]*o.m,g.e[1],g.e[2]).applyQuaternion(cq);
 const d=w.clone().sub(S),L=Math.min(d.length(),(o.l1+o.l2)*.985);d.normalize();const a=(o.l1*o.l1-o.l2*o.l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,o.l1*o.l1-a*a)),pp=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),E=S.clone().addScaledVector(d,a).addScaledVector(pp,h),W=S.clone().addScaledVector(d,L);
 const ud=E.clone().sub(S).normalize(),fd=W.clone().sub(E).normalize();const qu=Q().setFromUnitVectors(o.u.clone().applyQuaternion(sq),ud).multiply(sq);let qf=Q().setFromUnitVectors(o.e.clone().applyQuaternion(qu),fd).multiply(qu);
 const f=V(g.f[0]*o.m,g.f[1],g.f[2]).normalize().applyQuaternion(cq),n=V(g.p[0]*o.m,g.p[1],g.p[2]).applyQuaternion(cq);n.addScaledVector(f,-n.dot(f)).normalize();const qh=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(f,n,f.clone().cross(n)).multiply(o.B0));
 const rel=qh.clone().multiply(qf.clone().invert()),dot=rel.x*fd.x+rel.y*fd.y+rel.z*fd.z,tw=Q().set(fd.x*dot,fd.y*dot,fd.z*dot,rel.w).normalize();qf=Q().slerp(tw,.62).multiply(qf);
 b('Arm').quaternion.copy(sq.clone().invert().multiply(qu));b('ForeArm').quaternion.copy(qu.clone().invert().multiply(qf));b('Hand').quaternion.copy(qf.clone().invert().multiply(qh));
 FN.forEach((k,i)=>{const c=g.c[i];for(let q=1;q<=3;q++){const x=b('Hand'+k+q);if(i)x.quaternion.setFromAxisAngle(o.ax,c*(q===1?1.35:1.5)*1);else x.quaternion.setFromAxisAngle(o.ax,c*(q===1?.25:.6))}if(i)b('Hand'+k+'1').quaternion.premultiply(Q().setFromAxisAngle(o.n,o.m*(2.5-i)*(g.s||0)))})}
/* wrist, elbow direction, finger direction, palm direction, finger curl (thumb to little finger), spread */
const REST={w:[.262,.985,.075],e:[.45,-.2,-1],f:[-.12,-1,.16],p:[-1,-.05,-.12],c:[.25,.22,.26,.3,.34],s:.02};
const POSE={rest:REST,
 waveUp:{w:[.335,1.44,.17],e:[.9,-1,-.2],f:[.12,1,.04],p:[-.06,.02,1],c:[0,.02,0,.02,.04],s:.13},
 open:{w:[.255,1.215,.285],e:[.55,-1,-.35],f:[.2,.32,1],p:[-.12,1,-.12],c:[.05,.14,.17,.2,.24],s:.07},
 give:{w:[.14,1.23,.33],e:[.6,-1,-.2],f:[-.45,.3,.9],p:[-.1,1,.05],c:[.05,.16,.2,.23,.28],s:.06},
 chest:{w:[.075,1.235,.215],e:[.9,-.9,-.1],f:[-1,.42,.12],p:[0,.12,-1],c:[.1,.16,.18,.2,.22],s:.04},
 point:{w:[.275,1.375,.2],e:[.8,-1,-.2],f:[.02,1,.10],p:[-.25,0,1],c:[.75,.0,.98,1,1],s:0},
 thumb:{w:[.2,1.255,.285],e:[.7,-1,-.25],f:[-.95,.03,.42],p:[-.42,0,-.95],c:[-.75,1,1,1,1],s:0},
 clasp:{w:[.058,1.075,.27],e:[.9,-.8,-.3],f:[-.8,-.25,.55],p:[-.5,.3,-.75],c:[.15,.38,.42,.45,.48],s:.01}};
const lerpPose=(a,b,k)=>{for(const n of['w','e','f','p','c'])for(let i=0;i<a[n].length;i++)a[n][i]+=(b[n][i]-a[n][i])*k;a.s+=((b.s||0)-a.s)*k};
const clonePose=p=>JSON.parse(JSON.stringify(p));

/* ---------- lights and camera: a bright, soft studio ---------- */
const envs=new WeakMap();
export function studio(r){const s=new T.Scene();let env=envs.get(r);if(!env){const e=new T.Scene(),b=(c,i,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);e.add(m)};e.background=new T.Color('#b9aeb6');b('#fff4e6',7,-3.4,2.6,3,2.6,3,.1);b('#e6eeff',3,4,1.6,2,.1,3.4,3);b('#ffe3ea',4,2,2.5,-4,3,2,.1);b('#ffffff',2.4,0,5,0,5,.1,5);b('#c99a88',1,0,-4,0,8,.1,8);const pm=new T.PMREMGenerator(r);env={t:pm.fromScene(e,.04).texture};envs.set(r,env)}s.environment=env.t;s.environmentIntensity=.72;
 const k=new T.DirectionalLight('#fff1e4',1.75);k.position.set(-1.2,2.7,2.3);const f=new T.DirectionalLight('#f0f0ff',.95);f.position.set(1.7,1.7,2);const h=new T.DirectionalLight('#ffe6da',2.3);h.position.set(1.4,2.4,-1.6);const h2=new T.DirectionalLight('#dfe8ff',1.3);h2.position.set(-1.6,2.1,-1.5);for(const l of[k,f,h,h2]){l.target.position.set(0,1.55,.05);s.add(l,l.target)}return s}
export function camera(mode,a=1){const c=new T.PerspectiveCamera(mode==='bust'?17.5:21,a,.05,20);if(mode==='bust'){c.position.set(.02,1.70,1.95);c.lookAt(0,1.655,.03)}else{c.position.set(0,1.50,2.55);c.lookAt(0,1.455,0)}return c}
export function renderer(canvas,px){const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:!px,powerPreference:'low-power'});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.02;return r}

/* ---------- lip-sync ---------- */
const VIS={a:['aa',.95],e:['E',.8],i:['I',.8],o:['O',.95],u:['U',.9],m:['PP',1],b:['PP',.9],p:['PP',1],v:['PP',.75],f:['FF',.9],s:['SS',.7],z:['SS',.7],c:['SS',.55],x:['SS',.6],l:['nn',.6],n:['nn',.55],d:['nn',.55],t:['nn',.6],r:['nn',.6],y:['I',.55],j:['E',.35],g:['E',.35],q:['E',.3],k:['E',.3]};
export function speechTrack(text,rate){const t=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/qu(?=[ei])/g,'k').replace(/gu(?=[ei])/g,'g').replace(/h/g,'').replace(/ll/g,'y').replace(/rr/g,'r'),out=[];let at=.05;for(const c of t){if(/[.,;:!?¡¿…]/.test(c)){at+=/[¡¿]/.test(c)?0:.16/rate;continue}if(c===' '){at+=.022/rate;continue}const v=VIS[c];if(!v)continue;const d=(/[aeiou]/.test(c)?.092:.058)/rate;out.push([at,d,v[0],v[1]]);at+=d}return out}

/* ---------- live instructor ---------- */
export class Live{
 constructor(){this.cv=document.createElement('canvas');this.cv.className='h3d';this.r=renderer(this.cv,1);this.s=studio(this.r);this.key='';this.track=null;this.sm={};this.blink=2;this.gz=[0,0,0,0];this.gt=1;this.raf=0;this.last=0;this.h=[0,0,0];this.L=clonePose(REST);this.R=clonePose(REST);this.lt=this.rt='rest';this.until=0;this.mood='';this.size(390,390,'half')}
 show(who,p){const k=who+JSON.stringify(p);if(k===this.key)return;this.key=k;if(this.p){this.s.remove(this.p.group);this.p.dispose()}this.p=buildPerson(who,p,.85);this.rig=rig(this.p);this.s.add(this.p.group)}
 size(w,h,mode){const k=[w,h,mode].join();if(k===this.sz)return;this.sz=k;this.mode=mode;this.r.setPixelRatio(Math.min(2.2,devicePixelRatio||1));this.r.setSize(w,h,false);this.c=camera(mode,w/h)}
 talk(text,rate){this.track=text?{v:speechTrack(text,rate),t0:performance.now()/1000}:null;if(text&&/^\s*[¡¿]?\s*(hola|buen[oa]s)/i.test(text))this.act('wave');else if(!text&&performance.now()/1000>this.until){this.lt=this.rt='rest'}this.next=0}
 /* wave, yes, tip, hmm, listen, calm */
 act(n){const t=(this.now??performance.now())/1000;this.mood=n;this.at=t;const A={wave:['rest','waveUp',2.3],yes:['rest','thumb',2.1],tip:['rest','point',2.2],hmm:['rest','rest',1.6],listen:['clasp','clasp',30],calm:['rest','rest',0]}[n];if(A){[this.lt,this.rt]=A;this.until=t+A[2]}}
 frame(now){this.now=now;const t=now/1000,dt=Math.min(.1,Math.max(.001,t-this.last));this.last=t;const P=this.p,g={smile:.78,squint:.06,brow:.06,jaw:0,aa:0,E:0,I:0,O:0,U:0,PP:0,FF:0,SS:0,nn:0},M=t<this.until?this.mood:'';let on=false;
  if(this.track){const e=t-this.track.t0;for(const[a,d,v,k]of this.track.v){if(a>e+.12)break;const m=(e+.035-(a+d/2))/(d*.95+.03);const w=Math.exp(-m*m*2.2)*k;if(w>.02){g[v]=Math.max(g[v],w);on=true}}if(on){g.smile=.45;g.jaw=.07+.2*Math.max(g.aa,g.O*.6);g.brow=.16+.2*Math.sin(t*1.9)}
   if(t>this.until&&t>this.next){const c=[['rest','open'],['open','rest'],['open','open'],['rest','give'],['chest','rest'],['rest','point'],['give','give'],['rest','rest']][Math.random()*8|0];[this.lt,this.rt]=c;this.next=t+1.3+Math.random()*1.3}}
  else if(t>this.until){this.lt=this.rt='rest'}
  if(M==='wave'||M==='yes'){g.smile=1.15;g.squint=.28;g.brow=.35}if(M==='tip'){g.brow=.45}if(M==='hmm'){g.smile=.12;g.brow=.55;g.squint=.05}if(M==='listen'){g.smile=.65;g.brow=.3+.1*Math.sin(t*1.3)}
  this.blink-=dt;let b=0;if(this.blink<.17)b=Math.sin(Math.max(0,Math.min(1,(.17-this.blink)/.17))*3.14);if(this.blink<=0)this.blink=1.8+Math.random()*3.6;
  this.gt-=dt;if(this.gt<=0){this.gt=.9+Math.random()*2.6;const far=!M&&!on&&Math.random()<.3;this.gz[2]=(Math.random()-.5)*(far?.4:.1);this.gz[3]=(Math.random()-.4)*(far?.2:.08)}for(const i of[0,1])this.gz[i]+=(this.gz[i+2]-this.gz[i])*Math.min(1,dt*18);
  for(const k in g){this.sm[k]=(this.sm[k]||0)+(g[k]-(this.sm[k]||0))*Math.min(1,dt*(/smile|brow|squint/.test(k)?6:24));P.set(k,+this.sm[k].toFixed(3))}
  P.set('blink',-.05+b*1.08);P.set('look',this.gz[0]-this.h[1]*1.3);P.set('lookU',this.gz[1]);
  const T_=on?1:.4,nod=M==='yes'?.07*Math.sin((t-this.at)*9)*Math.exp(-(t-this.at)*1.6):M==='listen'?.035*Math.max(0,Math.sin(t*1.7)):0,tgt=[.012+.02*Math.sin(t*.71)+.03*T_*Math.sin(t*2.1)*(on?1:.2)+nod,(-.02+.05*Math.sin(t*.53)+.05*T_*Math.sin(t*1.31)),.02*Math.sin(t*.43)+.025*T_*Math.sin(t*.97)+(M==='wave'?.09:M==='hmm'?.12:M==='listen'?-.1:0)];for(let i=0;i<3;i++)this.h[i]+=(tgt[i]-this.h[i])*Math.min(1,dt*7);
  const br=Math.sin(t*1.55),B=P.B;B.Hips.b.rotation.set(0,.03*Math.sin(t*.37),.012*Math.sin(t*.5));B.Spine.b.rotation.set(.01+.004*br+(M==='listen'?.05:0),.02*Math.sin(t*.45),-.012*Math.sin(t*.5));B.Spine1.b.rotation.set(-.006*br,.02*T_*Math.sin(t*1.1),.008*Math.sin(t*.62));P.turn(this.h[1],this.h[0],this.h[2]);
  if(this.mode==='half'){const k=1-Math.exp(-dt*7.5),l=clonePose(POSE[this.lt]),r=clonePose(POSE[this.rt]);const s=(p,o)=>{p.w[1]+=.004*br;if(on){p.w[0]+=.012*Math.sin(t*2.3+o);p.w[1]+=.016*Math.sin(t*3.1+o)}};s(l,0);s(r,1.4);if(this.lt==='rest'){l.w[1]=.985}if(this.rt==='rest'){r.w[1]=.985}if(this.rt==='waveUp'){const a=Math.sin((t-this.at)*10.5);r.f[0]=.1+a*.42;r.w[0]+=a*.022}lerpPose(this.L,l,k);lerpPose(this.R,r,this.rt==='waveUp'?1-Math.exp(-dt*11):k);solveArm(P,this.rig,'Left',this.L);solveArm(P,this.rig,'Right',this.R)}
  P.pose();this.r.render(this.s,this.c)}
 run(){cancelAnimationFrame(this.raf);const f=n=>{this.raf=requestAnimationFrame(f);if(document.hidden||!this.cv.isConnected||n/1000-this.last<.028)return;this.frame(n)};this.raf=requestAnimationFrame(f)}}
/* One picture of a person, for the instructor list. */
let shot=null;export function still(who,p,o={}){const w=o.w||330,h=o.h||363,mode=o.mode||'bust';if(!shot){const cv=document.createElement('canvas'),r=renderer(cv);shot={cv,r,s:studio(r)}}shot.r.setSize(w,h,false);const P=buildPerson(who,p,o.q||.8),R=rig(P);for(const[k,v]of Object.entries(o.face||{smile:.8,squint:.08,brow:.2,blink:-.05}))P.set(k,v);P.set('look',.1);P.turn(o.y??-.06,.02,o.z??.05);solveArm(P,R,'Left',clonePose(POSE[o.l||'rest']));solveArm(P,R,'Right',clonePose(POSE[o.r||'rest']));P.pose();shot.s.add(P.group);shot.r.render(shot.s,camera(mode,w/h));const u=shot.cv.toDataURL('image/webp',.92);shot.s.remove(P.group);P.dispose();return u}
export function endStills(){if(shot){shot.r.dispose();shot.r.forceContextLoss();shot=null}}
export const POSES=Object.keys(POSE);
