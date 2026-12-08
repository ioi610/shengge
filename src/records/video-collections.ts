import {resolveSource} from '../core/domain';
export type CollectionVideo={videoKey:string;url:string;title:string};
export type VideoCollection={id:string;name:string;color:number;videos:CollectionVideo[];createdAt:number;updatedAt:number};
const title=(value:string,max:number)=>{const text=value.trim();if(!text||text.length>max)throw Error(`请输入 1–${max} 字的名称。`);return text;};
export function collectionLinks(value:string):Omit<CollectionVideo,'title'>[]{
 const lines=value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(lines.length>200)throw Error('一次最多添加 200 个视频链接。');
 const seen=new Set<string>();return lines.flatMap((line,index)=>{
  try{const {videoKey,url}=resolveSource(line);if(seen.has(videoKey))return [];seen.add(videoKey);return [{videoKey,url}];}
  catch{throw Error(`第 ${index+1} 行不是有效的 Bilibili 或 YouTube 视频链接。`);}
 });
}
/** User-authored library metadata lives separately from learning records.
 * Read-modify-write operations share an IDB transaction, including across windows. */
export class VideoCollections {
 private db:Promise<IDBDatabase>;
 constructor(name='shengge-library-v1'){
  this.db=new Promise((resolve,reject)=>{const request=indexedDB.open(name,1);
   request.onupgradeneeded=()=>request.result.createObjectStore('collections',{keyPath:'id'});
   request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>db.close();resolve(db);};
   request.onerror=()=>reject(request.error);
   request.onblocked=()=>reject(Error('请关闭其他声格窗口后重试。'));
  });
 }
 async list():Promise<VideoCollection[]>{
  const db=await this.db;return new Promise((resolve,reject)=>{const tx=db.transaction('collections'),q=tx.objectStore('collections').getAll();tx.oncomplete=()=>resolve(q.result.sort((a,b)=>b.createdAt-a.createdAt||a.id.localeCompare(b.id)));tx.onabort=tx.onerror=()=>reject(tx.error??Error('无法读取合集。'));});
 }
 private async write<T>(change:(store:IDBObjectStore,done:(result:T)=>void,fail:(error:unknown)=>void)=>void):Promise<T>{
  const db=await this.db;return new Promise((resolve,reject)=>{const tx=db.transaction('collections','readwrite');let result:T,error:unknown;
   tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error??tx.error??Error('合集保存失败，请重试。'));tx.onerror=()=>{};
   try{change(tx.objectStore('collections'),value=>{result=value;},e=>{error=e;tx.abort();});}catch(e){error=e;tx.abort();}
  });
 }
 private change(id:string,edit:(value:VideoCollection)=>void){
  return this.write<VideoCollection>((store,done,fail)=>{const q=store.get(id);q.onsuccess=()=>{try{
   if(!q.result)throw Error('这个合集已被删除，请返回首页。');
   const value=q.result as VideoCollection;edit(value);value.updatedAt=Date.now();store.put(value);done(value);
  }catch(e){fail(e);}};});
 }
 create(name:string,color=0,links='',names:Record<string,string>={}){
  const label=title(name,80),parsed=collectionLinks(links);
  const named=new Map(parsed.filter(v=>names[v.videoKey]!==undefined).map(v=>[v.videoKey,title(names[v.videoKey],160)]));
  if(!Number.isInteger(color)||color<0||color>3)throw Error('请选择一种封面颜色。');
  const now=Date.now(),value:VideoCollection={id:crypto.randomUUID(),name:label,color,videos:parsed.map((v,i)=>({...v,title:named.get(v.videoKey)??`第 ${String(i+1).padStart(2,'0')} 集`})),createdAt:now,updatedAt:now};
  return this.write<VideoCollection>((store,done)=>{store.add(value);done(value);});
 }
 rename(id:string,name:string,color:number){const label=title(name,80);if(!Number.isInteger(color)||color<0||color>3)throw Error('请选择一种封面颜色。');return this.change(id,c=>{c.name=label;c.color=color;});}
 add(id:string,links:string,names:Record<string,string>={}){const parsed=collectionLinks(links);if(!parsed.length)throw Error('请先粘贴视频链接。');const named=new Map(parsed.filter(v=>names[v.videoKey]!==undefined).map(v=>[v.videoKey,title(names[v.videoKey],160)]));return this.change(id,c=>{
  const seen=new Set(c.videos.map(v=>v.videoKey));for(const v of parsed)if(!seen.has(v.videoKey)){seen.add(v.videoKey);c.videos.push({...v,title:named.get(v.videoKey)??`第 ${String(c.videos.length+1).padStart(2,'0')} 集`});}
 });}
 renameVideo(id:string,key:string,name:string){const label=title(name,160);return this.change(id,c=>{const v=c.videos.find(v=>v.videoKey===key);if(v)v.title=label;});}
 move(id:string,key:string,direction:-1|1){return this.change(id,c=>{const index=c.videos.findIndex(v=>v.videoKey===key),next=index+direction;if(index>=0&&next>=0&&next<c.videos.length)[c.videos[index],c.videos[next]]=[c.videos[next],c.videos[index]];});}
 removeVideo(id:string,key:string){return this.change(id,c=>{c.videos=c.videos.filter(v=>v.videoKey!==key);});}
 delete(id:string){return this.write<void>((store,done)=>{store.delete(id);done();});}
 async close(){(await this.db).close();}
}
