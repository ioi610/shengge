const {app,BrowserWindow,Menu,session,dialog,nativeImage,net}=require('electron');
const fs=require('node:fs');const path=require('node:path');const {createHash}=require('node:crypto');
const {TranslationService}=require('./translation-service.cjs');
const {migrateLegacy}=require('./data-migration.cjs');
app.setName('声格');
const startupTrace=step=>{if(process.env.SG_STANDALONE_PROFILE)console.error('[Shengge startup]',step);};
startupTrace('process started');
// Test-only gate: attaching mid-navigation loses Chromium's frameNavigated event.
// Only an explicitly isolated smoke-test process waits; normal launches are unchanged.
if(process.env.SG_STANDALONE_PROFILE && process.env.SG_WAIT_FOR_TEST_ATTACH==='1'){
 const nativeReady=app.whenReady();let attached;
 const testReady=new Promise(resolve=>{attached=resolve;});
 app.whenReady=()=>Promise.all([nativeReady,testReady]).then(()=>undefined);
 globalThis.__playwright_run=()=>attached();
}
if(process.env.SG_MUTE_TEST==='1')app.commandLine.appendSwitch('mute-audio');
const dataRoot=process.env.SG_STANDALONE_PROFILE||path.join(app.getPath('appData'),'Shengge','Desktop');
app.setPath('userData',dataRoot);

if(!app.requestSingleInstanceLock()){app.quit();}else{
let main,recognition,recognitionReady,translator,extensionReady=false;
const training=process.env.SG_TRAINING_DIR|| (app.isPackaged?path.join(process.resourcesPath,'training'):path.resolve(__dirname,'../../dist/standalone-training'));
const key=JSON.parse(fs.readFileSync(path.join(training,'manifest.json'))).key;
const id=[...createHash('sha256').update(Buffer.from(key,'base64')).digest().subarray(0,16)].flatMap(v=>[v>>4,v&15]).map(v=>String.fromCharCode(97+v)).join('');
const origin='chrome-extension://'+id;
let migrationError;
if(!process.env.SG_STANDALONE_PROFILE){try{migrateLegacy({source:process.platform==='darwin'?path.join(app.getPath('appData'),'声格','练习'):path.join(app.getPath('appData'),'Shengge','Practice'),target:dataRoot,extensionId:id});}catch(e){migrationError=e;}}
const home=origin+'/home.html';
const serviceToken=JSON.parse(fs.readFileSync(path.join(training,'desktop-service.json'))).token;
const trusted=value=>{try{const u=new URL(value);return u.origin===origin||u.protocol==='chrome-extension:'&&u.hostname===id||u.protocol==='https:'&&['youtube.com','www.youtube.com','m.youtube.com','www.bilibili.com','bilibili.com','m.bilibili.com','accounts.google.com','passport.bilibili.com'].includes(u.hostname);}catch{return false;}};
function windowOptions(show=true){return {width:1180,height:800,minWidth:900,minHeight:640,show,title:'声格',backgroundColor:'#0f1012',autoHideMenuBar:process.platform!=='darwin',icon:path.join(training,'icons/macos-icon-512.png'),webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,backgroundThrottling:false}};}
function navigate(url){if(trusted(url)){void main.webContents.loadURL(url);main.show();main.focus();}}
function menu(){Menu.setApplicationMenu(Menu.buildFromTemplate([
 {label:'声格',submenu:[{role:'about',label:'关于声格'},{type:'separator'},{role:'hide',label:'隐藏声格'},{role:'hideOthers',label:'隐藏其他应用'},{role:'unhide',label:'显示全部'},{type:'separator'},{role:'quit',label:'退出声格'}]},
 {label:'视频',submenu:[{label:'视频首页',accelerator:'CmdOrCtrl+1',click:()=>navigate(home)},{label:'学习记录',accelerator:'CmdOrCtrl+2',click:()=>navigate(origin+'/index.html#records')},{type:'separator'},{label:'重新载入视频',accelerator:'CmdOrCtrl+R',click:()=>main.webContents.reload()}]},
 {label:'编辑',submenu:[{role:'undo',label:'撤销'},{role:'redo',label:'重做'},{type:'separator'},{role:'cut',label:'剪切'},{role:'copy',label:'复制'},{role:'paste',label:'粘贴'},{role:'selectAll',label:'全选'}]},
 {label:'窗口',submenu:[{role:'minimize',label:'最小化'},{label:'全屏',accelerator:process.platform==='darwin'?'Ctrl+Command+F':'F11',click:()=>main.setFullScreen(!main.isFullScreen())},{role:'front',label:'前置声格'}]},
 {label:'帮助',submenu:[{label:'使用方式',click:()=>dialog.showMessageBox(main,{title:'声格',message:'粘贴链接 → 播放 → 练习',detail:'在首页粘贴 YouTube 或 B 站视频链接。\n在同一播放器里选择跟读或接话；跟读会逐句播放、留白并重复。\n点击「开启中文译文」显示中文；学习进度自动保存。'})}]}
]));}
function translatorExecutable(){
 if(process.env.SG_TRANSLATOR_BIN)return process.env.SG_TRANSLATOR_BIN;
 if(process.platform!=='darwin')return path.join(process.resourcesPath,'translation-runtime',process.platform==='win32'?'chrome.exe':'chrome');
 const source=app.isPackaged?path.join(process.resourcesPath,'translation-runtime','Brave Browser.app'):path.resolve(__dirname,'../../release/声格.app/Contents/Helpers/Brave Browser.app');
 // The signed runtime is already bundled. Its writable profile and downloaded
 // language models remain in Application Support; do not copy the engine there.
 return path.join(source,'Contents/MacOS/Brave Browser');
}
function createWindow(){
 main=new BrowserWindow(windowOptions());menu();
 const syncFullscreen=()=>{if(!main.webContents.isDestroyed())void main.webContents.executeJavaScript(`document.documentElement.toggleAttribute('data-sg-native-fullscreen',${main.isFullScreen()})`).catch(()=>{});};
 main.on('enter-full-screen',syncFullscreen);main.on('leave-full-screen',syncFullscreen);main.webContents.on('did-finish-load',syncFullscreen);
 main.on('page-title-updated',event=>{event.preventDefault();main.setTitle('声格');});
 main.webContents.on('will-navigate',(event,url)=>{if(!trusted(url))event.preventDefault();});
 main.webContents.setWindowOpenHandler(({url})=>{if(trusted(url))navigate(url);return {action:'deny'};});
 main.on('close',()=>{recognitionReady=undefined;recognition?.destroy();recognition=undefined;translator?.stop();});
 void main.loadURL(home);
 if(process.env.SG_STANDALONE_DEBUG==='1')globalThis.shenggeWindow=main;
}
app.on('second-instance',()=>{if(main){main.show();main.focus();}});
app.whenReady().then(async()=>{
 startupTrace('app ready');
 if(migrationError)throw migrationError;
 app.setAboutPanelOptions({applicationName:'声格',applicationVersion:app.getVersion(),copyright:'视频听说练习'});
 const icon=nativeImage.createFromPath(path.join(training,'icons/macos-icon-512.png'));if(app.dock)app.dock.setIcon(icon);
 const ses=session.defaultSession;
 ses.setPermissionRequestHandler((contents,permission,callback,details)=>callback(permission==='fullscreen'&&trusted(details.requestingUrl??contents.getURL())||permission==='clipboard-read'&&(details.requestingUrl??contents.getURL()).startsWith(origin+'/')));
 ses.setPermissionCheckHandler((contents,permission,requestingOrigin)=>permission==='fullscreen'&&trusted(requestingOrigin)||permission==='clipboard-read'&&requestingOrigin===origin);
 ses.protocol.handle('https',async request=>{
  if(new URL(request.url).hostname!=='shengge.invalid')return net.fetch(request,{bypassCustomProtocolHandlers:true});
  const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type, X-Shengge-Service','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json'};
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(request.headers.get('X-Shengge-Service')!==serviceToken)return new Response(JSON.stringify({ok:false,error:'INVALID_REQUEST'}),{status:403,headers});
  try{
   if(request.method!=='POST'||new URL(request.url).hostname!=='shengge.invalid')throw Error('INVALID_REQUEST');
   const raw=await request.text();if(raw.length>12000)throw Error('INVALID_REQUEST');const p=JSON.parse(raw),action=new URL(request.url).pathname.slice(1);let data;
   if(action==='recognition-ready'){
    recognitionReady??=(async()=>{recognition=new BrowserWindow(windowOptions(false));await recognition.loadURL(origin+'/recognition-offscreen.html');})().catch(e=>{recognitionReady=undefined;recognition?.destroy();throw e;});await recognitionReady;data=true;
   }else if(action==='window-state'){
    if(!['normal','maximized','fullscreen'].includes(p.state))throw Error('INVALID_REQUEST');
    data={previous:main.isFullScreen()?'fullscreen':main.isMaximized()?'maximized':'normal'};
    main.setFullScreen(p.state==='fullscreen');if(p.state==='maximized')main.maximize();else if(p.state==='normal')main.unmaximize();
   }else if(action.startsWith('translation-')){
    translator??=new TranslationService({executable:translatorExecutable(),training,profile:process.env.SG_TRANSLATOR_PROFILE||path.join(app.getPath('appData'),'Shengge','Translation'),extensionId:id});data=await translator.request(action,p);
   }else throw Error('INVALID_REQUEST');
   return new Response(JSON.stringify({ok:true,data}),{headers});
  }catch(error){return new Response(JSON.stringify({ok:false,error:error.message}),{status:400,headers});}
 });
 startupTrace('loading practice extension');
 await ses.extensions.loadExtension(training,{allowFileAccess:true});extensionReady=true;startupTrace('practice extension loaded');createWindow();startupTrace('window created');
}).catch(error=>{if(process.env.SG_STANDALONE_PROFILE){console.error(error);app.exit(1);return;}dialog.showErrorBox('声格启动失败',error.message);app.quit();});
app.on('activate',()=>{if(main&&!main.isDestroyed()){main.show();main.focus();}else if(extensionReady)createWindow();});
app.on('window-all-closed',()=>app.quit());
app.on('before-quit',()=>translator?.stop());
}
