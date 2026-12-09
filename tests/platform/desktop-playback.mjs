// Runs against the installed Electron app. Fixture HTTP responses replace only the
// website, never native messages, player states, recognition or practice code.
import {_electron} from 'playwright';
import {readFile,mkdir,writeFile,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const output=process.env.SG_QA_OUTPUT||'.qa/platform-playback';await mkdir(output,{recursive:true});
const profile=await mkdtemp(path.join(tmpdir(),'shengge-playback-'));
const software=process.env.SG_QA_SOFTWARE_GPU==='1';
const app=await _electron.launch({args:software?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-webgpu-adapter=swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']:[],executablePath:process.argv[2],chromiumSandbox:true,timeout:60000,env:{...process.env,SG_STANDALONE_PROFILE:profile,SG_WAIT_FOR_TEST_ATTACH:'1'}});
const report={platform:process.platform,source:'installed app, controlled website and real Japanese video',softwareGpu:software,checks:{},errors:[]};
let page;
try{
 page=await app.firstWindow();page.setDefaultTimeout(30000);
 page.on('pageerror',e=>report.errors.push(String(e)));
 await page.getByRole('button',{name:'新建合集'}).waitFor();
 const bytes=await readFile('tests/fixtures/media/cafe.mp4');
 await app.evaluate(({net},data)=>{
  const original=net.fetch.bind(net);
  net.fetch=async(request,options)=>{
   const url=new URL(typeof request==='string'?request:request.url);
   if(url.hostname!=='www.youtube.com')return original(request,options);
   if(url.pathname==='/qa-video.mp4'){
    const video=Buffer.from(data,'base64'),range=typeof request==='string'?null:request.headers.get('range'),match=range?.match(/bytes=(\d+)-(\d*)/);
    if(match){const start=Number(match[1]),end=match[2]?Math.min(Number(match[2]),video.length-1):video.length-1;return new Response(video.subarray(start,end+1),{status:206,headers:{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Range':`bytes ${start}-${end}/${video.length}`}});}
    return new Response(video,{headers:{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(video.length)}});
   }
   if(url.pathname!=='/watch')return new Response('',{status:404});
   const captions=url.searchParams.get('v')==='SGcaptions1';
   const rows=[[2,6.5,'今日は、何にしますか。'],[8.5,13,'温かいコーヒーをください。'],[15,19.5,'砂糖とミルクは、いりますか。']];
   return new Response(`<!doctype html><html lang="ja"><meta charset="utf-8"><title>Japanese platform playback QA</title><body><div id="movie_player"><video playsinline controls preload="auto" src="https://www.youtube.com/qa-video.mp4" style="width:800px;height:450px"></video></div><script>const v=document.querySelector('video');v.volume=.05;Object.assign(document.getElementById('movie_player'),{getVolume:()=>v.volume*100,isMuted:()=>v.muted,setVolume:n=>v.volume=n/100,mute:()=>v.muted=true,unMute:()=>v.muted=false});${captions?`const t=v.addTextTrack('subtitles','日本語','ja');t.mode='hidden';for(const [a,b,s] of ${JSON.stringify(rows)})t.addCue(new VTTCue(a,b,s));`:''}</script></body></html>`,{headers:{'Content-Type':'text/html'}});
  };
 },bytes.toString('base64'));
 await page.goto('https://www.youtube.com/watch?v=SGcaptions1');
 await page.locator('[data-mode=shadow]:enabled').waitFor();
 await page.getByRole('button',{name:'播放或暂停',exact:true}).click();
 await page.waitForFunction(()=>{const v=document.querySelector('video');return v&&!v.paused&&v.currentTime>2.2&&v.videoWidth>0});
 report.checks.decodedVideo=await page.locator('#movie_player video').evaluate(v=>({width:v.videoWidth,height:v.videoHeight,muted:v.muted,volume:v.volume,time:v.currentTime}));
 assert.equal(report.checks.decodedVideo.muted,false);assert.ok(report.checks.decodedVideo.volume>0);
 report.checks.audible=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.webContents.isCurrentlyAudible()));
 assert.equal(report.checks.audible,true,'Electron reports output audio as audible');
 await page.getByRole('button',{name:'播放或暂停',exact:true}).click();
 await page.locator('[aria-label="每句遍数"]').fill('1');await page.locator('[aria-label="每句遍数"]').dispatchEvent('change');
 await page.locator('[data-mode=shadow]').click();
 await page.waitForFunction(()=>{const h=document.querySelector('[data-shengge-subtitles]');return h?.shadowRoot?.textContent?.includes('今日は')});
 report.checks.shadowCaption=true;
 await page.waitForFunction(()=>{const v=document.querySelector('video');return v.paused&&v.currentTime>=6.4&&v.currentTime<7.2},{},{timeout:20000});
 report.checks.shadowGap=true;
 await page.waitForFunction(()=>{const v=document.querySelector('video');return !v.paused&&v.currentTime>=8.5&&v.currentTime<12},{},{timeout:20000});
 report.checks.shadowAdvance=true;
 await page.getByRole('button',{name:'接话',exact:true}).click();
 await page.getByRole('button',{name:'听原声核对',exact:true}).waitFor();
 await page.getByRole('button',{name:'听原声核对',exact:true}).and(page.locator('button:enabled')).waitFor();
 const cue=await page.evaluate(()=>({time:document.querySelector('video').currentTime,paused:document.querySelector('video').paused,sidebar:document.querySelector('#shengge-desktop').shadowRoot.querySelector('ol').textContent,caption:document.querySelector('[data-shengge-subtitles]').shadowRoot.querySelector('.original').textContent,background:getComputedStyle(document.querySelector('[data-shengge-subtitles]').shadowRoot.querySelector('.subtitle')).backgroundColor}));
 assert.equal(cue.paused,true);assert.ok(cue.time<8.25,'Prompt stops before answer');assert.ok(!cue.sidebar.includes('コーヒー'));assert.ok(!cue.caption.includes('コーヒー'));assert.equal(cue.background,'rgba(0, 0, 0, 0)');report.checks.cueHidden=cue;
 await page.getByRole('button',{name:'听原声核对',exact:true}).click();
 await page.getByRole('button',{name:'卡住了',exact:true}).waitFor();
 const revealed=await page.locator('[data-shengge-subtitles] .original').textContent();assert.match(revealed,/コーヒー/);report.checks.cueRevealed=true;
 await page.screenshot({path:path.join(output,'cue-revealed.png')});
 await page.getByRole('button',{name:'卡住了',exact:true}).click();report.checks.cueRating=true;
 if(process.env.SG_QA_ASR!=='0'){
  report.gpu=await page.evaluate(async()=>{const a=await navigator.gpu?.requestAdapter();return a?{available:true,vendor:a.info.vendor,architecture:a.info.architecture,description:a.info.description}:{available:false}});
  assert.ok(report.gpu.available,'Automatic recognition requires a WebGPU adapter; this runner has none');
  await page.goto('https://www.youtube.com/watch?v=SGspeech001');await page.locator('[data-mode=shadow]:enabled').waitFor();
  await page.locator('[aria-label="原声语言"]').selectOption('ja');
  await page.locator('[data-mode=shadow]').click();
  await page.waitForFunction(()=>document.querySelector('#shengge-desktop')?.shadowRoot?.querySelector('ol')?.textContent?.match(/今日|何|コーヒー/),{},{timeout:software?900000:240000});
  report.checks.actualAsr=await page.locator('#shengge-desktop ol').textContent();
  await page.screenshot({path:path.join(output,'asr.png')});
 }
 console.log(JSON.stringify(report,null,2));
}catch(e){report.failure=String(e);if(page){report.dom=await page.locator('#shengge-panel').innerText().catch(()=>'?');report.controls=await page.locator('#shengge-panel').evaluate(e=>e.shadowRoot.innerHTML).catch(()=>'?');await page.screenshot({path:path.join(output,'failure.png')}).catch(()=>{});}throw e;}
finally{await writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2));await app.close();}
