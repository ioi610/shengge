import test from 'node:test';
import assert from 'node:assert/strict';
import {correctPrintedCaption} from '../src/captions/printed-caption-correction';
const caption={text:'入れますか?\nって聞かれたら、ゴールするんだって',confidence:.7754782550036907,language:'japanese'};
const printed={text:'コールするんだって',confidence:.9868028097682529};
test('real Japanese replay keeps the corrected voicing mark without copying the printed line wholesale',()=>{
 assert.deepEqual(correctPrintedCaption(caption,printed),{...caption,text:'入れますか?\nって聞かれたら、コールするんだって'});
});
test('open print cannot append an answer, repair a partial phrase or change multiple characters',()=>{
 for(const text of ['ゴールする','ゴールするんだっ','大秀…大秀…','ゴールすろんだって']){
  const input={...caption,text};assert.equal(correctPrintedCaption(input,printed),input);
 }
 const input={...caption,text:'ゴールするんだって'};
 assert.equal(correctPrintedCaption(input,{...printed,text:'コールするんだってニンニクカラメ'}),input);
});
test('ambiguous repetitions, short words, numbers and unconfirmed language remain unchanged',()=>{
 const repeated={...caption,text:'ゴールするんだって。ゴールするんだって'};
 assert.equal(correctPrintedCaption(repeated,printed),repeated);
 for(const input of [{...caption,language:'english'},{...caption,confidence:.59},{...caption,text:'ゴール'}])assert.equal(correctPrintedCaption(input,printed),input);
 assert.equal(correctPrintedCaption(caption,{...printed,confidence:.92}),caption);
 const numbered={...caption,text:'ゴールするんだって2'};
 assert.equal(correctPrintedCaption(numbered,{...printed,text:'コールするんだって2'}),numbered);
 const correct={...caption,text:'コールするんだって。ゴールするんだって'};
 assert.equal(correctPrintedCaption(correct,printed),correct);
});

import {VisualTurns} from '../src/captions/visual-turns';
test('pending printed line changes corroborate spelling but remain ineligible as whole-turn captions',()=>{
 const turns=new VisualTurns(80000),read={...printed,min:.9389511346817017};
 for(const time of [82550,82750,83000,83500,84000,84500,85000,85480])turns.observe(time,read,true);
 turns.observe(85870,{text:'ニンニクカラメ',confidence:.98,min:.94},true);
 assert.equal(turns.completeMatching(82374,85445),undefined);
 assert.equal(turns.matching(82374,85445,true),undefined,'the pending previous row is not a normal closed match');
 assert.equal(correctPrintedCaption(caption,turns.spellingReference(82374,85445))?.text,'入れますか?\nって聞かれたら、コールするんだって');
 assert.equal(turns.spellingReference(87000,90000),undefined);
});
