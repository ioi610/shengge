import test from 'node:test';import assert from 'node:assert/strict';
import {afterPractice,promptEnd} from '../src/practice/training-flow';import {createClip} from '../src/core/domain';
function clip(){const c=createClip({videoKey:'local:test',url:'local:test',title:'real-video flow',durationMs:10000,segments:[{id:'a',revision:1,startMs:0,endMs:1000,source:'asr'},{id:'b',revision:1,startMs:1500,endMs:2500,source:'asr'}]});for(const p of Object.values(c.progress)){p.count=p.target;p.reason='target';}return c;}
test('finish discovery before entering questions, then enter cue when all repetitions complete',()=>{const c=clip();assert.equal(afterPractice(c,'listen','PRACTICE_DONE',true),'discover');assert.equal(afterPractice(c,'listen','PRACTICE_DONE',false),'cue');});
test('pause, final shadow gap, failed save, partial practice and difficult subset never auto-advance stage',()=>{const c=clip();for(const state of ['READY','PAUSED','GAP','ERROR','COMMITTING'] as const)assert.equal(afterPractice(c,'shadow',state,false),undefined);assert.equal(afterPractice(c,'listen','PRACTICE_DONE',false,true),undefined);delete c.progress.a.reason;assert.equal(afterPractice(c,'listen','PRACTICE_DONE',false),undefined);});
test('manual next policy stays manual, one sentence and overlaps finish without replay or impossible questions',()=>{const c=clip();c.settings.nextPolicy='manual';assert.equal(afterPractice(c,'listen','PRACTICE_DONE',false),undefined);c.settings.nextPolicy='auto';c.segments[1].startMs=900;assert.equal(afterPractice(c,'listen','PRACTICE_DONE',false),undefined);c.segments.pop();assert.equal(afterPractice(c,'listen','PRACTICE_DONE',false),undefined);});
test('real prompt stops before adjacent target; a spacious pause preserves the complete prompt',()=>{assert.equal(promptEnd(1000,3000,3000,true),2750);assert.equal(promptEnd(1000,3000,4000,true),3000);assert.equal(promptEnd(1000,3000,3000,false),3000);assert.throws(()=>promptEnd(1000,1100,1100,true));});

test('explicit video stage completion does not resume discovery even with unseen media remaining',()=>{
 const c=clip();c.firstStageCompleted=true;for(const p of Object.values(c.progress)){p.reason='early';p.skipped=false;}
 assert.equal(afterPractice(c,'shadow','PRACTICE_DONE',true),'cue');assert.equal(afterPractice(c,'cue','READY',true),undefined);
});
