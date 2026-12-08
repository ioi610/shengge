import test from 'node:test';
import assert from 'node:assert/strict';
import {ChineseTranslation} from '../src/translation/chinese-translation';

const deferred=<T>()=>{let resolve!:(value:T)=>void;const promise=new Promise<T>(r=>resolve=r);return {promise,resolve};};
function fixture(){
 const options:{sourceLanguage:string;targetLanguage:string}[]=[],calls:string[]=[];
 let destroyed=0;
 const factory={availability:async(o:{sourceLanguage:string;targetLanguage:string})=>{options.push(o);return 'available';},create:async(o:{sourceLanguage:string;targetLanguage:string})=>{
  options.push(o);return {translate:async(text:string)=>{calls.push(text);return ({'Hello.':'你好。','How are you?':'你好吗？','こんにちは。':'你好。'} as Record<string,string>)[text]??'中文译文';},destroy(){destroyed++;}};
 }};
 return {translator:new ChineseTranslation(factory),factory,options,calls,get destroyed(){return destroyed;}};
}
for(const language of ['en','ja','ko','es'])test(language+' targets Chinese for availability and creation',async()=>{
 const f=fixture();assert.equal(await f.translator.canResume(language),true);await f.translator.enable(language);
 assert.equal(f.translator.activeLanguage,language);assert(f.options.every(o=>o.sourceLanguage===language&&o.targetLanguage==='zh'));
 assert.equal(await f.translator.translate(language==='ja'?'こんにちは。':'Hello.',language),'你好。');f.translator.disable();assert.equal(f.destroyed,1);
});
test('newlines retain every clause; duplicate current calls share a translation and cache',async()=>{
 const f=fixture();await f.translator.enable('en');const source='Hello.\nHow are you?';
 assert.deepEqual(await Promise.all([f.translator.translate(source,'en'),f.translator.translate(source,'en')]),['你好。\n你好吗？','你好。\n你好吗？']);
 assert.equal(await f.translator.translate(source,'en'),'你好。\n你好吗？');assert.deepEqual(f.calls,['Hello.','How are you?']);f.translator.disable();
});
test('Chinese source and unavailable browser explain why they cannot enable',async()=>{
 const f=fixture();assert.equal(await f.translator.canResume('zh'),false);await assert.rejects(f.translator.enable('zh'),/已经是中文/);assert.deepEqual(f.options,[]);
 await assert.rejects(new ChineseTranslation().enable('en'),/不支持本机翻译/);
});
test('disabled or changed-language work cannot return or cache stale Chinese',async()=>{
 const pending=deferred<string>();let calls=0;
 const tr=new ChineseTranslation({availability:async()=> 'available',create:async()=>({translate:async()=>{calls++;return pending.promise;},destroy(){}})});
 await tr.enable('en');const old=tr.translate('Hello.','en');tr.disable();pending.resolve('迟到译文');assert.equal(await old,undefined);
 await tr.enable('ja');assert.equal(await tr.translate('Hello.','en'),undefined);assert.equal(calls,1);tr.disable();
});
test('late model creation is destroyed after cancellation',async()=>{
 const ready=deferred<{translate:()=>Promise<string>;destroy:()=>void}>();let destroyed=0;
 const tr=new ChineseTranslation({availability:async()=> 'available',create:()=>ready.promise});
 const enabling=tr.enable('en');tr.disable();ready.resolve({translate:async()=> '你好',destroy(){destroyed++;}});
 await assert.rejects(enabling,/已取消/);assert.equal(destroyed,1);assert.equal(tr.enabled,false);
});
test('translation failure keeps original available and publishes no partial result',async()=>{
 const tr=new ChineseTranslation({availability:async()=> 'available',create:async()=>({translate:async(text:string)=>{if(text==='Second')throw Error('pack failed');return '第一句';},destroy(){}})});
 await tr.enable('en');assert.equal(await tr.translate('First\nSecond','en'),undefined);tr.disable();
});
