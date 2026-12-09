// Integration test of the shared UI with a simulated native bridge, not device acceptance.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=createServer(async(req,res)=>{try{const name=new URL(req.url,'http://local').pathname.slice(1)||'index.html';if(!['index.html','app.js','mobile.css','icon.png'].includes(name))throw Error();res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.png')?'image/png':'text/html');res.end(await readFile('dist/mobile/'+name));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:740}});
 await page.addInitScript(()=>{
  const lines=[{startMs:0,endMs:900,text:'こんにちは',language:'ja'},{startMs:1300,endMs:2200,text:'大丈夫です',language:'ja'},{startMs:2600,endMs:3500,text:'ありがとう',language:'ja'}];
  const qa=globalThis.qa={saved:{history:[],collections:[]},position:0,paused:true,range:null,caption:{},calls:[],full:false};
  globalThis.Shengge={postMessage(raw){const {id,op,data:d}=JSON.parse(raw);qa.calls.push({op,data:d});let value=true;
   if(op==='ready')value=qa.saved;
   if(op==='save')qa.saved=structuredClone(d);
   if(op==='caption')qa.caption=d;
   if(op==='fullscreen')qa.full=d.enabled;
   if(op==='media'){
    if(d.op==='range'){qa.position=d.from;qa.paused=false;qa.range={run:d.run,to:d.to,at:Date.now()+250};}
    if(d.op==='stop'){qa.paused=true;qa.range=null;}
    if(d.op==='seek')qa.position=d.from;
    if(d.op==='toggle')qa.paused=!qa.paused;
    if(qa.range&&Date.now()>=qa.range.at){qa.position=qa.range.to;qa.paused=true;}
    value={ready:true,position:qa.position,paused:qa.paused,duration:3600,title:'日语测试',cues:lines,result:qa.range?{run:qa.range.run,state:qa.paused?'finished':'playing'}:null};
   }
   if(op==='translate')value='测试译文';
   queueMicrotask(()=>globalThis.nativeReply(id,value));
  }};
 });
 await page.goto(`http://127.0.0.1:${server.address().port}`);
 await page.getByPlaceholder('粘贴视频链接').fill('https://www.youtube.com/watch?v=abcdefghijk');
 await page.getByRole('button',{name:'打开视频',exact:true}).click();
 await page.locator('#lines button').nth(2).waitFor();
 await page.locator('summary').click();
 await page.locator('#target').fill('1');await page.locator('#target').dispatchEvent('change');
 await page.locator('#shadow').click();
 await page.waitForFunction(()=>document.getElementById('status').textContent==='轮到你跟读');
 await page.waitForFunction(()=>qa.caption.text==='こんにちは');
 await page.waitForFunction(()=>qa.calls.filter(x=>x.op==='media'&&x.data.op==='range').length>=2);
 assert.equal(await page.evaluate(()=>qa.calls.filter(x=>x.op==='media'&&x.data.op==='range')[1].data.from),1300);
 await page.locator('#master').click();
 await page.waitForFunction(()=>qa.saved.history[0].mastered['1300']===true);
 await page.locator('#cue').click();
 await page.waitForFunction(()=>document.getElementById('status').textContent==='接下一句');
 assert.equal(await page.locator('#lines button').nth(1).textContent(),'00:01  •••');
 assert.equal(await page.evaluate(()=>qa.caption.text),'こんにちは');
 await page.locator('#play').click();
 await page.waitForFunction(()=>!document.getElementById('rating').hidden);
 await page.waitForFunction(()=>qa.caption.text==='大丈夫です');
 assert.match(await page.locator('#lines button').nth(1).textContent(),/大丈夫です/);
 await page.locator('[data-rating="stuck"]').click();
 await page.locator('#review').click();
 await page.waitForFunction(()=>document.getElementById('status').textContent==='接下一句');
 assert.match(await page.locator('#lines button').nth(1).textContent(),/大丈夫です/);
 await page.locator('#captions').uncheck();await page.waitForFunction(()=>qa.caption.text==='');
 await page.setViewportSize({width:390,height:170});
 await page.locator('#fullscreen').click();assert.equal(await page.evaluate(()=>qa.full),true);assert.equal(await page.locator('#fullscreen').isVisible(),true);
 await mkdir('.qa/mobile-ui',{recursive:true});await page.screenshot({path:'.qa/mobile-ui/compact.png'});
 await page.locator('#play').click();await page.waitForFunction(()=>!document.getElementById('rating').hidden);
 const rating=await page.locator('#rating').boundingBox();assert.ok(rating.y+rating.height<=170,'Self rating fits fullscreen controls');
 await page.locator('#fullscreen').click();await page.setViewportSize({width:390,height:740});await page.locator('#home').click();
 await page.getByRole('button',{name:'＋ 新建合集',exact:true}).click();await page.getByPlaceholder('名称',{exact:true}).fill('剧情合集');await page.locator('#save-editor').click();
 await page.waitForFunction(()=>qa.saved.collections[0]?.name==='剧情合集');
 console.log('PASS simulated bridge: shadow repeat/gap/advance, master, video cue/reveal/rating/review, captions, fullscreen exit, collection save');
}finally{await browser.close();await new Promise(r=>server.close(r));}
