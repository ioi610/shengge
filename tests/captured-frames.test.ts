import test from 'node:test';
import assert from 'node:assert/strict';
import {CapturedFrames} from '../src/recognition/captured-frames';

test('burst delivery preserves the duration of a short utterance on the PCM clock',async()=>{
 let media=1000;const seen:number[]=[];
 const q=new CapturedFrames(()=>true,()=>media,async(_f,_o,time)=>{seen.push(time);},()=>media,()=>true,()=>1);
 await q.push(new Float32Array(512));
 // The main thread was occupied for 320 ms; ten queued worklet messages
 // arrive almost together, though they contain ten distinct audio frames.
 for(let i=0;i<10;i++){media=1320+i*.5;await q.push(new Float32Array(512));}
 assert(seen[1]<1033);assert(seen.at(-1)!-seen[1]>280);
 assert(seen.at(-1)!>=1320&&seen.at(-1)!<1326);
});

test('PCM clock resets for pause, new search, speed changes and large seeks',async()=>{
 let media=1000,accept=true,owner=1,rate=1;const seen:number[]=[];
 const q=new CapturedFrames(()=>owner,()=>media,async(_f,_o,time)=>{seen.push(time);},()=>media,()=>accept,()=>rate);
 const push=()=>q.push(new Float32Array(512));
 await push();accept=false;media=1500;await push();accept=true;await push();
 owner=2;media=1600;await push();rate=2;media=1700;await push();media=1764;await push();
 media=10000;await push();media=2000;await push();
 assert.deepEqual(seen,[1000,1500,1600,1700,1764,10000,2000]);
});
test('slow inference keeps ingress timestamps and never overlaps recurrent VAD calls',async()=>{
 let clock=1000,release!:()=>void,active=0;const results:number[]=[];const owner={};
 const queue=new CapturedFrames(()=>owner,()=>clock,async(_frame,_owner,time)=>{
  assert.equal(active++,0);if(time===1000)await new Promise<void>(r=>release=r);results.push(time);active--;
 });
 const a=queue.push(new Float32Array(512));await new Promise(r=>setImmediate(r));clock=1032;const b=queue.push(new Float32Array(512));clock=2300;release();await Promise.all([a,b]);
 assert.deepEqual(results,[1000,1032]);
});
test('queued frames from a stopped search do not enter the next recognition session',async()=>{
 let owner:object|undefined={},release!:()=>void;const times:number[]=[];let clock=1000;
 const queue=new CapturedFrames(()=>owner,()=>clock,async(_frame,_owner,time)=>{if(time===1000)await new Promise<void>(r=>release=r);times.push(time);});
 const a=queue.push(new Float32Array(512));await new Promise(r=>setImmediate(r));clock=1032;const b=queue.push(new Float32Array(512));owner={};clock=5000;const c=queue.push(new Float32Array(512));release();await Promise.all([a,b,c]);assert.deepEqual(times,[1000,5000]);
});

test('closing admission preserves already captured in-flight and queued PCM for the same owner',async()=>{
 const owner={};let accepting=true,clock=1000,release!:()=>void;
 const seen:number[]=[];
 const queue=new CapturedFrames(()=>owner,()=>clock,async(_frame,_owner,time)=>{if(time===1000)await new Promise<void>(resolve=>{release=resolve;});seen.push(time);},()=>clock,()=>accepting);
 const first=queue.push(new Float32Array(512));await new Promise<void>(r=>setImmediate(r));
 clock=1032;const queued=queue.push(new Float32Array(512));
 accepting=false;clock=1064;await queue.push(new Float32Array(512));
 release();await Promise.all([first,queued,queue.drain()]);
 assert.deepEqual(seen,[1000,1032],'only PCM already accepted before the hold is drained');
 accepting=true;clock=1096;await queue.push(new Float32Array(512));assert.deepEqual(seen,[1000,1032,1096]);
});

test('revoking an owner still discards its queued PCM even when admission is separately closed',async()=>{
 let owner:object|undefined={},accepting=true,clock=1000,release!:()=>void;const seen:number[]=[];
 const queue=new CapturedFrames(()=>owner,()=>clock,async(_frame,_owner,time)=>{if(time===1000)await new Promise<void>(resolve=>{release=resolve;});seen.push(time);},()=>clock,()=>accepting);
 const first=queue.push(new Float32Array(512));await new Promise<void>(r=>setImmediate(r));clock=1032;const queued=queue.push(new Float32Array(512));
 accepting=false;owner=undefined;release();await Promise.all([first,queued,queue.drain()]);assert.deepEqual(seen,[1000]);
});
