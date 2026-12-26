// On-device speech recognition: Whisper (MIT) through Transformers.js (Apache 2.0).
// Runs in a worker on the phone's processor. Audio never leaves the device.
import {pipeline,env,Tensor} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/dist/transformers.min.js';
env.allowLocalModels=false;
try{env.backends.onnx.wasm.numThreads=1}catch(e){}
let asr=null,name='';
const files={};let lastP=-1;
async function load(model){if(asr&&name===model)return;if(asr){try{await asr.dispose()}catch(e){}asr=null}name=model;
 asr=await pipeline('automatic-speech-recognition',model,{device:'wasm',dtype:'q8',progress_callback:p=>{if(p.total&&p.file)files[p.file]=[p.loaded||0,p.total];const v=Object.values(files),t=v.reduce((a,x)=>a+x[1],0),d=v.reduce((a,x)=>a+x[0],0),pc=t>2e7?Math.floor(d/t*100):0;if(pc!==lastP){lastP=pc;postMessage({t:'progress',pc,mb:Math.round(t/1e6)})}}})}
/* How well does the sound fit a phrase we expect? For each word: how much likelier the audio makes it than silence does. */
let quietEnc=null,quietFor='';
const EOT=50257,START=()=>{const g=asr.model.generation_config;return[50258,g.lang_to_id?.['<|es|>']??50262,g.task_to_id?.transcribe??50359,g.no_timestamps_token_id??50363]};
async function encode(pcm){const f=await asr.processor(pcm),o=await asr.model.sessions.model.run({input_features:f.input_features.ort_tensor});return new Tensor(o.last_hidden_state)}
async function decode(enc,ids){const o=await asr.model({encoder_outputs:enc,decoder_input_ids:new Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length])});return{d:o.logits.data,V:o.logits.dims[2]}}
const lp=(d,o,V,id)=>{let m=-1e9;for(let k=0;k<V;k++)if(d[o+k]>m)m=d[o+k];let z=0;for(let k=0;k<V;k++)z+=Math.exp(d[o+k]-m);return d[o+id]-m-Math.log(z)};
async function greedy(enc){const st=START(),ids=[...st];for(let n=0;n<18;n++){const{d,V}=await decode(enc,ids),o=(ids.length-1)*V;let b=EOT,m=-1e9;for(let k=0;k<=EOT;k++){if(n===0&&(k===EOT||k===220))continue;if(d[o+k]>m){m=d[o+k];b=k}}if(b===EOT)break;ids.push(b)}return asr.tokenizer.decode(ids.slice(st.length),{skip_special_tokens:true}).trim()}
async function fit(enc,phrase){const st=START(),ids=[...st],own=[],words=phrase.replace(/[¿?¡!.,…]/g,' ').trim().split(/\s+/);words.forEach((w,i)=>{for(const t of asr.tokenizer.encode(' '+w,{add_special_tokens:false})){ids.push(t);own.push(i)}});
 const A=await decode(enc,ids),B=await decode(quietEnc,ids),r=words.map(()=>[0,0,0]);own.forEach((w,i)=>{const o=(st.length-1+i)*A.V,id=ids[st.length+i],a=lp(A.d,o,A.V,id),b=lp(B.d,o,B.V,id);r[w][0]+=a;r[w][1]+=b;r[w][2]++});return words.map((w,i)=>({w,a:r[i][0],q:r[i][1],n:r[i][2]}))}
async function hear(pcm,phrases){if(quietFor!==name){quietEnc=await encode(new Float32Array(16000));quietFor=name}const enc=await encode(pcm),fits=[];for(const p of phrases||[])fits.push(await fit(enc,p));const ok=fits.findIndex(f=>f.filter(x=>(x.a-x.q)/x.n>=.9||(x.a/x.n>-.35&&x.a-x.q>-.3)).length/f.length>=.99);return{fits,text:ok>=0?phrases[ok]:await greedy(enc)}}
let chain=Promise.resolve();
onmessage=({data:m})=>{chain=chain.then(async()=>{try{
 if(m.t==='load'){await load(m.model);postMessage({t:'ready'})}
 if(m.t==='hear'){const t0=performance.now(),o=await hear(m.pcm,m.phrases);postMessage({t:'text',id:m.id,text:o.text,fits:o.fits,ms:Math.round(performance.now()-t0)})}
}catch(e){postMessage({t:'error',id:m.id,stage:m.t,message:String(e&&e.message||e)})}})};
