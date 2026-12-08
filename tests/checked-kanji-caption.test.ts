import test from 'node:test';
import assert from 'node:assert/strict';
import {checkedKanjiCaption} from '../src/captions/checked-kanji-caption';
import {VisualTurns} from '../src/captions/visual-turns';
// Automatic decode of BV1xo4y1c7Pq, 74–79 s; no preceding caption context.
const row={startMs:820,endMs:2460,text:'大丈夫 大丈夫',confidence:.9987663229306539,timing:'aligned' as const,
 words:[{startMs:820,endMs:980,text:'大丈夫'},{startMs:2000,endMs:2160,text:' 大'},{startMs:2300,endMs:2460,text:'丈夫'}]};
const result={language:'japanese',segments:[row]};
test('cold short kanji requires a complete automatic audio match inside its own interval',()=>{
 assert.equal(checkedKanjiCaption('大丈夫大丈夫',result,325,2964,5000),true);
 assert.equal(checkedKanjiCaption('大丈夫大丈夫',{...result,segments:[row,{...row,startMs:4020,endMs:4880,text:'ニンニク入れますか'}]},325,2964,5000),true,'later context is not the answer');
});
test('Chinese audio, wrong words, low confidence and clipped alignment cannot validate kanji',()=>{
 for(const r of [{...result,language:'chinese'},{...result,segments:[{...row,text:'大秀大秀'}]},{...result,segments:[{...row,confidence:.84}]},{...result,segments:[{...row,timing:'segment' as any}]},{...result,segments:[{...row,words:[{startMs:820,endMs:820,text:row.text}]}]},{...result,segments:[row,{...row,text:'別の声'}]}])assert.equal(checkedKanjiCaption('大丈夫大丈夫',r,325,2964,5000),false);
 assert.equal(checkedKanjiCaption('大丈夫大丈夫',result,1000,2964,5000),false);
 assert.equal(checkedKanjiCaption('大丈夫大丈夫',result,325,2200,5000),false);
});
test('unlocated kanji is available only to the audio-check tracker, never the regular preview',()=>{
 const read={text:'大丈夫大丈夫',confidence:.98,min:.9};
 const display=new VisualTurns(73000),checks=new VisualTurns(73000,.88,true);
 for(const t of [74500,74700,75000]){display.hear(t,.9);checks.observe(t,read,true);display.observe(t,read,true);}
 assert.equal(display.preview(75000),undefined);assert.equal(display.observe(75600,undefined,true),undefined);
 assert.equal(checks.observe(75600,undefined,true)?.text,read.text);
});
test('a one-frame line change preserves the old deferral until it closes, without copying a partial line',()=>{
 const turns=new VisualTurns(80000),read={text:'コールするんだって',confidence:.987,min:.94};
 for(const t of [82550,82750,83000,83500,84000,84500,85000,85480])turns.observe(t,read,true);
 turns.observe(85870,{text:'ニンニクカラメ',confidence:.98,min:.94},true);
 assert.ok(turns.openLine(82374,85445,85870));assert.equal(turns.completeMatching(82374,85445),undefined);
 assert.equal(turns.observe(86040,{text:'ニンニクカラメ',confidence:.98,min:.94},true)?.text,read.text);
 assert.equal(turns.openLine(82374,85445,86040),undefined);
});
test('audio frame rounding permits a whole closed row, but never a clipped utterance',()=>{
 const read={text:'練習したから大丈夫',confidence:.982,min:.877};
 const stable=new VisualTurns(67000);
 for(let t=69169;t<=70771;t+=160)stable.observe(t,read,true);
 const closed=stable.observe(71400,undefined,true)!;
 assert.ok(stable.completeMatching(closed.startMs+3,closed.endMs-15));
 assert.equal(stable.completeMatching(closed.startMs+200,closed.endMs),undefined);
});
