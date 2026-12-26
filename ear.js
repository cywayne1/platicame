// On-device speech recognition: Whisper (MIT) through Transformers.js (Apache 2.0).
// Runs in a worker on the phone's processor. Audio never leaves the device.
import {pipeline,env} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/dist/transformers.min.js';
env.allowLocalModels=false;
try{env.backends.onnx.wasm.numThreads=1}catch(e){}
let asr=null,name='';
const files={};let lastP=-1;
async function load(model){if(asr&&name===model)return;if(asr){try{await asr.dispose()}catch(e){}asr=null}name=model;
 asr=await pipeline('automatic-speech-recognition',model,{device:'wasm',dtype:'q8',progress_callback:p=>{if(p.total&&p.file)files[p.file]=[p.loaded||0,p.total];const v=Object.values(files),t=v.reduce((a,x)=>a+x[1],0),d=v.reduce((a,x)=>a+x[0],0),pc=t>2e7?Math.floor(d/t*100):0;if(pc!==lastP){lastP=pc;postMessage({t:'progress',pc,mb:Math.round(t/1e6)})}}})}
let chain=Promise.resolve();
onmessage=({data:m})=>{chain=chain.then(async()=>{try{
 if(m.t==='load'){await load(m.model);postMessage({t:'ready'})}
 if(m.t==='hear'){const t0=performance.now(),o=await asr(m.pcm,{language:'spanish',task:'transcribe',max_new_tokens:48});postMessage({t:'text',id:m.id,text:o.text||'',ms:Math.round(performance.now()-t0)})}
}catch(e){postMessage({t:'error',id:m.id,stage:m.t,message:String(e&&e.message||e)})}})};
