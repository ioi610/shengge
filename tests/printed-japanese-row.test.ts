import test from 'node:test';import assert from 'node:assert/strict';
import {PrintedJapaneseRow} from '../src/captions/printed-japanese-row';
import {VisualTurns} from '../src/captions/visual-turns';
// Native 360p frames of BV1xo4y1c7Pq, 69.5 and 76.3 seconds.
const kana={text:'練習したから大丈夫',confidence:.9820846849017673,min:.8765075206756592,box:{left:528,top:115,width:224,height:27}};
const kanji={text:'大丈夫 大丈夫',confidence:.9806936780611674,min:.9168826341629028,box:{left:563,top:116,width:155,height:26}};
const anchored=()=>{const rows=new PrintedJapaneseRow();rows.observe(69000,kana,'640x360',false);rows.observe(69200,kana,'640x360',false);return rows;};
test('real all-kanji reply needs a repeated original row and audio-confirmed Japanese',()=>{
 const rows=anchored();assert.equal(rows.observe(75000,kanji,'640x360',false)?.originalJapaneseRow,undefined);
 assert.equal(rows.observe(75200,kanji,'640x360',true)?.originalJapaneseRow,true);
 assert.equal(new PrintedJapaneseRow().observe(75000,kanji,'640x360',true)?.originalJapaneseRow,undefined);
 const one=new PrintedJapaneseRow();one.observe(69000,kana,'640x360',true);assert.equal(one.observe(75000,kanji,'640x360',true)?.originalJapaneseRow,undefined);
});
test('upper Chinese translations, geometry changes, seeks and stale rows cannot confer Japanese',()=>{
 for(const [time,read,geometry] of [[75000,{...kanji,text:'不要紧的不要紧的',box:{...kanji.box,top:78,height:30}},'640x360'],[75000,kanji,'1280x720'],[65000,kanji,'640x360'],[86000,kanji,'640x360'],[75000,{...kanji,confidence:.96},'640x360'],[75000,{...kanji,min:.79},'640x360']] as const){
  assert.equal(anchored().observe(time,read,geometry,true)?.originalJapaneseRow,undefined);
 }
 const repeated=new PrintedJapaneseRow();for(let i=0;i<4;i++)repeated.observe(69000,kana,'640x360',true);assert.equal(repeated.observe(75000,kanji,'640x360',true)?.originalJapaneseRow,undefined);
});
test('short kanji becomes a replay only with independent same-time voice and repeated frames',()=>{
 for(const voice of [false,true]){
  const rows=anchored(),turns=new VisualTurns(73000);
  if(voice)for(let t=74800;t<76000;t+=32)turns.hear(t,.8);
  turns.observe(75000,rows.observe(75000,kanji,'640x360',true));turns.observe(75200,rows.observe(75200,kanji,'640x360',true));
  const result=turns.observe(75700);
  assert.equal(result?.text,voice?'大丈夫 大丈夫':undefined);
 }
});
test('the original script guard remains for unanchored Chinese and short kanji',()=>{
 const turns=new VisualTurns(73000);for(let t=74800;t<76000;t+=32)turns.hear(t,.8);
 turns.observe(75000,kanji);turns.observe(75200,kanji);assert.equal(turns.observe(75700),undefined);
});

test('automatic rewind after decoder lookahead retains an earlier row witness',()=>{
 const rows=anchored();rows.observe(73700,undefined,'640x360',true);
 rows.observe(70872,undefined,'640x360',true);
 assert.equal(rows.observe(75000,kanji,'640x360',true)?.originalJapaneseRow,true);
 rows.observe(68000,undefined,'640x360',true);
 assert.equal(rows.observe(75000,kanji,'640x360',true)?.originalJapaneseRow,undefined);
});

test('one misread kana in an otherwise Chinese row does not establish an original row',()=>{
 const rows=new PrintedJapaneseRow(),mixed={...kana,text:'不要紧の不要紧'};
 rows.observe(69000,mixed,'640x360',true);rows.observe(69200,mixed,'640x360',true);
 assert.equal(rows.observe(75000,kanji,'640x360',true)?.originalJapaneseRow,undefined);
});
test('the rule covers other short kanji without a phrase whitelist',()=>{
 for(const text of ['本当','平気','了解'])assert.equal(anchored().observe(75000,{...kanji,text},'640x360',true)?.originalJapaneseRow,true);
});
test('missing or invalid geometry preserves ordinary readings without trusting kanji',()=>{
 for(const box of [undefined,{...kanji.box,height:0},{...kanji.box,top:NaN}]){
  const rows=anchored(),read={...kanji,box};
  assert.equal(rows.observe(75000,read,'640x360',true),read);
  const plain={text:kana.text,confidence:.99,min:.99};
  assert.equal(rows.observe(75200,plain,'640x360',true),plain);
 }
});
