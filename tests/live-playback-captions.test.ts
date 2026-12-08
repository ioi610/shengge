import test from 'node:test';
import assert from 'node:assert/strict';
import {LivePlaybackCaptions} from '../src/captions/live-playback-captions';
import {BackgroundCaptions} from '../src/captions/background-captions';

const tick=()=>new Promise(resolve=>setTimeout(resolve,0));

test('captures during model startup and drains slow recognition and the final partial window in order',async t=>{
 let prepare!:()=>void,finish!:()=>void,receive!:(e:{data:{message:string;data:ArrayBuffer}})=>void;
 const startup=new Promise<void>(resolve=>{prepare=resolve;});
 const first=new Promise<void>(resolve=>{finish=resolve;});
 const stub=(key:string,value:unknown)=>{
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true});
  t.after(()=>{if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);});
 };
 stub('chrome',{runtime:{getURL:(s:string)=>s,sendMessage:async()=>{await startup;return {ok:true,data:{streaming:true}};}}});
 stub('AudioContext',class{
  audioWorklet={addModule:async()=>{}};resume=async()=>{};close=async()=>{};
  createMediaStreamSource(){return {connect(){}};}
 });
 stub('AudioWorkletNode',class{
  port={set onmessage(handler:typeof receive){receive=handler;},close(){}};connect(){}disconnect(){}
 });
 const samples:number[]=[];
 t.mock.method(BackgroundCaptions.prototype,'transcribe',async(pcm:Float32Array)=>{
  const initial=samples.length===0;
  for(let i=0;i<pcm.length;i+=1600)samples.push(pcm[i]);
  if(initial)await first;
  return {segments:[]};
 });
 const video=Object.assign(new EventTarget(),{currentTime:0,playbackRate:1,readyState:4,paused:false,
  captureStream:()=>({getAudioTracks:()=>[{}],getVideoTracks:()=>[],getTracks:()=>[]})});
 const reader=new LivePlaybackCaptions(video as unknown as HTMLVideoElement,()=>undefined);
 t.after(()=>reader.dispose());await tick();
 const feed=(i:number)=>{video.currentTime=i/10;receive({data:{message:'AUDIO_FRAME',data:new Float32Array(1600).fill(i).buffer}});};
 for(let i=1;i<=43;i++)feed(i);
 prepare();await tick();
 for(let i=44;i<=278;i++)feed(i);
 video.paused=true;video.dispatchEvent(new Event('pause'));finish();await tick();
 assert.deepEqual([...new Set(samples)],Array.from({length:278},(_,i)=>i+1));
});

async function captureFixture(t:import('node:test').TestContext,transcribe:(pcm:Float32Array)=>Promise<any>){
 let receive!:(e:{data:{message:string;data:ArrayBuffer}})=>void;
 for(const [key,value] of Object.entries({
  chrome:{runtime:{getURL:(s:string)=>s,sendMessage:async()=>({ok:true,data:{streaming:true}})}},
  AudioContext:class{audioWorklet={addModule:async()=>{}};resume=async()=>{};close=async()=>{};createMediaStreamSource(){return {connect(){}};}},
  AudioWorkletNode:class{port={set onmessage(handler:typeof receive){receive=handler;},close(){}};connect(){}disconnect(){}}
 })){
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,key);Object.defineProperty(globalThis,key,{value,configurable:true});
  t.after(()=>{if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);});
 }
 t.mock.method(BackgroundCaptions.prototype,'transcribe',transcribe);
 const video=Object.assign(new EventTarget(),{currentTime:0,playbackRate:1,readyState:4,paused:false,captureStream:()=>({getAudioTracks:()=>[{}],getVideoTracks:()=>[],getTracks:()=>[]})});
 const reader=new LivePlaybackCaptions(video as unknown as HTMLVideoElement,()=>undefined);t.after(()=>reader.dispose());await tick();
 return {reader,video,feed(value:number){video.currentTime+=.1;receive({data:{message:'AUDIO_FRAME',data:new Float32Array(1600).fill(value).buffer}});}};
}

test('a slow pending caption never expands the next capture window to sixteen seconds',async t=>{
 let release!:()=>void;const gate=new Promise<void>(r=>release=r),sizes:number[]=[];
 const f=await captureFixture(t,async pcm=>{sizes.push(pcm.length/16000);if(sizes.length===1)await gate;return {segments:[]};});
 for(let i=0;i<125;i++)f.feed(.1);f.video.paused=true;f.video.dispatchEvent(new Event('pause'));
 release();await tick();assert(sizes.length>=4);assert(Math.max(...sizes)<=4,JSON.stringify(sizes));
});

test('a quiet closing margin submits a short utterance early without trimming its beginning or tail',async t=>{
 const jobs:Float32Array[]=[];const f=await captureFixture(t,async pcm=>{jobs.push(pcm);return {segments:[]};});
 for(let i=0;i<15;i++)f.feed(.1);assert.equal(jobs.length,0);
 for(let i=0;i<3;i++)f.feed(0);await tick();
 assert.equal(jobs.length,1);assert.equal(jobs[0].length,18*1600);
 assert.equal(jobs[0][0],Math.fround(.1));assert.equal(jobs[0].at(-1),0);
});

test('covered subtitle intervals suspend capture but preserve a pending earlier caption',async t=>{
 let release!:(r:any)=>void;const pending=new Promise<any>(r=>release=r);let calls=0;
 const f=await captureFixture(t,async()=>{calls++;return pending;});
 for(let i=0;i<40;i++)f.feed(.1);f.reader.setCapturing(false);
 for(let i=0;i<40;i++)f.feed(.2);
 release({language:'en',segments:[{startMs:0,endMs:1000,text:'Still here.',confidence:.9}]});await tick();
 assert.equal(calls,1);assert.equal(f.reader.hasLines,true);assert.equal(f.reader.text(),'Still here.');
});

test('invalid word alignment does not publish an invented tail; a following valid short line survives',async t=>{
 const f=await captureFixture(t,async()=>({language:'en',segments:[
  {startMs:0,endMs:500,text:'invented ending',confidence:.95,timing:'aligned',words:[{startMs:500,endMs:500,text:'invented ending'}]},
  {startMs:500,endMs:1000,text:'Yes.',confidence:.85,timing:'aligned',words:[{startMs:500,endMs:1000,text:'Yes.'}]}
 ]}));
 for(let i=0;i<40;i++)f.feed(.1);await tick();assert.equal(f.reader.text(),'Yes.');
});
