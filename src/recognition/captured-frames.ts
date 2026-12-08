/** Stamp PCM at ingress, before async inference. Recurrent VAD state must be
 * advanced in capture order, and queued work from an old search is discarded. */
export class CapturedFrames<T> {
 private tail:Promise<void>=Promise.resolve();
 private pcmClock?:{owner:T;time:number;rate:number};
 constructor(private current:()=>T|undefined,private position:()=>number,private process:(frame:Float32Array,owner:T,time:number,wall:number)=>Promise<void>,private clock:()=>number=()=>performance.now(),private canAccept:()=>boolean=()=>true,private playbackRate?:()=>number){}
 push(frame:Float32Array){
  // A temporary playback hold stops new PCM without revoking the owner of
  // audio already captured before that hold. Session cancellation still
  // changes current(), so queued work cannot cross into another search.
  if(!this.canAccept()){this.pcmClock=undefined;return Promise.resolve();}
  const owner=this.current(),observed=this.position(),wall=this.clock();if(owner===undefined){this.pcmClock=undefined;return Promise.resolve();}
  let time=observed;
  if(this.playbackRate){
   const rate=this.playbackRate(),prior=this.pcmClock;
   // Worklet messages can arrive in a burst after OCR blocks the main thread.
   // Their PCM still spans 32 ms per frame. Do not squeeze that audio into
   // the few milliseconds taken to deliver the queued messages.
   if(prior?.owner===owner&&prior.rate===rate){
    const expected=prior.time+frame.length/16*rate;
    const drift=observed-expected;
    // Large jumps remain visible to seek/discontinuity recovery. Small clock
    // drift is corrected gradually, rather than distorting a short sentence.
    if(Math.abs(drift)<1500)time=expected+Math.max(-.5,Math.min(.5,drift));
   }
   this.pcmClock={owner,time,rate};
  }
  const task=this.tail.then(async()=>{if(this.current()===owner)await this.process(frame,owner,time,wall);});
  this.tail=task.catch(()=>{});return task;
 }
 /** Revoke the current owner before draining. An inference already in flight
  * can still update recurrent model state after its callback is discarded. */
 drain(){return this.tail;}
}
