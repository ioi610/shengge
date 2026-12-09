// No intercepted HTTP, seeded subtitles, recognition mocks or user's profile.
import {_electron} from 'playwright';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';
const output=process.env.SG_QA_SITE_OUTPUT||'.qa/platform-site';await mkdir(output,{recursive:true});
const profile=await mkdtemp(path.join(tmpdir(),'shengge-site-'));
const report={platform:process.platform,url:'https://www.bilibili.com/video/BV1xo4y1c7Pq/',checks:{},pageErrors:[]};
const app=await _electron.launch({executablePath:process.argv[2],chromiumSandbox:true,timeout:60000,env:{...process.env,SG_STANDALONE_PROFILE:profile,SG_WAIT_FOR_TEST_ATTACH:'1'}});let page;
try{
 page=await app.firstWindow();page.setDefaultTimeout(30000);page.on('pageerror',e=>report.pageErrors.push(String(e)));page.on('framenavigated',f=>{if(f===page.mainFrame())console.log('NAV',f.url());});page.on('console',m=>{if(m.type()==='error')console.log('PAGE',m.text().slice(0,500));});
 await page.getByRole('button',{name:'新建合集'}).waitFor();await page.getByRole('textbox',{name:'视频链接',exact:true}).fill(report.url);await page.getByRole('button',{name:'打开视频',exact:true}).click();
 // Bilibili can redirect to a locale URL after the first play. Reacquire
 // controls in the new document instead of treating the old DOM as the player.
 const playDeadline=Date.now()+90000;
 while(Date.now()<playDeadline){
  try{
   await page.locator('[data-mode=shadow]:enabled').waitFor({timeout:15000});
   const volume=page.getByRole('slider',{name:'播放器音量',exact:true});await volume.fill('8');await volume.dispatchEvent('input');
   const state=await page.evaluate(()=>{const v=document.querySelector('video');return v?{time:v.currentTime,width:v.videoWidth,muted:v.muted,volume:v.volume,paused:v.paused}:null});
   if(state&&!state.paused&&state.time>2&&state.width>0){report.checks.video=state;break;}
   if(state?.paused)await page.getByRole('button',{name:'播放或暂停',exact:true}).click();
  }catch(e){if(!/context was destroyed|Timeout|detached/.test(String(e)))throw e;}
  await new Promise(r=>setTimeout(r,1000));
 }
 assert.ok(report.checks.video,'Real website video advances after locale navigation');
 assert.equal(report.checks.video.muted,false);assert.ok(report.checks.video.volume>0);
 const until=Date.now()+20000;while(Date.now()<until){if(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.webContents.isCurrentlyAudible()))){report.checks.audioOutput=true;break;}await new Promise(r=>setTimeout(r,100));}assert.equal(report.checks.audioOutput,true);
 await page.getByRole('button',{name:'播放或暂停',exact:true}).click();
 report.gpu=await page.evaluate(async()=>!!await navigator.gpu?.requestAdapter());assert.ok(report.gpu,'Automatic recognition requires a WebGPU adapter; website video and audio are reported separately');
 await page.locator('[aria-label="原声语言"]').selectOption('ja');await page.locator('[aria-label="每句遍数"]').fill('1');await page.locator('[aria-label="每句遍数"]').dispatchEvent('change');
 // Seek to the documented Japanese dialogue interval via the actual media element.
 await page.evaluate(()=>document.querySelector('video').currentTime=38);
 await page.locator('[data-mode=shadow]').click();
 await page.waitForFunction(()=>{const rows=[...(document.querySelector('#shengge-desktop')?.shadowRoot?.querySelectorAll('ol li span')||[])];return rows.length>=2&&rows.slice(0,2).every(e=>/[\u3040-\u30ff\u4e00-\u9fff]/.test(e.textContent));},{},{timeout:300000});
 report.checks.captions=await page.locator('#shengge-desktop ol').textContent();
 await page.locator('[data-mode=cue]').click();await page.getByRole('button',{name:'听原声核对',exact:true}).and(page.locator('button:enabled')).waitFor({timeout:20000});
 report.checks.cue=await page.evaluate(()=>({time:document.querySelector('video').currentTime,paused:document.querySelector('video').paused,hidden:!!document.querySelector('#shengge-desktop').shadowRoot.querySelector('ol li.current i')}));assert.equal(report.checks.cue.hidden,true);assert.equal(report.checks.cue.paused,true);
 await page.getByRole('button',{name:'听原声核对',exact:true}).click();await page.getByRole('button',{name:'卡住了',exact:true}).waitFor({timeout:20000});
 report.checks.answer=await page.locator('[data-shengge-subtitles] .original').textContent();assert.ok(report.checks.answer.trim());
 await page.screenshot({path:path.join(output,'site-cue.png')});await page.getByRole('button',{name:'卡住了',exact:true}).click();report.checks.rated=true;
}catch(e){report.failure=String(e);if(page){report.pageText=await page.locator('body').innerText().catch(()=>'?');report.controls=await page.locator('#shengge-panel').evaluate(e=>e.shadowRoot.innerText).catch(()=>'?');await page.screenshot({path:path.join(output,'site-failure.png')}).catch(()=>{});}throw e;}
finally{await writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2));await app.close();}
