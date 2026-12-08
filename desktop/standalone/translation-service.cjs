const {spawn}=require('node:child_process');
const fs=require('node:fs');
const {StringDecoder}=require('node:string_decoder');

// Private inherited pipes, never a debugging TCP port. Only the bundled local
// translation page is evaluated; video sites never enter this process.
class TranslationService {
 constructor({executable,training,profile,extensionId}){Object.assign(this,{executable,training,profile,extensionId});this.pending=new Map();this.sequence=0;this.buffer='';}
 async start(){
  if(this.starting)return this.starting;
  this.starting=(async()=>{
   fs.mkdirSync(this.profile,{recursive:true});
   const decoder=new StringDecoder('utf8');this.buffer='';
   const child=this.child=spawn(this.executable,['--headless=new','--remote-debugging-pipe','--no-first-run','--no-default-browser-check','--no-startup-window','--mute-audio','--enable-features=TranslationAPI','--enable-blink-features=TranslationAPI','--user-data-dir='+this.profile,'--load-extension='+this.training],{stdio:['ignore','ignore','ignore','pipe','pipe']});
   this.child.stdio[4].on('data',bytes=>{
    this.buffer+=decoder.write(bytes);let end;
    while((end=this.buffer.indexOf('\0'))!==-1){const raw=this.buffer.slice(0,end);this.buffer=this.buffer.slice(end+1);if(!raw)continue;
     try{const value=JSON.parse(raw),job=this.pending.get(value.id);if(job){clearTimeout(job.timer);this.pending.delete(value.id);value.error?job.reject(Error(value.error.message)):job.resolve(value.result);}}catch{}
    }
   });
   const failed=()=>{if(this.child!==child)return;this.child=undefined;for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(Error('本机翻译引擎已退出，请重试。'));}this.pending.clear();this.starting=undefined;this.sessionId=undefined;};
   this.child.once('exit',failed);this.child.once('error',failed);
   await this.command('Browser.getVersion');
   const {targetId}=await this.command('Target.createTarget',{url:'chrome-extension://'+this.extensionId+'/translation-host.html'});
   const attached=await this.command('Target.attachToTarget',{targetId,flatten:true});this.sessionId=attached.sessionId;
   for(let i=0;i<100;i++){
    const ready=await this.evaluate("location.protocol==='chrome-extension:'&&document.readyState==='complete'");
    if(ready)return;await new Promise(r=>setTimeout(r,50));
   }
   throw Error('本机翻译页面未能载入');
  })().catch(error=>{this.stop();throw error;});
  return this.starting;
 }
 command(method,params={},sessionId){
  return new Promise((resolve,reject)=>{
   const id=++this.sequence,timer=setTimeout(()=>{this.pending.delete(id);reject(Error('本机翻译准备超时，请稍后重试。'));},60000);
   this.pending.set(id,{resolve,reject,timer});
   this.child.stdio[3].write(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})})+'\0');
  });
 }
 async evaluate(expression){const r=await this.command('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true},this.sessionId);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??'本机翻译失败');return r.result?.value;}
 async request(action,payload){
  if(!['translation-status','translation-create','translation-run','translation-destroy'].includes(action))throw Error('无效的本机翻译请求');
  if(action==='translation-status'||action==='translation-create'){
   if(!/^[a-z]{2,3}$/.test(payload.sourceLanguage??'')||payload.targetLanguage!=='zh')throw Error('无效的翻译语言');
  }else if(typeof payload.id!=='string'||payload.id.length>80||action==='translation-run'&&(typeof payload.text!=='string'||payload.text.length>4000))throw Error('无效的翻译内容');
  await this.start();
  return this.evaluate(`(async()=>{
   const action=${JSON.stringify(action)},p=${JSON.stringify(payload)};
   const sessions=globalThis.__shenggeTranslationSessions??=new Map();
   if(action==='translation-status')return Translator.availability({sourceLanguage:p.sourceLanguage,targetLanguage:'zh'});
   if(action==='translation-create'){
    const translator=await Translator.create({sourceLanguage:p.sourceLanguage,targetLanguage:'zh'});
    const id=crypto.randomUUID();sessions.set(id,translator);return {id};
   }
   const translator=sessions.get(p.id);
   if(action==='translation-destroy'){translator?.destroy();sessions.delete(p.id);return null;}
   if(!translator)throw Error('翻译会话已结束，请重新开启中文译文。');
   return translator.translate(p.text);
  })()`);
 }
 stop(){const child=this.child;this.child=undefined;child?.kill('SIGTERM');for(const job of this.pending.values()){clearTimeout(job.timer);job.reject(Error('本机翻译服务已停止。'));}this.pending.clear();this.starting=undefined;this.sessionId=undefined;}
}
module.exports={TranslationService};
