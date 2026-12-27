'use strict';
{
/* ---------- helpers ---------- */
const $=s=>document.querySelector(s),app=$('#app'),nav=$('#nav'),IN_CLAUDE=!!window.claude;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const I={learn:'<path d="M4 5h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v14h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4Z M12 6v14"/>',talk:'<path d="M4 5h16v11H11l-5 4v-4H4Z M8 9h8M8 12h5"/>',review:'<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',coach:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',me:'<path d="M5 20V11M12 20V4M19 20v-6"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',play:'<path d="M4 10v4h4l5 4V6L8 10Z M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',ok:'<path d="m5 13 4 4L19 7"/>',go:'<path d="m9 5 7 7-7 7"/>'};
const ic=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const day=(o=0)=>{const d=new Date();d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const shuffle=a=>{a=[...a];for(let i=a.length;i-->1;){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let toastT;const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,3200)};

/* ---------- saved state ---------- */
const KEY='platicame-v1',fresh=()=>({v:1,on:false,name:'',region:'es',daily:10,tutor:'carmen',looks:{},voice:{},done:{},srs:{},log:{},scenes:{},updated:0});
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}};
// Older saves have no region: they move to Spain, the default, with a Spanish instructor.
const adopt=o=>{const n=Object.assign(fresh(),o);if(!o.region&&!TUTORS.some(t=>t.k===n.tutor&&inSpain(t)))n.tutor='carmen';return n};
let S=adopt(load()||{}),cloud=null,cloudT;
const save=()=>{S.updated=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
 if(cloud){clearTimeout(cloudT);cloudT=setTimeout(()=>cloud.set({json:JSON.stringify(S)}).catch(()=>{}),1200)}};
const merge=(a,b)=>{const n=a.updated>=b.updated?a:b,o=n===a?b:a,m=Object.assign(fresh(),n);
 m.done={...o.done};for(const k in n.done)m.done[k]=Math.max(n.done[k],o.done[k]||0);
 m.srs={...o.srs,...n.srs};m.scenes={...o.scenes,...n.scenes};m.log={...o.log};
 for(const k in n.log){const x=n.log[k],y=o.log[k]||{s:0,c:0};m.log[k]={s:Math.max(x.s,y.s),c:Math.max(x.c,y.c)}}return m};
const bump=ok=>{const l=S.log[day()]||(S.log[day()]={s:0,c:0});l.s++;if(ok)l.c++;save()};
const streak=()=>{let n=0,o=S.log[day()]?.s?0:-1;while(S.log[day(o)]?.s){n++;o--}return n};
const T=()=>TUTORS.find(t=>t.k===S.tutor)||TUTORS[0],look=t=>({...(S.looks[t.k]||t.look),g:t.g,age:t.age,f:t.f,k:t.k}),name=()=>S.name||'Alex';
const R=s=>S.region==='es'&&SPAIN[s]||s;
const split=(s,raw)=>{const [es,en]=R(s).split('|');const f=x=>x.replaceAll('{n}',name());return{es:raw?es:f(es),en:f(en),key:es.replaceAll('{n}','')}};

/* ---------- phrases and spaced review ---------- */
const LES=[];UNITS.forEach((u,ui)=>u.lessons.forEach((l,li)=>LES.push({...l,id:ui+'-'+li,unit:u.t,ui})));
const phrase=id=>{const[a,b,c]=id.split('-');const s=UNITS[a]?.lessons[b]?.p[c];return s&&{...split(s),id}};
const GAP=[1,1,3,7,14,30,60];
const grade=(id,ok)=>{if(!id)return;const r=S.srs[id]||{b:0};r.b=ok?Math.min(r.b+1,6):0;r.d=day(ok?GAP[r.b]:0);S.srs[id]=r;save()};
const due=()=>Object.keys(S.srs).filter(k=>S.srs[k].d<=day()&&phrase(k)).sort((a,b)=>S.srs[a].b-S.srs[b].b);

/* ---------- scoring: which words came through ---------- */
const NUM={0:'cero',1:'uno',2:'dos',3:'tres',4:'cuatro',5:'cinco',6:'seis',7:'siete',8:'ocho',9:'nueve',10:'diez',20:'veinte',30:'treinta',50:'cincuenta',60:'sesenta',100:'cien',15:'quince',25:'veinticinco',200:'doscientos'};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\{n\}/g,' ').replace(/€/g,' euros ').replace(/\$\s*(\d+)/g,'$1 pesos').replace(/\b(\d+)(?::00)?\b/g,(m,d)=>NUM[+d]||d).replace(/[^a-z0-9 ]+/g,' ').trim().split(/\s+/).filter(Boolean);
const lev=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]};
const same=(a,b)=>a===b||(Math.min(a.length,b.length)>4&&a.at(-1)===b.at(-1)&&1-lev(a,b)/Math.max(a.length,b.length)>.75);
const align=(target,heard)=>{const a=norm(target),b=norm(heard),m=a.map(()=>Array(b.length+1).fill(0));m.push(Array(b.length+1).fill(0));
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)m[i][j]=same(a[i],b[j])?1+m[i+1][j+1]:Math.max(m[i+1][j],m[i][j+1]);
 const hit=a.map(()=>false);let i=0,j=0;while(i<a.length&&j<b.length){if(same(a[i],b[j])&&m[i][j]===1+m[i+1][j+1]){hit[i]=true;i++;j++}else if(m[i+1][j]>=m[i][j+1])i++;else j++}
 return{hit,score:a.length?hit.filter(Boolean).length/a.length:1}};
const best=(target,alts)=>alts.map(h=>({...align(target,h),heard:h})).sort((a,b)=>b.score-a.score)[0]||{score:0,hit:[],heard:''};
const paint=(target,show,hit)=>{let k=0;const key=norm(target);return show.split(' ').map(w=>{const n=norm(w);if(!n.length)return esc(w);if(n[0]===key[k]){const ok=hit[k];k+=n.length;return`<span class="w ${ok?'y':'n'}">${esc(w)}</span>`}return`<span class="w">${esc(w)}</span>`}).join(' ')};

/* ---------- voice out ---------- */
let tts=null,voices=[],speakId=0;
const synth=window.speechSynthesis;
const readVoices=()=>{try{voices=(synth?.getVoices()||[]).filter(v=>/^es/i.test(v.lang))}catch(e){}};
readVoices();try{synth?.addEventListener?.('voiceschanged',()=>{readVoices();if(view==='coach'&&!run)draw()})}catch(e){}
const FEM=/paulina|m[oó]nica|ang[eé]lica|soledad|isabela|francisca|marisol|helena|sabina|laura|elvira|dalia|salome|elena|female|mujer|flo|sandy|shelley|grandma/i,MAS=/juan|jorge|diego|carlos|pablo|ra[uú]l|alvaro|gonzalo|tomas|male|hombre|eddy|reed|rocko|grandpa/i;
const pickVoice=t=>{const v=S.voice[t.k]||{};if(v.uri?.startsWith('c:'))return null;const hit=voices.find(x=>x.voiceURI===v.uri);if(hit)return hit;
 return [...voices].map(x=>{const l=x.lang.replace('_','-');let p=l===t.lang?6:(t.lang!=='es-ES'&&l!=='es-ES'?2:0);const g=FEM.test(x.name)?'f':MAS.test(x.name)?'m':'';p+=g===t.g?3:g?-1:0;return{x,p}}).sort((a,b)=>b.p-a.p)[0]?.x};
const CV=['buttery','airy','glassy','rounded'],CD={lucia:'buttery',mateo:'rounded',carmen:'glassy',diego:'rounded',rosa:'buttery',ines:'airy',javi:'rounded',manuel:'rounded'};
const useClaude=t=>{const u=S.voice[t.k]?.uri;return tts&&(u?.startsWith('c:')||(!voices.length&&!u))};
const hush=()=>{speakId++;document.body.classList.remove('talking');H3.live?.talk('');try{synth?.cancel()}catch(e){}try{tts?.stop()}catch(e){}};
async function say(text,{slow=1,tutor=T()}={}){hush();const id=speakId;if(IOS&&busyRec){await micFree();if(id!==speakId)return true}const t=tutor,v=S.voice[t.k]||{},rate=(v.rate||t.rate)*slow;let ok=false;
 const on=()=>{if(id===speakId){document.body.classList.add('talking');H3.live?.talk(text,rate)}},off=()=>{if(id===speakId){document.body.classList.remove('talking');H3.live?.talk('')}};
 if(useClaude(t)){on();try{await tts.speak(text,{voice:v.uri?.slice(2)||CD[t.k],rate:Math.max(.7,Math.min(1.5,rate)),language:'es'});ok=true}catch(e){if(id!==speakId)return true}off();if(ok)return true}
 if(!synth)return off(),noVoice();
 ok=await new Promise(res=>{const u=new SpeechSynthesisUtterance(text),x=pickVoice(t);if(x)u.voice=x;u.lang=x?x.lang.replace('_','-'):t.lang==='es-ES'?'es-ES':'es-MX';u.rate=Math.max(.5,rate);u.pitch=v.pitch||t.pitch;
  const w=setTimeout(()=>res(false),4000+text.length*160);u.onstart=on;u.onend=()=>{clearTimeout(w);res(true)};u.onerror=e=>{clearTimeout(w);res(/cancel|interrupt/.test(e.error))};window._u=u;try{synth.speak(u)}catch(e){res(false)}});
 off();if(!ok&&id===speakId)noVoice();return ok}
let warned=false;const noVoice=()=>{if(!warned){warned=true;toast('No Spanish voice is working here. Read the line aloud, or open the app in your phone’s browser.')}return false};

/* ---------- voice in ----------
   iPhones have a Safari bug (WebKit 321436): the mic turns on but no words arrive, usually after a session
   was cut short. What works: the instructor says a short word, listening starts the moment it ends, and the
   session is left to end by itself. Never call stop() or abort() on iOS except as a last resort. */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let mic=SR?'on':'off',rec=null,micWhy=SR?'':'This browser can’t listen to speech.',finishNow=null,busyRec=null,deaf=0;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* Resolves when an earlier iPhone session has really ended, so speech never plays over it. */
async function micFree(max=7000){if(!busyRec)return;const r=busyRec;await Promise.race([r.ended,wait(max)]);if(busyRec===r){try{r.rec.stop()}catch(e){}await Promise.race([r.ended,wait(600)]);if(busyRec===r)busyRec=null}}
const prime=()=>new Promise(res=>{if(!synth)return res();const u=new SpeechSynthesisUtterance('Dime'),v=pickVoice(T()),w=setTimeout(res,2500);if(v)u.voice=v;u.lang=v?v.lang.replace('_','-'):'es-ES';u.rate=1.15;u.onend=u.onerror=()=>{clearTimeout(w);res()};window._p=u;try{synth.speak(u)}catch(e){clearTimeout(w);res()}});
async function listen(onInterim,onReady){
 if(IOS){if(synth?.speaking)hush();const p=busyRec?micFree().then(prime):prime();await p}else hush();
 return new Promise(res=>{const r=rec=new SR();let alts=[],last='',err='',done=false,quiet,ended;
 const me=busyRec={rec:r,ended:new Promise(x=>ended=x)};
 const finish=()=>{if(done)return;done=true;clearTimeout(quiet);clearTimeout(lim);rec=null;finishNow=null;if(!alts.length&&last)alts=[last];if(alts.length)deaf=0;res({alts,err})};
 finishNow=()=>{if(IOS)finish();else try{r.stop()}catch(e){finish()}};
 r.lang=S.region==='es'?'es-ES':inSpain(T())?'es-MX':T().lang;r.interimResults=true;r.maxAlternatives=5;r.continuous=false;
 r.onresult=e=>{if(done)return;let txt='';const fin=[];for(let i=0;i<e.results.length;i++){txt+=e.results[i][0].transcript+' ';if(e.results[i].isFinal)for(let j=0;j<e.results[i].length;j++)fin.push((i?[...e.results].slice(0,i).map(x=>x[0].transcript).join(' ')+' ':'')+e.results[i][j].transcript)}
  if(txt.trim())last=txt.trim();if(fin.length)alts=[last,...fin];onInterim(last);clearTimeout(quiet);if(IOS&&last)quiet=setTimeout(finish,fin.length?250:1500)};
 r.onerror=e=>{err=e.error};
 r.onend=()=>{if(busyRec===me)busyRec=null;ended();finish()};
 const lim=setTimeout(()=>{if(IOS){if(!last)err='deaf';finish()}else try{r.stop()}catch(e){finish()}},IOS?9000:14000);
 try{r.start();onReady?.()}catch(e){busyRec=null;err='not-allowed';finish()}})}

/* ---- The app's own listener (ear.js): used where the browser's speech service is missing or broken, as on recent iPhones ---- */
const OWN=!IN_CLAUDE&&(IOS||!SR)&&!!navigator.mediaDevices?.getUserMedia&&'Worker'in window;
if(OWN){mic='on';micWhy=''}else if(IOS&&IN_CLAUDE)typing=true;
const ownEar={w:null,ready:false,p:null,pc:0,cb:{},n:0,
 load(){if(this.p)return this.p;let crash=0;try{crash=+localStorage.getItem('ear-try')||0;localStorage.setItem('ear-try',crash+1)}catch(e){}
  if(crash>=3){this.p=null;return Promise.reject(new Error('memory'))}const model=crash>=1?'onnx-community/whisper-tiny':'onnx-community/whisper-base';navigator.storage?.persist?.().catch(()=>{});
  return this.p=new Promise((ok,no)=>{const w=this.w=new Worker('./ear.js',{type:'module'}),bad=m=>{this.p=null;this.ready=false;w.terminate();try{localStorage.setItem('ear-try',crash)}catch(e){}no(new Error(m))};w.onerror=e=>bad(e.message||'worker');
   w.onmessage=({data:d})=>{if(d.t==='progress'){this.pc=d.pc;const l=$('#live');if(l&&l.dataset.wait)l.textContent=`Getting ready, first time only: ${d.pc}% of ${d.mb||80} MB`}
    else if(d.t==='ready'){this.ready=true;S.ear=1;save();this.mark(0);ok()}else if(d.t==='text'){this.mark(0);this.cb[d.id]?.(d);delete this.cb[d.id]}else if(d.t==='error'){if(d.stage==='load')bad(d.message);else{this.cb[d.id]?.({text:'',fits:[],err:d.message});delete this.cb[d.id]}}};w.postMessage({t:'load',model})})},
 mark(n){try{localStorage.setItem('ear-try',n)}catch(e){}},
 hear(pcm,phrases){const id=++this.n;this.mark(1);return new Promise(r=>{this.cb[id]=r;this.w.postMessage({t:'hear',id,pcm,phrases},[pcm.buffer])})}};
addEventListener('pagehide',()=>{if(ownEar.ready||!ownEar.p)return;try{localStorage.setItem('ear-try',Math.max(0,(+localStorage.getItem('ear-try')||1)-1))}catch(e){}});
/* Records until you stop talking. Returns 16 kHz sound, or why there is none. */
async function record(onLevel){const AC=window.AudioContext||window.webkitAudioContext,ac=new AC();let st;try{ac.resume?.();st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){ac.close();return{err:e.name==='NotAllowedError'?'not-allowed':'audio-capture'}}
 await ac.resume?.();const src=ac.createMediaStreamSource(st),sp=ac.createScriptProcessor(2048,1,1),buf=[],rate=ac.sampleRate;let n=0,floor=.004,cal=[],spoke=0,last=0,done;
 const end=new Promise(r=>done=r);finishNow=()=>done('tap');sp.onaudioprocess=e=>{const d=e.inputBuffer.getChannelData(0);buf.push(d.slice());n+=d.length;let s=0;for(let i=0;i<d.length;i+=2)s+=d[i]*d[i];const v=Math.sqrt(s*2/d.length),t=n/rate;if(t<.3){cal.push(v);floor=Math.max(.0015,Math.min(.02,cal.reduce((a,b)=>a+b,0)/cal.length))}onLevel(Math.min(1,v*9));
  if(v>Math.max(.009,floor*2.6)){if(!spoke)spoke=t;last=t}if(spoke&&last-spoke>.12&&t-last>1)done('pause');if(!spoke&&t>6)done('quiet');if(t>11)done('long')};src.connect(sp);sp.connect(ac.destination);onLevel(0);
 const why=await end;finishNow=null;sp.onaudioprocess=null;src.disconnect();sp.disconnect();st.getTracks().forEach(t=>t.stop());ac.close();if(why==='quiet'||!n)return{err:'no-speech'};
 const all=new Float32Array(n);let o=0;for(const b of buf){all.set(b,o);o+=b.length}const from=Math.max(0,Math.floor(((spoke||.3)-.35)*rate)),cut=all.subarray(from);let mx=0;for(const v of cut)mx=Math.max(mx,Math.abs(v));if(mx<.004)return{err:'no-speech'};
 const len=Math.ceil(cut.length*16000/rate),oc=new OfflineAudioContext(1,len,16000),ab=oc.createBuffer(1,cut.length,rate);ab.copyToChannel(cut,0);const s=oc.createBufferSource(),g=oc.createGain();g.gain.value=Math.min(12,.7/mx);s.buffer=ab;s.connect(g);g.connect(oc.destination);s.start();return{pcm:(await oc.startRendering()).getChannelData(0).slice()}}
const phrasesNow=()=>run?.kind==='scene'?scene().turns[run.i][1].map(x=>split(x).es):run?.kind==='free'?[]:[target().es];
async function ownListen(){hush();const L=t=>{const l=$('#live');if(l){delete l.dataset.wait;l.textContent=t}};
 if(!ownEar.ready){const l=$('#live');if(l){l.dataset.wait=1;l.textContent='Getting ready, first time only…'}try{await ownEar.load()}catch(e){return{alts:[],err:'own'}}L('Ready. Tap the microphone and speak');return{alts:[],err:'ready'}}
 const b=$('#micb');b?.classList.add('on');L('Speak now…');H3.live?.act('listen');const r=await record(v=>{const m=$('#micb');if(m)m.style.transform=`scale(${1+v*.22})`});if(b){b.classList.remove('on');b.style.transform=''}if(r.err)return{alts:[],err:r.err};H3.live?.act('calm');L('Checking what you said…');
 const h=await ownEar.hear(r.pcm,phrasesNow());return{alts:h.text?[h.text]:[],fits:h.fits,err:h.text?'':'no-speech'}}
/* Turn the listener's word-by-word fit into the same result as the browser's recognizer. */
const wordOk=x=>(x.a-x.q)/x.n>=.9||(x.a/x.n>-.35&&x.a-x.q>-.3);
const fitScore=(key,f)=>{const want=norm(key),hit=[];let k=0;for(const x of f){const n=norm(x.w);if(n.length&&n[0]===want[k]){for(const _ of n)hit.push(wordOk(x));k+=n.length}}while(hit.length<want.length)hit.push(false);return{hit,score:hit.length?hit.filter(Boolean).length/hit.length:0}};
const judge=(key,r,i=0)=>{const b=best(key,r.alts);if(!r.fits?.[i])return b;const f=fitScore(key,r.fits[i]);return f.score>=b.score?{...f,heard:b.heard||r.alts[0]||''}:b};

/* Shared speaking control. onHeard gets {alts} or {self:true}. */
let onHeard=null,busyMic=false,typing=false;
const micBox=(hint=OWN&&!S.ear?'Tap to switch on listening. First time only: an 80 MB download, so use Wi-Fi':'Tap, then speak')=>typing||mic==='off'?`<div>${mic==='off'?`<p class="small soft" style="margin-bottom:10px">${esc(micWhy)}</p>`:''}${`<p class="small soft" style="margin-bottom:10px">Tap the box, switch to your Spanish keyboard, tap its microphone and speak. It checks itself when you get it right.</p>`}
 <form data-f="typed" class="row" style="flex-wrap:nowrap"><input type="text" id="typed" lang="es" autocomplete="off" autocapitalize="off" placeholder="Speak or type in Spanish" aria-label="Your Spanish"><button class="alt">Check</button></form>
 <div class="row" style="margin-top:10px;justify-content:center"><button class="txt" data-a="self">I said it aloud</button>${mic==='on'?'<button class="txt" data-a="typeoff">Use the microphone</button>':''}</div></div>`
 :`<div class="c"><button class="mic" data-a="mic" id="micb" aria-label="Speak">${ic('mic')}</button><p id="live" aria-live="polite" class="soft">${hint}</p><button class="txt" data-a="typeon">Mic not working? Use the keyboard</button></div>`;
async function doMic(){if(finishNow){finishNow();return}
 if(OWN){if(busyMic||!onHeard)return;busyMic=true;keep();const cb=onHeard,r=await ownListen();busyMic=false;if(cb!==onHeard)return;if(r.alts.length)return cb(r);const l=$('#live');if(r.err==='ready')return;if(r.err==='no-speech'){if(l)l.textContent='I didn’t hear anything. Tap and try again.';return}typing=true;if(r.err==='not-allowed')micWhy='';draw();return toast(r.err==='not-allowed'?'The microphone is blocked. In Safari, tap the page menu beside the address, then Website Settings, and allow the microphone.':'Listening couldn’t start on this phone. The keyboard microphone works here.')}if(busyMic||!onHeard)return;busyMic=true;keep();if(!IOS)$('#micb')?.classList.add('on');const l=$('#live');if(l)l.textContent=IOS?'Wait for “Dime”, then speak':'Listening… tap again when you finish';
 H3.live?.act('listen');const cb=onHeard,r=await listen(t=>{const l=$('#live');if(l)l.textContent=t},()=>{$('#micb')?.classList.add('on');if(IOS){const l=$('#live');if(l)l.textContent='Speak now…'}});busyMic=false;if(cb!==onHeard)return;$('#micb')?.classList.remove('on');H3.live?.act('calm');
 if(r.alts.length)return cb(r);
 if(r.err==='deaf'&&++deaf>1){typing=true;draw();return toast('Your iPhone’s microphone is stuck. Use the keyboard microphone for now. To fix it, close Safari completely and open it again.')}
 if(['not-allowed','service-not-allowed','audio-capture','network','language-not-supported'].includes(r.err)){mic='off';micWhy=r.err==='network'?'Speech checking needs an internet connection.':'The microphone isn’t available here.';draw()}
 else{const l=$('#live');if(l)l.textContent='I didn’t hear anything. Tap and try again.'}}

/* ---------- views ---------- */
let view='learn',run=null,ob=null;
const TABS=[['learn','Learn'],['talk','Talk'],['review','Review'],['coach','Instructor'],['me','Progress']];
function draw(){onHeard=null;const full=run||!S.on;nav.hidden=full;
 nav.innerHTML=TABS.map(([k,t])=>`<button data-a="tab" data-v="${k}" ${view===k?'aria-current="page"':''}>${ic(k)}${t}</button>`).join('');
 app.style.height=full?'100%':'';app.className=full?'':'view';
 app.innerHTML=!S.on?welcome():run?(run.kind==='scene'||run.kind==='free'?chatView():stepView()):V[view]();
 for(const e of app.querySelectorAll('.stage'))if(e.querySelector('.av'))e.style.backgroundImage=room(T().k);mount3d();const b=$('#log');if(b)window.scrollTo(0,document.body.scrollHeight)}
const go=v=>{view=v;run=null;hush();forget();draw();scrollTo(0,0)};
const stage=(inner,w=380)=>`<div class="stage">${FLAGS}<div class="wrap" style="padding-top:0;padding-bottom:22px">${avatar(look(T()),w)}${inner}</div></div>`;
const seg=(a,cur,opts)=>`<div class="seg">${opts.map(([v,t])=>`<button data-a="${a}" data-v="${v}" aria-pressed="${String(v)===String(cur)}">${t}</button>`).join('')}</div>`;
const regionPick=()=>seg('region',S.region,[['es','Spain'],['la','Latin America']]);
const people=()=>{const g=f=>cards(TUTORS.filter(f)),es=`<h3 style="margin-top:18px">From Spain</h3>${g(inSpain)}`,la=`<h3 style="margin-top:22px">From Latin America</h3>${g(t=>!inSpain(t))}`;return S.region==='es'?es+la:la+es};
const cards=a=>`<div class="people">${a.map(t=>`<button class="person" data-a="tutor" data-v="${t.k}" aria-pressed="${t.k===S.tutor}">${avatar(look(t),108,'still')}<b>${t.n}</b>${t.from}<br><span class="soft">${t.about}</span></button>`).join('')}</div>`;

function welcome(){return stage(`<h1 class="c">Speak Spanish today</h1><p class="c" style="margin-top:6px">Your first words come out loud, two minutes from now.</p>`,380)+
 `<div class="wrap"><h2>Which Spanish?</h2><p class="soft" style="margin:4px 0 12px">This sets the words you learn, how you say “you all”, and the role-plays.</p>${regionPick()}<h2 style="margin-top:28px">Choose your instructor</h2><p class="soft">Tap one to hear them. You can change their look and voice later.</p>${people()}
 <label class="f" for="nm">Your first name</label><input type="text" id="nm" autocomplete="given-name" maxlength="24" value="${esc(S.name)}">
 <h3 style="margin:22px 0 8px">How much a day?</h3>${seg('daily',S.daily,[[5,'5 phrases'],[10,'10 phrases'],[20,'20 phrases'],[40,'40 phrases']])}
 <button class="big" data-a="start" style="margin-top:26px">Start speaking</button><p class="small soft c" style="margin-top:12px">Free and open source. No account, no ads, no subscription.</p></div>`}

const V={
learn(){const n=LES.find(l=>!(l.id in S.done))||LES[0],l=S.log[day()]||{s:0},hi=split(T().hi);
 return stage(`<div class="bubble"><p class="es">${esc(hi.es)}</p><p class="soft small">${esc(hi.en)}</p></div><button class="big" style="margin-top:16px" data-a="lesson" data-v="${n.id}">Speak: ${esc(n.t)}</button>`)+
 `<div class="wrap" style="padding-top:0"><div class="today"><p><b>${l.s} of ${S.daily}</b><span class="small soft">phrases today</span></p><p><b>${streak()}</b><span class="small soft">day streak</span></p><p><b>${due().length}</b><span class="small soft">to review</span></p></div>
 ${UNITS.map((u,ui)=>`<section class="unit" style="margin-top:${ui?28:8}px"><h2>${esc(u.t)}</h2>${LES.filter(x=>x.ui===ui).map(x=>{const d=x.id in S.done;return`<button class="les ${d?'done':x===n?'next':''}" data-a="lesson" data-v="${x.id}"><span class="dot">${ic(d?'ok':x===n?'mic':'go')}</span><span><b>${esc(x.t)}</b><span class="small soft">${d?S.done[x.id]+'% understood':'6 phrases and a conversation'}</span></span></button>`}).join('')}</section>`).join('')}</div>`},
talk(){return`<div class="stage">${FLAGS}<div class="wrap" style="padding-top:8px;padding-bottom:26px"><h1>Talk with ${esc(T().n)}</h1><p style="margin-top:6px">Pick a situation. You always get ideas for what to say next.</p></div></div><div class="wrap" style="padding-top:10px">
 ${SCENES.map(c=>`<button class="les ${S.scenes[c.k]!=null?'done':''}" data-a="scene" data-v="${c.k}"><span class="dot">${ic(S.scenes[c.k]!=null?'ok':'talk')}</span><span><b>${esc(c.t)}</b><span class="small soft">${esc(c.en)}</span></span></button>`).join('')}
 ${sample?`<h2 style="margin-top:32px">Open conversation</h2><p class="soft" style="margin:4px 0 14px">Say anything. Your instructor answers, corrects you and helps when you’re stuck. This part uses your Claude plan’s usage.</p><div class="seg">${TOPICS.map(t=>`<button data-a="free" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>`:''}</div>`},
review(){const d=due(),known=Object.keys(S.srs).filter(phrase);
 return`<div class="stage">${FLAGS}<div class="wrap" style="padding-top:8px;padding-bottom:26px"><h1>${d.length?`${d.length} phrase${d.length>1?'s':''} ready to review`:known.length?'All caught up':'Nothing to review yet'}</h1><p style="margin:6px 0 16px">${d.length?'You see the English and say the Spanish from memory.':known.length?'Phrases come back just before you’d forget them.':'Finish a lesson and its phrases come back here on a schedule.'}</p>${d.length?'<button class="big" data-a="review">Start review</button>':known.length?'<button class="big" data-a="review">Practice anyway</button>':'<button class="big" data-a="tab" data-v="learn">Go to lessons</button>'}</div></div>
 <div class="wrap"><h2>Phrasebook</h2><label class="f" for="q">Search Spanish or English</label><input type="text" id="q" autocomplete="off"><div id="book" style="margin-top:10px">${book('')}</div></div>`},
coach(){const t=T(),l=look(t),v=S.voice[t.k]||{},cur=v.uri||'',sw=(k,arr)=>`<div class="sw">${arr.map((c,i)=>`<button data-a="look" data-k="${k}" data-v="${i}" aria-pressed="${l[k]===i}" aria-label="${k} ${i+1}" style="background:${c}"></button>`).join('')}</div>`;
 const opts=[['',`Best match for ${t.n}`],...voices.map(x=>[x.voiceURI,`${x.name.replace(/\s*\(.*?\)/g,'')} (${x.lang.replace('_','-')})`]),...(tts?CV.map(c=>['c:'+c,`Claude voice: ${c}`]):[])];
 return stage(`<h1 class="c">${esc(t.n)}</h1><p class="c">${esc(t.from)}. ${esc(t.about)}.</p><button class="big" data-a="hear" style="margin-top:16px">Hear ${esc(t.n)}</button>`,400)+
 `<div class="wrap"><h2>Which Spanish?</h2><p class="soft" style="margin:4px 0 12px">This sets the words you learn, how you say “you all”, and the role-plays. Your instructor sets the accent.</p>${regionPick()}<h2 style="margin-top:30px">Instructor</h2>${people()}
 <h2 style="margin-top:34px">Voice</h2><label class="f" for="vsel">Speaker and accent</label><select id="vsel">${opts.map(([k,n])=>`<option value="${esc(k)}" ${k===cur?'selected':''}>${esc(n)}</option>`).join('')}</select>
 ${voices.length?'':'<p class="small soft" style="margin-top:8px">Your phone hasn’t listed any Spanish voices. You can add them in your phone’s text-to-speech settings.</p>'}
 <label class="f" for="vrate">Speed</label><input type="range" id="vrate" min="0.6" max="1.3" step="0.05" value="${v.rate||t.rate}"><label class="f" for="vpitch">Pitch</label><input type="range" id="vpitch" min="0.6" max="1.5" step="0.05" value="${v.pitch||t.pitch}"><p class="small soft">Pitch changes your phone’s voices only.</p>
 <h2 style="margin-top:34px">Look</h2><h3 style="margin:14px 0 8px">Hair</h3>${seg('style',l.style,STYLES)}<h3 style="margin:18px 0 8px">Hair color</h3>${sw('hair',HAIR)}<h3 style="margin:18px 0 8px">Skin</h3>${sw('skin',SKIN)}<h3 style="margin:18px 0 8px">Top</h3>${sw('top',TOP)}
 <h3 style="margin:18px 0 8px">Extras</h3><div class="seg">${EXTRAS.map(([k,n])=>`<button data-a="extra" data-v="${k}" aria-pressed="${l.x.includes(k)}">${n}</button>`).join('')}</div>
 <button class="txt" data-a="unlook" style="margin-top:18px">Undo my changes to ${esc(t.n)}</button></div>`},
me(){const d=[-6,-5,-4,-3,-2,-1,0].map(o=>{const k=day(o),x=new Date();x.setDate(x.getDate()+o);return{n:S.log[k]?.s||0,w:x.toLocaleDateString('en',{weekday:'short'})}}),mx=Math.max(S.daily,...d.map(x=>x.n)),all=Object.values(S.log).reduce((a,x)=>a+x.s,0),strong=Object.values(S.srs).filter(x=>x.b>=3).length;
 return`<div class="stage">${FLAGS}<div class="wrap" style="padding-top:8px;padding-bottom:26px"><h1>You’ve said ${all} phrase${all===1?'':'s'} aloud</h1><p style="margin-top:6px">${Object.keys(S.done).length} of ${LES.length} lessons finished. ${strong} phrase${strong===1?'':'s'} in long-term memory.</p></div></div>
 <div class="wrap"><h2>This week</h2><div class="week">${d.map(x=>`<div><b>${x.n||''}</b><i style="height:${x.n/mx*120}px"></i>${x.w}</div>`).join('')}</div>
 <h2>Settings</h2><label class="f" for="nm">Your first name</label><input type="text" id="nm" maxlength="24" value="${esc(S.name)}"><h3 style="margin:20px 0 8px">Daily goal</h3>${seg('daily',S.daily,[[5,'5'],[10,'10'],[20,'20'],[40,'40']])}
 <h2 style="margin-top:34px">Move to another phone</h2><p class="soft" style="margin:4px 0 12px">Copy your progress here, then paste it into Platícame on the other phone.</p><textarea id="bk" rows="3" aria-label="Progress code" placeholder="Paste a progress code"></textarea><div class="row" style="margin-top:10px"><button class="alt" data-a="copy">Copy my progress</button><button class="alt" data-a="paste">Load pasted code</button></div>
 <h2 style="margin-top:34px">About</h2><p style="margin-top:4px">Platícame is free, open source software under the MIT licence. Speech checking uses your browser’s own recognizer, which may send audio to Google. On iPhone, the app listens by itself and your voice never leaves the phone. It checks whether your words were understood, not your accent.</p>
 <button class="txt" data-a="wipe" style="color:var(--bad);margin-top:14px;padding-left:0">${wipe?'Tap again to erase all progress':'Erase all progress'}</button></div>`}};
let wipe=false;
const book=q=>{const n=norm(q).join(' '),r=LES.flatMap(l=>l.p.map((_,i)=>phrase(l.id+'-'+i))).filter(p=>!n||(norm(p.es).join(' ')+' '+norm(p.en).join(' ')).includes(n));return r.slice(0,n?80:24).map(p=>`<div class="phr"><button data-a="say" data-v="${esc(p.es)}" aria-label="Hear ${esc(p.es)}">${ic('play')}</button><div><p class="es" style="font-size:19px;font-weight:600">${esc(p.es)}</p><p class="small soft">${esc(p.en)}</p></div></div>`).join('')+(!n&&r.length>24?`<p class="soft small" style="padding:14px 0">Search to find any of the ${r.length} phrases.</p>`:'')||'<p class="soft">No phrase matches that.</p>'};

/* ---------- lessons ---------- */
const RK=KEY+'-run';
const keep=()=>{if(run&&run.kind!=='free')try{localStorage.setItem(RK,JSON.stringify({...run,at:Date.now(),tab:view}))}catch(e){}},forget=()=>{try{localStorage.removeItem(RK)}catch(e){}};
function startLesson(id){const l=LES.find(x=>x.id===id),p=i=>id+'-'+i,s=[{t:'tip'}];
 for(let i=0;i<6;i+=2)s.push({t:'say',p:p(i)},{t:'say',p:p(i+1)},{t:'pick',p:p(i+(i/2)%2)},{t:'recall',p:p(i+1-(i/2)%2)});
 const longest=l.p.map((x,i)=>[split(x).es.split(' ').length,i]).sort((a,b)=>b[0]-a[0])[0];if(longest[0]>2)s.splice(9,0,{t:'order',p:p(longest[1])});
 l.chat.forEach((c,i)=>s.push({t:'talk',c:i}));run={kind:'lesson',id,steps:s,i:0,res:[],fb:null};next(0)}
function startReview(){let k=due();if(!k.length)k=shuffle(Object.keys(S.srs).filter(phrase));run={kind:'review',steps:k.slice(0,12).map(p=>({t:'recall',p})),i:0,res:[],fb:null};next(0)}
const target=()=>{const s=run.steps[run.i];if(s.t==='talk'){const c=LES.find(l=>l.id===run.id).chat[s.c];return{...split(c[1]),line:split(c[0])}}return phrase(s.p)};
const autoplay=()=>{const s=run?.steps?.[run.i];if(!s)return;if(['say','pick'].includes(s.t))say(target().es);if(s.t==='talk')say(target().line.es)};
function next(d=1){run.i+=d;run.fb=null;run.pick=null;run.ord=null;run.peek=false;hush();keep();draw();scrollTo(0,0);if(run.i<run.steps.length)autoplay();else finish()}
function finish(){const r=run.res.filter(x=>x.s!=null),avg=r.length?Math.round(r.reduce((a,x)=>a+x.s,0)/r.length*100):100;run.avg=avg;if(run.kind==='lesson')S.done[run.id]=Math.max(avg,S.done[run.id]||0);save();forget();draw();H3.live?.act('wave');say(T().yes[0])}
const top=pct=>`<div class="top"><button data-a="quit" aria-label="Close">${ic('x')}</button><div class="bar" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div></div>`;
const hearRow=(txt,slow=true)=>`<div class="row" style="justify-content:center"><button class="alt row" data-a="say" data-v="${esc(txt)}">Hear it</button>${slow?`<button class="alt" data-a="slow" data-v="${esc(txt)}">Slower</button>`:''}</div>`;
function stepView(){
 if(run.i>=run.steps.length){const bad=[...new Map(run.res.filter(x=>x.s!=null&&x.s<.75).map(x=>[x.es,x])).values()];
  return`<div class="run"><div class="stage">${FLAGS}<div class="wrap c" style="padding-top:0">${avatar(look(T()),340)}<h1>${T().yes[0]}</h1><p style="margin-top:6px">${esc(T().n)} understood ${run.avg}% of what you said, across ${run.res.length} turns.</p></div></div><div class="act">
  ${bad.length?`<h2>Say these once more</h2>${bad.map(x=>`<div class="phr"><button data-a="say" data-v="${esc(x.es)}" aria-label="Hear it">${ic('play')}</button><div><p class="es" style="font-size:19px;font-weight:600">${esc(x.es)}</p><p class="small soft">${esc(x.en)}</p></div></div>`).join('')}`:'<p class="c soft">Every phrase came through clearly. They’ll return in Review so they stick.</p>'}
  <button class="big" data-a="tab" data-v="${run.kind==='review'?'review':'learn'}" style="margin-top:auto">Done</button>${run.kind==='lesson'?`<button class="alt" data-a="again">Repeat this lesson</button>`:''}</div></div>`}
 const s=run.steps[run.i],l=LES.find(x=>x.id===run.id),t=s.t==='tip'?null:target(),f=run.fb,av=avatar(look(T()),300);
 let bub='',act='';
 const cont=(txt='Continue')=>`<button class="big" data-a="next" style="margin-top:auto">${txt}</button>`;
 const result=()=>f.self?`<div class="fb"><b>Good, you said it.</b><p class="es" style="font-size:23px;margin-top:6px">${esc(t.es)}</p></div>${hearRow(t.es)}${cont()}`
  :`<div class="fb ${f.ok?'y':'n'}" aria-live="polite"><b>${f.ok?f.yes:f.s>=.4?'Almost. Check the red words.':'Not quite. Listen once more.'}</b><p class="soft small" style="margin-top:4px">I heard: “${esc(f.heard)}”</p></div>${hearRow(t.es)}<div style="margin-top:auto;display:grid;gap:10px">${f.ok?'':'<button class="big" data-a="retry">Try again</button>'}<button class="${f.ok?'big':'alt'}" data-a="next">Continue</button></div>`;
 const painted=()=>f&&!f.self?paint(t.key,t.es,f.hit):esc(t.es);
 if(s.t==='tip'){bub=`<p class="es">${esc(l.t)}</p><p style="margin-top:8px;text-align:left">${esc(R(l.tip))}</p>${l.note?`<p style="margin-top:8px;text-align:left">${esc(R(l.note))}</p>`:''}`;act=cont('Start speaking')}
 if(s.t==='say'){bub=`<p class="es">${painted()}</p><p class="soft">${esc(t.en)}</p>`;act=f?result():`<p class="c"><b>Listen, then repeat</b></p>${hearRow(t.es)}${micBox()}`}
 if(s.t==='recall'){bub=f||run.peek?`<p class="es">${painted()}</p><p class="soft">${esc(t.en)}</p>`:`<p class="soft">Say it in Spanish</p><p class="es">${esc(t.en)}</p>`;act=f?result():`${OWN&&!S.ear?micBox():micBox('Tap, then say it from memory')}<button class="txt" data-a="peek">${run.peek?'Hear it again':'Show me'}</button>`}
 if(s.t==='talk'){bub=`<p class="es">${esc(t.line.es)}</p><p class="soft">${esc(t.line.en)}</p>`;act=f?`<p class="es c" style="font-size:24px">${f.self?'':painted().replaceAll('w y','w').replaceAll('w n"','w" style="text-decoration:underline wavy var(--bad)"')}</p>${result()}`:`<div class="c"><p class="soft">Your turn. Answer:</p><p class="es" style="font-size:22px;font-weight:600">${run.peek?esc(t.es):'“'+esc(t.en)+'”'}</p></div>${micBox()}<div class="row" style="justify-content:center"><button class="txt" data-a="peek">${run.peek?'Hear it':'Show me in Spanish'}</button><button class="txt" data-a="say" data-v="${esc(t.line.es)}">Hear the question</button></div>`}
 if(s.t==='pick'){run.opts||={};const o=run.opts[run.i]||=shuffle([t.en,...shuffle(l.p.map(x=>split(x).en).filter(x=>x!==t.en)).slice(0,2)]);bub=`<p class="soft">What does this mean?</p><p class="es">${run.pick!=null?esc(t.es):'Listen…'}</p>`;act=hearRow(t.es)+`<div style="display:grid;gap:10px">${o.map((x,i)=>`<button class="opt ${run.pick==null?'':x===t.en?'y':i===run.pick?'n':''}" data-a="opt" data-v="${i}" ${run.pick!=null?'disabled':''}>${esc(x)}</button>`).join('')}</div>${run.pick!=null?cont():''}`}
 if(s.t==='order'){const w=t.es.split(' ');run.ord||={mix:shuffle(w.map((_,i)=>i)),got:[]};const g=run.ord.got,full=g.length===w.length,ok=full&&g.map(i=>w[i]).join(' ')===w.join(' ');bub=`<p class="soft">Build the sentence, then say it</p><p class="es">${f?painted():esc(t.en)}</p>`;
  act=f?result():`<div class="pad">${g.map(i=>`<button class="chip" data-a="unchip" data-v="${i}">${esc(w[i])}</button>`).join('')}</div><div class="row">${run.ord.mix.filter(i=>!g.includes(i)).map(i=>`<button class="chip" data-a="chip" data-v="${i}">${esc(w[i])}</button>`).join('')}</div>${ok?`<p class="c"><b>That’s it. Now say it.</b></p>${micBox()}`:full?'<p class="c soft">Not in that order yet. Tap a word to take it back.</p>':''}`;if(!ok)onHeard=null}
 if(!f&&['say','recall','talk','order'].includes(s.t))onHeard=heard;
 return`<div class="run"><div class="stage">${top(run.i/run.steps.length*100)}<div class="wrap" style="padding-top:0;padding-bottom:0">${av}<div class="bubble">${bub}</div></div></div><div class="act">${act}</div></div>`}
function heard(r){const s=run.steps[run.i],t=target();
 if(r.self){run.fb={self:true};run.res.push({es:t.es,en:t.en,s:null});bump(false);if(s.p)grade(s.p,!run.peek)}
 else{const b=judge(t.key,r),ok=b.score>=.75;run.fb={...b,s:b.score,ok,yes:T().yes[Math.random()*3|0]};run.res=run.res.filter(x=>!(x.at===run.i));run.res.push({es:t.es,en:t.en,s:b.score,at:run.i});bump(ok);if(s.p)grade(s.p,ok&&!run.peek)}
 keep();draw();H3.live?.act(run.fb.self||run.fb.ok?(Math.random()<.6?'yes':'tip'):'hmm');if(run.fb.self||!run.fb.ok)say(t.es,{slow:.85})}

/* ---------- conversations ---------- */
let sample=null;
function startScene(k){run={kind:'scene',k,i:0,msgs:[],res:[],hints:true};tutorTurn()}
const scene=()=>SCENES.find(c=>c.k===run.k);
function tutorTurn(){const c=scene(),t=c.turns[run.i];if(t){const m=split(t[0]);run.msgs.push({who:'t',es:m.es,en:m.en});keep();draw();say(m.es)}else{const r=run.res.filter(x=>x!=null);S.scenes[run.k]=r.length?Math.round(r.reduce((a,b)=>a+b,0)/r.length*100):100;run.over=true;save();forget();draw();say(T().yes[0])}}
function sceneHeard(r){const o=scene().turns[run.i][1].map(x=>split(x)),said=r.alts?.[0]||'';let hit=null;
 if(r.self){hit={...o[0],s:null};}else{const b=o.map((x,i)=>({x,b:judge(x.key,r,i)})).sort((a,b)=>b.b.score-a.b.score)[0];if(b.b.score>=.6)hit={...b.x,s:b.b.score};else{bump(false);run.miss=said;draw();return say(b.x.es,{slow:.85})}}
 bump(hit.s==null?false:hit.s>=.75);H3.live?.act('yes');run.miss=null;run.res.push(hit.s);const fix=hit.s!=null&&hit.s<.99?hit.es:'';run.msgs.push({who:'u',es:r.self?hit.es:said,fix,en:hit.en});run.i++;draw();setTimeout(()=>run?.kind==='scene'&&tutorTurn(),500)}
function startFree(topic){run={kind:'free',topic,msgs:[],turns:0};askClaude()}
async function askClaude(){const me=run,t=T();run.busy=true;run.err='';draw();
 const lvl=Object.keys(S.done).length,sys=`You are ${t.n}, a Spanish instructor from ${t.from} (${t.about.toLowerCase()}) talking aloud with ${name()}, a learner who has finished ${lvl} of ${LES.length} beginner lessons. Topic: ${run.topic}. ${S.region==='es'?'Use the Spanish of Spain: its vocabulary, vosotros for groups of friends, and the present perfect for today. Never use Latin American words.':'Use Latin American Spanish, with ustedes for groups. Never use vosotros.'} Keep each reply to one or two short sentences a learner at that level can follow, always end with one easy question, and stay in character. The learner's lines come from speech recognition, so ignore punctuation, capitals and accents. If the learner writes English or mixes it in, put the natural Spanish for what they meant in "fix". If their Spanish has a real mistake, put the corrected sentence in "fix" and a short plain-English reason in "why". Otherwise leave both empty.
Reply with JSON only: {"es": your spoken Spanish, "en": its English, "fix": "", "why": "", "ideas": [two short Spanish replies the learner could say next, each "Spanish|English"]}`;
 const hist=me.msgs.slice(-14).map(m=>(m.who==='t'?'INSTRUCTOR: ':'LEARNER: ')+m.es).join('\n');
 try{const j=await sample.json(sys+'\n\nConversation so far:\n'+(hist||'(none yet: greet the learner and open the topic)')+'\n\nWrite the instructor’s next turn.');if(run!==me)return;
  const u=me.msgs[me.msgs.length-1];if(u?.who==='u'&&j.fix){u.fix=String(j.fix);u.why=String(j.why||'')}
  me.msgs.push({who:'t',es:String(j.es||''),en:String(j.en||'')});me.ideas=(Array.isArray(j.ideas)?j.ideas:[]).slice(0,2).map(String);me.busy=false;draw();say(String(j.es||''))}
 catch(e){if(run!==me)return;me.busy=false;me.err=e?.code==='not_granted'?'Open conversation needs your permission to use Claude. The role-plays work without it.':e?.code==='rate_limited'?'You’ve hit your Claude limit for now. The role-plays still work.':'That reply didn’t arrive. Check your connection.';draw()}}
function freeHeard(r){if(r.self)return toast('Say or type your answer so your instructor can reply.');run.msgs.push({who:'u',es:r.alts[0]});run.turns++;run.ideas=null;bump(true);askClaude()}
function chatView(){const sc=run.kind==='scene',c=sc?scene():null,pct=sc?Math.min(100,run.i/c.turns.length*100):Math.min(100,run.turns*10);
 const ideas=sc&&!run.over?c.turns[run.i]?.[1].map(x=>split(x)):(run.ideas||[]).map(x=>{const[a,b]=x.split('|');return{es:a,en:b||''}});
 const waiting=run.busy||(sc&&!run.over&&run.msgs.at(-1)?.who==='u');if(!waiting&&!run.over&&!run.err)onHeard=sc?sceneHeard:freeHeard;
 return`<div class="run"><div class="stage" style="padding-bottom:0">${top(pct)}<div class="wrap" style="padding:0 18px;display:flex;align-items:end;gap:14px">${avatar(look(T()),124).replace('margin','')}<div style="flex:1;padding-bottom:14px"><h2>${esc(sc?c.t:run.topic)}</h2><p class="small">${esc(sc?c.en:'With '+T().n)}</p></div></div></div>
 <div class="act" id="log">${run.msgs.map(m=>m.who==='t'?`<div class="msg t"><p class="es">${esc(m.es)}</p>${m.show?`<p class="small soft">${esc(m.en)}</p>`:''}<button data-a="say" data-v="${esc(m.es)}">Hear it</button><button data-a="tr" data-v="${run.msgs.indexOf(m)}">${m.show?'Hide English':'English'}</button></div>`:`<div class="msg u"><p class="es">${esc(m.es)}</p>${m.fix?`<div class="fix"><b>Better:</b> ${esc(m.fix)}${m.why?`<br>${esc(m.why)}`:''}</div>`:''}</div>`).join('')}
 ${run.busy?`<p class="soft" aria-live="polite">${esc(T().n)} is thinking…</p>`:''}${run.err?`<div class="fb n"><b>${esc(run.err)}</b></div><button class="alt" data-a="refree">Try again</button>`:''}
 ${run.over?`<div class="fb y"><b>${T().yes[1]} You held a whole conversation in Spanish.</b><p style="margin-top:4px">${esc(T().n)} understood ${S.scenes[run.k]}% of your words.</p></div><button class="big" data-a="tab" data-v="talk">Done</button><button class="alt" data-a="scene" data-v="${run.k}">Do it again</button>`:''}
 ${onHeard?`<div style="margin-top:auto">${run.miss!=null&&sc?`<p class="c" style="margin-bottom:10px">I heard “${esc(run.miss)}”. Try one of these:</p>`:''}${ideas?.length?`<div style="display:grid;gap:8px;margin-bottom:12px">${ideas.map(x=>`<button class="opt" data-a="say" data-v="${esc(x.es)}"><span class="es" style="font-size:18px;font-weight:600">${esc(x.es)}</span><br><span class="small soft">${esc(x.en)}</span></button>`).join('')}</div>`:''}${OWN&&!S.ear?micBox():micBox(sc?'Tap, then say one of these':'Tap and say anything')}</div>`:''}</div></div>`}

/* ---------- actions ---------- */
const setLook=f=>{const t=T(),l=JSON.parse(JSON.stringify(look(t)));f(l);S.looks[t.k]=l;save();const y=scrollY;draw();scrollTo(0,y)};
const A={
 tab:v=>go(v),lesson:startLesson,scene:startScene,free:startFree,review:startReview,refree:()=>askClaude(),
 start(){S.on=true;save();startLesson('0-0')},
 tutor(v){S.tutor=v;save();const y=scrollY;draw();scrollTo(0,y);const t=T();say(`Hola, soy ${t.n}. ${split(t.hi).es}`)},
 region(v){if(v===S.region)return;S.region=v;if(inSpain(T())!==(v==='es'))S.tutor=v==='es'?'carmen':'lucia';save();const y=scrollY;draw();scrollTo(0,y)},
 hear(){const t=T();say(`Hola, ${name()}. Soy ${t.n}. ${split(t.hi).es}`)},
 daily(v){S.daily=+v;save();const y=scrollY;draw();scrollTo(0,y)},
 say:v=>say(v),slow:v=>say(v,{slow:.65}),mic:doMic,typeon(){typing=true;draw();$('#typed')?.focus()},typeoff(){typing=false;draw()},
 self(){onHeard?.({self:true})},next:()=>next(),retry(){run.fb=null;draw();say(target().es)},again:()=>startLesson(run.id),
 peek(){run.peek=true;draw();say(target().es)},opt(v){const o=run.opts[run.i];run.pick=+v;const ok=o[+v]===target().en;if(!ok)grade(run.steps[run.i].p,false);keep();draw()},
 chip(v){run.ord.got.push(+v);const w=target().es.split(' ');draw();if(run.ord.got.length===w.length&&run.ord.got.map(i=>w[i]).join(' ')===w.join(' '))say(target().es)},unchip(v){run.ord.got=run.ord.got.filter(i=>i!==+v);draw()},
 tr(v){const m=run.msgs[v];m.show=!m.show;const y=scrollY;draw();scrollTo(0,y)},
 quit(){finishNow?.();go(run.kind==='lesson'?'learn':run.kind==='review'?'review':'talk')},
 style:v=>setLook(l=>l.style=v),look:(v,b)=>setLook(l=>l[b.dataset.k]=+v),extra:v=>setLook(l=>l.x=l.x.includes(v)?l.x.filter(x=>x!==v):[...l.x,v]),
 unlook(){delete S.looks[S.tutor];delete S.voice[S.tutor];save();draw()},
 async copy(){const c=btoa(unescape(encodeURIComponent(JSON.stringify(S))));$('#bk').value=c;try{await navigator.clipboard.writeText(c);toast('Copied')}catch(e){$('#bk').select();toast('Select the code and copy it')}},
 paste(){try{const o=JSON.parse(decodeURIComponent(escape(atob($('#bk').value.trim()))));if(o.v!==1||typeof o.done!=='object')throw 0;S=merge(S,adopt(o));S.on=true;save();draw();toast('Progress loaded')}catch(e){toast('That code isn’t complete. Copy it again.')}},
 wipe(){if(!wipe){wipe=true;const y=scrollY;draw();scrollTo(0,y);setTimeout(()=>{wipe=false},5000);return}wipe=false;S=fresh();save();forget();view='learn';draw();scrollTo(0,0)}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a]?.(b.dataset.v,b)});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.dataset.f==='typed'){const v=$('#typed').value.trim();if(v)onHeard?.({alts:[v]})}});
document.addEventListener('input',e=>{const t=e.target,v=()=>S.voice[S.tutor]||(S.voice[S.tutor]={});if(t.id==='nm'){S.name=t.value.trim();save()}if(t.id==='typed'&&run&&onHeard){clearTimeout(window._ty);const v=t.value.trim(),k=run.kind==='scene'?scene().turns[run.i][1].map(x=>split(x).key):run.kind==='free'?[]:[target().key];if(v&&k.some(x=>best(x,[v]).score===1))window._ty=setTimeout(()=>onHeard?.({alts:[v]}),650)}if(t.id==='q')$('#book').innerHTML=book(t.value);if(t.id==='vrate'){v().rate=+t.value;save()}if(t.id==='vpitch'){v().pitch=+t.value;save()}if(t.id==='vsel'){v().uri=t.value;save()}});
document.addEventListener('change',e=>{if(['vsel','vrate','vpitch'].includes(e.target.id))A.hear()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();if(!IOS)finishNow?.()}});

/* ---------- start ---------- */
try{const r=JSON.parse(localStorage.getItem(RK));if(S.on&&r&&Date.now()-r.at<9e5&&(r.kind==='scene'||r.steps?.length>r.i)){run=r;view=r.tab||'learn'}}catch(e){}
draw();
const quiet=()=>{if(!run&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)){const y=scrollY;draw();scrollTo(0,y)}};
if(IN_CLAUDE){const born=S.updated;
 claude.use('tts').then(t=>{tts=t;quiet()}).catch(()=>{});
 claude.use('sample').then(s=>{sample=s;quiet()}).catch(()=>{});
 (async()=>{try{const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]),id=await user?.id();if(!db||!id)return;const ref=db.doc('data/users/'+id+'/state'),s=await ref.get();if(!s.exists&&s.metadata?.fromCache)return;
  if(s.exists){const o=JSON.parse(s.data().json);S=born?merge(S,adopt(o)):merge({...S,updated:0},adopt(o))}
  cloud=ref;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(S.updated>0)save();quiet()}catch(e){}})()}
else if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
window.redraw3d=()=>{if(!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)&&!finishNow){const y=scrollY;draw();scrollTo(0,y)}else setTimeout(window.redraw3d,1500)};start3d();
addEventListener('resize',()=>{if(H3.live)mount3d()});
if(OWN&&S.ear)ownEar.load().catch(()=>{});
window.__p={LES,split,SCENES,align,best,get S(){return S},get run(){return run}};
}
