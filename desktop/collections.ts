import {collectionLinks,VideoCollections,type VideoCollection,type CollectionVideo} from '../src/records/video-collections';
import {extensionClient} from '../src/records/client';

const colors=['青绿','珊瑚','紫色','暮蓝'];
const playIcon='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5 10 7-10 7V5Z" fill="currentColor"/></svg>';
const collectionIcon='<svg viewBox="0 0 80 80" fill="none" aria-hidden="true"><rect x="20" y="12" width="48" height="37" rx="9" stroke="currentColor" stroke-width="2" opacity=".35"/><rect x="12" y="21" width="52" height="40" rx="10" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="2"/><path d="m33 32 14 9-14 9V32Z" fill="currentColor"/></svg>';
function element<K extends keyof HTMLElementTagNameMap>(tag:K,className='',text=''){const el=document.createElement(tag);el.className=className;if(text)el.textContent=text;return el;}
function button(label:string,action:()=>void,className=''){const el=element('button',className,label);el.type='button';el.onclick=action;return el;}
function iconButton(symbol:string,label:string,action:()=>void){const el=button(symbol,action,'icon-button');el.title=label;el.setAttribute('aria-label',label);return el;}
function art(color:number){const el=element('div','collection-art');el.dataset.color=String(color);el.innerHTML=collectionIcon;return el;}

export function mountCollections(){
 const library=new VideoCollections(),grid=document.querySelector<HTMLElement>('#collection-grid')!,detail=document.querySelector<HTMLElement>('#collection-detail')!,home=document.querySelector<HTMLElement>('#home-content')!;
 const notice=document.querySelector<HTMLElement>('#notice')!;let all:VideoCollection[]=[],loading=false,epoch=0;
 const report=(error:unknown)=>{notice.textContent=error instanceof Error?error.message:'保存失败，请重试。';};
 const activeId=()=>new URLSearchParams(location.hash.slice(1)).get('collection');
 const navigate=(id?:string)=>{location.hash=id?'collection='+encodeURIComponent(id):'';};
 async function refresh(){const version=++epoch;try{const values=await library.list();if(version!==epoch)return;all=values;render();}catch(e){report(e);}}
 async function update(action:()=>Promise<unknown>){if(loading)return;loading=true;detail.setAttribute('aria-busy','true');try{await action();await refresh();}catch(e){report(e);}finally{loading=false;detail.removeAttribute('aria-busy');}}
 function modal(heading:string,fields:(form:HTMLFormElement)=>void,save:(form:HTMLFormElement)=>Promise<void>,submit='保存',danger=false){
  const dialog=element('dialog','library-dialog');dialog.setAttribute('aria-label',heading);
  const form=element('form','library-form'),top=element('div','library-heading');top.append(element('h2','',heading),iconButton('×','关闭',()=>dialog.close()));
  form.append(top);fields(form);const error=element('p','form-error');error.setAttribute('role','alert');
  const actions=element('div','dialog-actions'),cancel=button('取消',()=>dialog.close(),'quiet'),confirm=element('button',danger?'danger':'accent',submit);confirm.type='submit';actions.append(cancel,confirm);form.append(error,actions);dialog.append(form);document.body.append(dialog);
  let saving=false;form.onsubmit=event=>{event.preventDefault();if(saving)return;saving=true;confirm.disabled=true;cancel.disabled=true;error.textContent='';void save(form).then(()=>dialog.close()).catch(e=>{error.textContent=e instanceof Error?e.message:'保存失败，请重试。';}).finally(()=>{saving=false;confirm.disabled=false;cancel.disabled=false;});};
  dialog.addEventListener('cancel',e=>{if(saving)e.preventDefault();});dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 }
 function nameField(form:HTMLFormElement,value='',label='合集名称',max=80){const wrap=element('label','field-label',label),input=element('input');input.name='name';input.value=value;input.required=true;input.maxLength=max;input.placeholder=label==='合集名称'?'例如：孤独的美食家':'例如：第 01 集 · 初次见面';input.autofocus=true;wrap.append(input);form.append(wrap);}
 function palette(form:HTMLFormElement,color=0){const group=element('fieldset','cover-colors');group.append(element('legend','','封面颜色'));for(const [i,label]of colors.entries()){const wrap=element('label','color-choice');wrap.dataset.color=String(i);const radio=element('input');radio.type='radio';radio.name='color';radio.value=String(i);radio.checked=i===color;radio.setAttribute('aria-label',label);wrap.append(radio,element('span'));group.append(wrap);}form.append(group);}
 function linksField(form:HTMLFormElement,optional=false,existing:CollectionVideo[]=[]){
  const wrap=element('label','field-label',optional?'视频链接（可稍后添加）':'视频链接'),input=element('textarea');input.name='links';input.rows=3;input.placeholder='粘贴视频链接，每行一个';input.required=!optional;input.spellcheck=false;wrap.append(input);
  const preview=element('div','episode-name-preview'),drafts=new Map<string,string>(),known=new Set(existing.map(v=>v.videoKey));let current:string[]=[];
  const renderNames=()=>{preview.replaceChildren();current=[];let links:ReturnType<typeof collectionLinks>;try{links=collectionLinks(input.value);}catch{return;}
   const fresh=links.filter(v=>!known.has(v.videoKey));if(!fresh.length)return;preview.append(element('h3','','每集名称'));
   fresh.forEach((v,i)=>{current.push(v.videoKey);const row=element('label','episode-name-item'),meta=element('span','episode-draft-meta');meta.append(element('span','',String(i+1).padStart(2,'0')),element('span','draft-url',v.url));meta.title=v.url;
    const name=element('input');name.type='text';name.maxLength=160;name.required=true;name.setAttribute('aria-label',`第 ${i+1} 个视频名称`);name.value=drafts.get(v.videoKey)??`第 ${String(existing.length+i+1).padStart(2,'0')} 集`;drafts.set(v.videoKey,name.value);name.oninput=()=>drafts.set(v.videoKey,name.value);row.append(meta,name);preview.append(row);
   });
  };
  input.oninput=renderNames;form.append(wrap,preview);return ()=>Object.fromEntries(current.map(key=>[key,drafts.get(key)!]));
 }
 const value=(form:HTMLFormElement,name:string)=>String(new FormData(form).get(name)??'');
 function create(){let names=()=>({});modal('新建合集',form=>{nameField(form);palette(form,all.length%4);names=linksField(form,true);},async form=>{const c=await library.create(value(form,'name'),Number(value(form,'color')),value(form,'links'),names());await refresh();navigate(c.id);},'创建合集');}
 function edit(c:VideoCollection){modal('编辑合集',form=>{nameField(form,c.name);palette(form,c.color);},async form=>{await library.rename(c.id,value(form,'name'),Number(value(form,'color')));await refresh();});}
 function add(c:VideoCollection){let names=()=>({});modal('添加视频',form=>{names=linksField(form,false,c.videos);},async form=>{const before=c.videos.length;const saved=await library.add(c.id,value(form,'links'),names());await refresh();notice.textContent=saved.videos.length===before?'这些视频已在合集中。':`已添加 ${saved.videos.length-before} 个视频`;},'添加');}
 function renameVideo(c:VideoCollection,v:CollectionVideo){modal('修改集名',form=>nameField(form,v.title,'视频名称',160),async form=>{await library.renameVideo(c.id,v.videoKey,value(form,'name'));await refresh();});}
 function remove(c:VideoCollection,v?:CollectionVideo){modal(v?'移出合集':'删除合集',form=>{form.append(element('p','delete-message',v?`将「${v.title}」移出这个合集？`:`删除「${c.name}」？`),element('p','muted','视频的学习记录会保留。'));},async()=>{if(v)await library.removeVideo(c.id,v.videoKey);else await library.delete(c.id);await refresh();if(!v)navigate();},v?'移出':'删除',true);}
 async function play(v:CollectionVideo){if(loading)return;loading=true;notice.textContent='';const client=extensionClient();try{
  await client.hello();const records=await client.call('LIST_RECORDS',{videoKey:v.videoKey,limit:1});const target=new URL(v.url);if(records.clips[0])target.hash='shengge='+encodeURIComponent(records.clips[0].id);location.assign(target.href);
 }catch(e){report(e);loading=false;}finally{void client.dispose();}}
 function render(){
  grid.replaceChildren();for(const c of all){const card=button('',()=>navigate(c.id),'collection-card');card.setAttribute('aria-label',`打开合集：${c.name}`);const cover=art(c.color),badge=element('span','collection-play');badge.innerHTML=playIcon;cover.append(badge);card.append(cover,element('strong','collection-name',c.name),element('span','muted',`${c.videos.length} 个视频`));grid.append(card);}
  const newCard=button('',create,'collection-card create-collection');newCard.append(element('div','collection-art','＋'),element('strong','collection-name','新建合集'));grid.append(newCard);
  const c=all.find(c=>c.id===activeId());home.hidden=!!c;detail.hidden=!c;detail.replaceChildren();if(!c)return;
  detail.append(button('‹  我的合集',()=>navigate(),'library-back'));
  const hero=element('div','collection-hero'),info=element('div','collection-info');info.append(element('p','eyebrow','视频合集'),element('h1','',c.name),element('p','muted',`${c.videos.length} 个视频`));
  const actions=element('div','collection-actions'),start=button('播放',()=>{if(c.videos[0])void play(c.videos[0]);},'accent');start.disabled=!c.videos.length;const startIcon=element('span','play-icon');startIcon.innerHTML=playIcon;start.prepend(startIcon);actions.append(start,button('＋ 添加视频',()=>add(c)),iconButton('✎','编辑合集',()=>edit(c)),iconButton('⋯','删除合集',()=>remove(c)));info.append(actions);hero.append(art(c.color),info);detail.append(hero);
  if(!c.videos.length){const empty=element('div','collection-empty');empty.append(element('span','empty-symbol','＋'),element('p','','把第一集放进来'),button('添加视频',()=>add(c),'accent'));detail.append(empty);return;}
  const list=element('ol','episode-list');list.setAttribute('aria-label','合集视频');
  c.videos.forEach((v,i)=>{const row=element('li','episode-row'),launch=button('',()=>void play(v),'episode-launch');launch.setAttribute('aria-label',`播放：${v.title}`);const number=element('span','episode-number',String(i+1).padStart(2,'0')),label=element('span','episode-label');label.append(element('strong','',v.title),element('span','episode-source',v.videoKey.startsWith('bilibili:')?'bilibili':'YouTube'));const glyph=element('span','episode-play');glyph.innerHTML=playIcon;launch.append(number,label,glyph);launch.title=v.url;
   const tools=element('div','episode-tools'),up=iconButton('↑',`上移：${v.title}`,()=>void update(()=>library.move(c.id,v.videoKey,-1))),down=iconButton('↓',`下移：${v.title}`,()=>void update(()=>library.move(c.id,v.videoKey,1)));up.disabled=i===0;down.disabled=i===c.videos.length-1;const rename=button('改名',()=>renameVideo(c,v),'episode-rename');rename.setAttribute('aria-label',`修改集名：${v.title}`);tools.append(up,down,rename,iconButton('×',`移出：${v.title}`,()=>remove(c,v)));row.append(launch,tools);list.append(row);
  });detail.append(list);
 }
 window.addEventListener('hashchange',()=>{notice.textContent='';render();window.scrollTo({top:0});});
 window.addEventListener('focus',()=>{if(!document.querySelector('dialog[open]'))void refresh();});
 document.querySelector<HTMLButtonElement>('#home')!.addEventListener('click',()=>navigate());
 void refresh();window.addEventListener('pagehide',()=>void library.close(),{once:true});
}
