// Runs on the target OS against its installed application, with disposable data.
import {_electron} from 'playwright';
import {spawnSync} from 'node:child_process';
import {openSync,closeSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {mkdtemp,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const executablePath=process.argv[2];if(!executablePath)throw Error('Installed executable required');
await mkdir('.qa/native',{recursive:true});
if(process.env.SG_SMOKE_CHILD!=='1'){
 const log='.qa/native/launch.log',fd=openSync(log,'w');
 const result=spawnSync(process.execPath,[fileURLToPath(import.meta.url),executablePath],{env:{...process.env,SG_SMOKE_CHILD:'1',DEBUG:'pw:browser,pw:protocol'},stdio:['ignore',fd,fd],timeout:180000});closeSync(fd);
 if(result.status!==0)console.error(readFileSync(log,'utf8').split('\n').filter(line=>!line.includes('pw:protocol')).slice(-80).join('\n'));
 else console.log('PASS installed application, sandbox and collection persistence');
 process.exit(result.status??1);
}
const profile=await mkdtemp(path.join(tmpdir(),'shengge-smoke-'));
let app;
async function launch(){
 app=await _electron.launch({executablePath,args:process.env.SG_SMOKE_MAIN?[path.resolve(process.env.SG_SMOKE_MAIN)]:[],chromiumSandbox:true,timeout:60000,env:{...process.env,SG_STANDALONE_PROFILE:profile,SG_MUTE_TEST:'1',SG_WAIT_FOR_TEST_ATTACH:'1'}});
 const page=await app.firstWindow();page.setDefaultTimeout(20000);await page.getByRole('button',{name:'新建合集'}).waitFor();return page;
}
try{
 let page=await launch();
 const prefs=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.getLastWebPreferences());
 assert.equal(prefs.sandbox,true);assert.equal(prefs.nodeIntegration,false);assert.equal(prefs.contextIsolation,true);
 await page.getByRole('button',{name:'新建合集'}).click();
 await page.getByRole('textbox',{name:'合集名称',exact:true}).fill('跨平台安装验证');
 await page.getByRole('button',{name:'创建合集',exact:true}).click();
 await page.getByRole('heading',{name:'跨平台安装验证',exact:true}).waitFor();
 await page.screenshot({path:'.qa/native/installed.png'});
 await app.close();app=undefined;
 page=await launch();await page.getByRole('button',{name:'打开合集：跨平台安装验证',exact:true}).click();
 await page.getByRole('heading',{name:'跨平台安装验证',exact:true}).waitFor();
 await writeFile('.qa/native/result.json',JSON.stringify({platform:process.platform,installed:true,launched:true,persistence:true,sandbox:prefs.sandbox},null,2));
 console.log('PASS installed application launches, creates collection and restores it after restart');
}finally{if(app)await app.close();}
