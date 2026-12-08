import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSubtitles} from '../src/captions/subtitle-file';
const parse=(text:string)=>parseSubtitles('1\n00:00:01,000 --> 00:00:03,000\n'+text)[0];
test('English and Japanese paired Chinese subtitles put Chinese on the secondary line',()=>{
 for(const original of ['How are you?','今日は、何にしますか。']){
  const line=parse(original+'\n你好吗？');assert.equal(line.text,original);assert.equal(line.chineseText,'你好吗？');assert.equal(line.englishText,undefined);
 }
});
test('wrapped English or Japanese stays original instead of becoming a Chinese translation',()=>{
 for(const original of ['How are you\ndoing today?','今日は、\n何にしますか。','こんにちは。\nHello.']){
  const line=parse(original);assert.equal(line.text,original);assert.equal(line.chineseText,undefined);
 }
});
test('Chinese-only multi-line subtitles are not split into source and translation',()=>{
 const line=parse('今天\n吃什么？');assert.equal(line.text,'今天\n吃什么？');assert.equal(line.chineseText,undefined);
});
