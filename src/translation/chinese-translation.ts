import {standaloneDesktop} from '../core/config';
import {requestDesktopService} from '../extension/desktop-service';
import {languageCode} from '../captions/source-language';

type Session={translate:(text:string)=>Promise<string>;destroy:()=>void};
type Options={sourceLanguage:string;targetLanguage:string;monitor?:(m:EventTarget)=>void};
type Factory={availability:(options:Options)=>Promise<string>;create:(options:Options)=>Promise<Session>};

const desktopFactory:Factory={
 availability:async options=>requestDesktopService('translation-status',options),
 create:async options=>{
  const {id}=await requestDesktopService('translation-create',{sourceLanguage:options.sourceLanguage,targetLanguage:options.targetLanguage});
  return {translate:text=>requestDesktopService('translation-run',{id,text}),destroy:()=>{void requestDesktopService('translation-destroy',{id}).catch(()=>{});}};
 }
};
/** Direct source → Chinese translation. English-only grammar repairs and
 * previously saved English drafts must never feed this path. */
export class ChineseTranslation {
 private session?:Session;private source?:string;private generation=0;
 private cache=new Map<string,string>();private pending=new Map<string,Promise<string|undefined>>();
 constructor(private factory:Factory|undefined=standaloneDesktop?desktopFactory:(globalThis as unknown as {Translator?:Factory}).Translator){}
 get enabled(){return Boolean(this.session);}
 get activeLanguage(){return this.source;}
 get supported(){return Boolean(this.factory);}
 async canResume(language:string){
  const code=languageCode(language);if(!code||code==='zh')return false;
  try{return await this.factory?.availability({sourceLanguage:code,targetLanguage:'zh'})==='available';}catch{return false;}
 }
 async enable(language:string,onProgress?:(fraction:number)=>void){
  const code=languageCode(language);
  if(!code)throw Error('请先识别或选择原声语言，再开启中文译文。');
  if(code==='zh')throw Error('原声已经是中文，无需翻译。');
  if(!this.factory)throw Error('当前浏览器不支持本机翻译；原文字幕仍可使用。');
  this.disable();const generation=this.generation;
  let timer:ReturnType<typeof setTimeout>|undefined;
  // Create from the click handler so a first language-pack download retains
  // the browser's user activation. Old downloads may finish, but cannot attach.
  const created=this.factory.create({sourceLanguage:code,targetLanguage:'zh',...(onProgress?{monitor:(m:EventTarget)=>m.addEventListener('downloadprogress',e=>{
   if(generation===this.generation)onProgress(Number((e as Event&{loaded:number}).loaded));
  })}:{})}).then(session=>{
   if(generation!==this.generation){session.destroy();throw Error('翻译准备已取消。');}
   return session;
  });
  try{
   const session=await Promise.race([created,new Promise<never>((_,reject)=>{timer=setTimeout(()=>{
    if(generation===this.generation)this.generation++;
    reject(Error('中文翻译模型尚未就绪，请稍后重新开启；原文字幕和复读不受影响。'));
   },60000);})]);
   if(generation!==this.generation){session.destroy();return;}
   this.session=session;this.source=code;
  }finally{clearTimeout(timer);}
 }
 async translate(text:string,language?:string){
  if(!this.session||languageCode(language)!==this.source||!text.trim())return;
  const key=JSON.stringify([this.source,'zh',text]);
  if(this.cache.has(key))return this.cache.get(key);
  if(this.pending.has(key))return this.pending.get(key);
  const generation=this.generation,session=this.session;
  const task=(async()=>{
   const parts:string[]=[];
   // Separate source clauses so a language pack cannot silently drop the
   // later sentences of a newline-joined recognition result.
   for(const clause of text.split(/\n+/).map(s=>s.trim()).filter(Boolean)){
    if(generation!==this.generation)return;
    const part=(await session.translate(clause)).trim();
    if(!part||generation!==this.generation)return;
    parts.push(part);
   }
   const value=parts.join('\n');if(!value||value.length>4000)return;
   this.cache.set(key,value);if(this.cache.size>100)this.cache.delete(this.cache.keys().next().value!);
   return value;
  })().catch(()=>undefined).finally(()=>{if(this.pending.get(key)===task)this.pending.delete(key);});
  this.pending.set(key,task);return task;
 }
 disable(){this.generation++;this.session?.destroy();this.session=undefined;this.source=undefined;this.cache.clear();this.pending.clear();}
}
