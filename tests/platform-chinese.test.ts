import test from 'node:test';
import assert from 'node:assert/strict';
import {biliLines} from '../src/captions/platform-captions';

test('Bilibili keeps English as source and pairs only timing-matched Chinese, even when Chinese is listed first',async t=>{
 Object.defineProperty(globalThis,'location',{value:{href:'https://www.bilibili.com/video/BV1234567890'},configurable:true});
 const data:Record<string,unknown>={
  '/x/web-interface/view':{data:{aid:12,pages:[{page:1,cid:34}]}},
  '/x/player/v2':{data:{subtitle:{subtitles:[{lan:'zh-CN',subtitle_url:'https://aisubtitle.hdslb.com/zh'},{lan:'en',subtitle_url:'https://aisubtitle.hdslb.com/en'}]}}},
  '/en':{body:[{from:1,to:2,content:'Hello.'},{from:3,to:4,content:'Goodbye.'}]},
  '/zh':{body:[{from:1,to:2,content:'你好。'},{from:3,to:5,content:'再见。'}]},
 };
 t.mock.method(globalThis,'fetch',async (input:RequestInfo|URL)=>new Response(JSON.stringify(data[new URL(String(input)).pathname]),{status:200}));
 try{
  const rows=await biliLines('bilibili:BV1234567890:p1',new AbortController().signal);
  assert.equal(rows[0].text,'Hello.');assert.equal(rows[0].language,'en');assert.equal(rows[0].chineseText,'你好。');assert.equal(rows[1].chineseText,undefined);
 }finally{Reflect.deleteProperty(globalThis,'location');}
});
