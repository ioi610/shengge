import {MobileSession,mobileRecord,MobileRecord,MobileLine} from '../src/practice/mobile-session';
import {collectionLinks,VideoCollection} from '../src/records/video-collections';
import {formatTime} from '../src/core/domain';
type BridgeWindow=Window & typeof globalThis & {Shengge?:{postMessage:(s:string)=>void};webkit?:{messageHandlers:{shengge:{postMessage:(m:unknown)=>void}}};nativeReply:(id:number,data:unknown,error?:string)=>void;nativeEvent:(event:any)=>void};
const w=window as BridgeWindow;
let sequence=0;const pending=new Map<number,{resolve:(v:any)=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
function call(op:string,data:unknown={}):Promise<any>{return new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(()=>{pending.delete(id);reject(Error('操作超时，请重试'));},120000);pending.set(id,{resolve,reject,timer});const msg={id,op,data};if(w.webkit)w.webkit.messageHandlers.shengge.postMessage(msg);else if(w.Shengge)w.Shengge.postMessage(JSON.stringify(msg));else{clearTimeout(timer);pending.delete(id);reject(Error('请在声格应用内打开'));}});}
w.nativeReply=(id,data,error)=>{const p=pending.get(id);if(!p)return;clearTimeout(p.timer);pending.delete(id);error?p.reject(Error(error)):p.resolve(data);};
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
let history:MobileRecord[]=[],collections:VideoCollection[]=[],session:MobileSession|undefined,generation=0,run='',gap=0,position=0,duration=0,paused=true,ready=false,recognizing=false,full=false,restoring=false,polling=false,lastSave=0,caption=undefined as string|undefined,busy=false;
const input=(id:string)=>$(id) as HTMLInputElement;
let discoveryKeys=new Set<number>();
const language=()=>($('language') as HTMLSelectElement).value;
function note(e:unknown){$('note').textContent=e instanceof Error?e.message:String(e??'');}
function save(){if(session){const r=session.record;history=history.filter(x=>x.videoKey!==r.videoKey);history.unshift(r);}return call('save',{history,collections});}
function media(op:string,data:Record<string,unknown>={}){if(!session)throw Error('请打开视频');return call('media',{key:session.record.videoKey,op,...data});}
function action(fn:()=>Promise<unknown>){return async()=>{if(busy)return;busy=true;try{note('');await fn();await save();}catch(e){note(e);}finally{busy=false;render();}};}
function button(label:string,fn:()=>Promise<unknown>,title=label){const b=document.createElement('button');b.textContent=label;b.title=title;b.setAttribute('aria-label',title);b.onclick=action(fn);return b;}
function row(...items:HTMLElement[]){const e=document.createElement('div');e.className='row';e.append(...items);return e;}
function edit(title:string,name='',links=false):Promise<{name:string;links:string}|undefined>{return new Promise(resolve=>{const d=$('editor') as HTMLDialogElement;$('editor-title').textContent=title;input('name').value=name;$('links').hidden=!links;($('links') as HTMLTextAreaElement).value='';d.onclose=()=>resolve(d.returnValue==='save'?{name:input('name').value.trim(),links:($('links') as HTMLTextAreaElement).value}:undefined);d.showModal();});}
async function open(url:string){await stop(true);await save();generation++;session=new MobileSession(mobileRecord(url,history));ready=false;restoring=true;caption='';position=session.record.position;input('target').value=String(session.record.target);await call('open',{url:session.record.url,key:session.record.videoKey});render();}
async function stop(release=false){run='';gap=0;if(session){session.phase='idle';await media('stop').catch(()=>{});}recognizing=false;await call('recognition-stop',{retain:!release});}
async function discover(afterLast=false){if(!session)return;discoveryKeys=new Set(afterLast?session.record.lines.map(l=>l.startMs):[]);session.phase='discovering';run='';gap=0;await media('stop');if(afterLast)await media('seek',{from:session.record.lines.at(-1)!.endMs});recognizing=true;await call('recognition-start',{language:language(),key:session.record.videoKey});const s=await media('status');if(s.paused)await media('toggle');}
async function play(answer=false){const s=session;if(!s)return;if(!s.line){await discover();return;}if(recognizing){recognizing=false;await call('recognition-stop',{retain:true});}gap=0;const id=String(++sequence),g=generation;run=id;s.phase=answer?'answering':'playing';const range=s.range(answer);s.record.position=range.from;try{const state=await media('range',{run:id,...range});if(g!==generation)return;if(!state.ready)throw Error('请先在原站播放正片');}catch(e){if(g===generation){run='';s.phase='idle';}throw e;}await save();render();}
async function advance(){const s=session!;if(s.next())await play();else if(s.mode==='shadow'&&duration>s.record.lines.at(-1)!.endMs+300)await discover(true);else {s.phase='idle';note(s.mode==='cue'?'本轮接话完成':'已到最后一句');}}
function render(){
 const s=session;$('library').hidden=!!s;$('practice').hidden=!s;$('home').hidden=!s;$('fullscreen').hidden=!s;$('title').textContent=s?.record.title??'声格';
 if(!s){const h=$('history');h.replaceChildren();for(const r of history){h.append(button(r.title,()=>open(r.url)));}renderCollections();return;}
 $('shadow').classList.toggle('active',s.mode==='shadow');$('cue').classList.toggle('active',s.mode==='cue');$('rating').hidden=s.phase!=='rating';$('play').textContent=s.phase==='waiting'?'听原声':paused&&s.phase!=='gap'?'▶':'Ⅱ';
 for(const id of ['play','shadow','cue','finish','site','recognize','review'])($(id) as HTMLButtonElement).disabled=!ready;
 for(const id of ['restart','master','extra','previous','next'])($(id) as HTMLButtonElement).disabled=!ready||!s.line;
 $('progress').style.width=`${s.record.lines.length?s.completed/s.record.lines.length*100:0}%`;
 $('status').textContent=s.phase==='gap'?'轮到你跟读':s.phase==='waiting'?'接下一句':s.phase==='discovering'?'识别视频中的对白…':`${Math.min(s.record.current+1,s.record.lines.length)} / ${s.record.lines.length}  ·  ${s.mode==='shadow'?`${s.record.counts[s.key]??0}/${s.required()} 遍`:`已掌握 ${s.completed}`}`;
 const list=$('lines');list.replaceChildren();s.record.lines.forEach((line,i)=>{const text=s.visible(i)?line.text??'': '•••';const b=button(`${formatTime(line.startMs)}  ${text}`,async()=>{await stop();s.record.current=s.mode==='cue'?Math.max(1,i):i;await play();});b.classList.toggle('active',i===s.record.current);list.append(b);});
}
function renderCollections(){const host=$('collections');host.replaceChildren();for(const c of collections){const card=document.createElement('div');card.className='card';const title=document.createElement('strong');title.textContent=c.name;card.append(row(title,button('改名',async()=>{const v=await edit('合集名称',c.name);if(v?.name)c.name=v.name;}),button('＋',async()=>{const v=await edit('添加视频','',true);if(!v)return;const seen=new Set(c.videos.map(v=>v.videoKey));for(const video of collectionLinks(v.links))if(!seen.has(video.videoKey)){c.videos.push({...video,title:`第 ${c.videos.length+1} 集`});seen.add(video.videoKey);}}),button('删除',async()=>{if(confirm('删除合集？视频学习记录会保留。'))collections=collections.filter(v=>v.id!==c.id);})));c.videos.forEach((v,i)=>card.append(row(button(v.title,()=>open(v.url)),button('改名',async()=>{const n=await edit('本集名称',v.title);if(n?.name)v.title=n.name;}),button('↑',async()=>{if(i>0)[c.videos[i-1],c.videos[i]]=[c.videos[i],c.videos[i-1]];},'上移'),button('×',async()=>{if(confirm('从合集移除此集？'))c.videos.splice(i,1);},'移出合集'))));host.append(card);}}
$('open').onsubmit=e=>{e.preventDefault();void action(()=>open(input('link').value))();};
$('create').onclick=action(async()=>{const v=await edit('新建合集','',true);if(!v)return;if(!v.name)throw Error('请输入合集名称');const now=Date.now();collections.unshift({id:crypto.randomUUID(),name:v.name,color:0,createdAt:now,updatedAt:now,videos:collectionLinks(v.links).map((x,i)=>({...x,title:`第 ${i+1} 集`}))});});
$('home').onclick=action(async()=>{await stop(true);await save();session=undefined;generation++;full=false;document.body.classList.remove('compact');document.documentElement.classList.remove('compact');await call('close');});
$('fullscreen').onclick=action(async()=>{full=!full;document.body.classList.toggle('compact',full);document.documentElement.classList.toggle('compact',full);await call('fullscreen',{enabled:full});});
$('shadow').onclick=action(async()=>{await stop();session!.setMode('shadow');await play();});
$('cue').onclick=action(async()=>{session!.setMode('cue');await stop();await play();});
$('finish').onclick=action(async()=>{session!.finishStage();await stop();await play();});
$('play').onclick=action(async()=>{const s=session!;if(s.mode==='watch'){await media('toggle');return;}if(['playing','answering','gap','discovering'].includes(s.phase)){await stop();return;}await play(s.phase==='waiting'||s.phase==='rating');});
$('review').onclick=action(async()=>{await stop();session!.reviewStuck();await play();});
$('restart').onclick=action(async()=>{if(!confirm('清零本句次数并重播？'))return;await stop();session!.restart();await play();});
$('master').onclick=action(async()=>{await stop();const s=session!;if(s.mode==='cue'){if(s.rate('skip'))await play();return;}if(s.master())await play();});
$('extra').onclick=action(async()=>{session!.extra();await play();});
$('previous').onclick=action(async()=>{await stop();session!.record.current=Math.max(session!.mode==='cue'?1:0,session!.record.current-1);await play();});
$('next').onclick=action(async()=>{await stop();await advance();});
$('recognize').onclick=action(async()=>{await stop();session!.setMode('watch');await discover();});
$('site').onclick=action(()=>media('site'));
input('target').onchange=action(async()=>{const n=Number(input('target').value);if(!Number.isInteger(n)||n<1||n>100)throw Error('次数为 1–100');session!.record.target=n;session!.record.targets={};session!.record.firstStageCompleted=false;});
input('captions').onchange=()=>{caption=undefined;void call('caption',{text:'',translation:''}).catch(note);};input('translation').onchange=()=>{const text=caption??'';caption=undefined;if(!input('translation').checked)void call('caption',{text,translation:''}).catch(note);};
for(const b of document.querySelectorAll<HTMLButtonElement>('[data-rating]'))b.onclick=action(async()=>{if(session!.rate(b.dataset.rating as 'can'|'stuck'|'skip'))await play();else{session!.phase='idle';note('接话完成');}});
async function poll(){if(!session||polling||busy)return;polling=true;const s=session,g=generation;try{
 const state=await media('status',{tracks:true});if(g!==generation)return;const wasReady=ready;ready=!!state.ready;if(!ready)return;position=state.position;duration=state.duration;paused=state.paused;
 if(restoring){restoring=false;if(s.record.position>0&&s.record.position<duration){await media('seek',{from:s.record.position});return;}}
 if(state.title&&s.record.title===s.record.url)s.record.title=state.title;
 const before=s.record.lines.length;s.addLines(state.cues??[],duration);
 if(s.mode==='watch')s.record.position=position;
 if(state.result?.run===run&&run){if(state.result.state==='finished'){run='';s.finished();if(s.phase==='gap')gap=Date.now()+Math.min(10000,Math.max(2000,(s.line.endMs-s.line.startMs)));await save();render();}else if(state.result.state==='interrupted'){run='';s.phase='idle';note('播放中断，点击播放继续');render();}}
 if(gap&&Date.now()>=gap){gap=0;if(s.afterGap())await play();else if(duration>s.record.lines.at(-1)!.endMs+300)await discover(true);else {s.phase='idle';note('已掌握当前对白，可进入接话');render();}}
 const line=s.caption(position),text=input('captions').checked?line?.text??'':'';
 if(text!==caption){caption=text;await call('caption',{text,translation:input('translation').checked?line?.chineseText??'':''});
  if(text&&input('translation').checked&&line&&!line.chineseText){void call('translate',{text,language:line.language??language()}).then(async translated=>{line.chineseText=translated;if(g===generation&&caption===text&&input('captions').checked&&input('translation').checked)await call('caption',{text,translation:translated});}).catch(e=>{if(g===generation&&input('translation').checked)note(e);});}
 }
 if(before!==s.record.lines.length&&s.mode==='shadow'&&s.phase==='discovering'){const next=s.record.lines.findIndex(l=>!discoveryKeys.has(l.startMs));if(next>=0){s.record.current=next;await play();}}
 if(before!==s.record.lines.length||ready!==wasReady)render();
 if(Date.now()-lastSave>5000){lastSave=Date.now();await save();}
}catch(e){if(ready)note(e);}finally{polling=false;}}
w.nativeEvent=event=>{if(event.type==='suspend'){void stop(true).then(save).catch(note);return;}if(event.type==='fullscreen'){full=event.enabled;document.body.classList.toggle('compact',full);document.documentElement.classList.toggle('compact',full);return;}if(!session||event.key!==session.record.videoKey)return;if(event.type==='error'){recognizing=false;session.phase='idle';note(event.message);render();return;}if(event.type==='lines'){session.addLines(event.lines as MobileLine[],duration||Infinity);void save().catch(note);if(session.mode==='shadow'&&session.phase==='discovering'){const next=session.record.lines.findIndex(l=>!discoveryKeys.has(l.startMs));if(next>=0){session.record.current=next;void play().catch(note);}}else if(recognizing&&session.mode==='watch')void media('status').then(s=>s.paused?media('toggle'):null).catch(note);render();}};
void call('ready').then(data=>{history=data.history??[];collections=data.collections??[];render();setInterval(()=>void poll(),220);}).catch(note);
