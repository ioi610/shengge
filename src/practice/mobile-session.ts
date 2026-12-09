import {resolveSource} from '../core/domain';
import {promptEnd} from './training-flow';
export type MobileLine={startMs:number;endMs:number;text?:string;language?:string;chineseText?:string};
export type MobileRecord={videoKey:string;url:string;title:string;lines:MobileLine[];position:number;current:number;target:number;counts:Record<string,number>;ratings:Record<string,string>;mastered?:Record<string,boolean>;revealed?:Record<string,boolean>;targets?:Record<string,number>;firstStageCompleted?:boolean};
export type MobileMode='watch'|'shadow'|'cue';
export type MobilePhase='idle'|'playing'|'gap'|'waiting'|'answering'|'rating'|'discovering';
export function mobileRecord(input:string,history:MobileRecord[]):MobileRecord{
 const source=resolveSource(input),old=history.find(v=>v.videoKey===source.videoKey);
 return old?structuredClone(old):{...source,title:source.url,lines:[],position:0,current:0,target:3,counts:{},ratings:{},mastered:{},revealed:{}};
}
export class MobileSession {
 mode:MobileMode='watch';phase:MobilePhase='idle';private reviewKeys?:Set<string>;
 constructor(public record:MobileRecord){record.mastered??={};record.revealed??={};record.targets??={};record.current=Math.max(0,Math.min(record.current,record.lines.length-1));if(record.firstStageCompleted)this.mode='cue';}
 get line(){return this.record.lines[this.record.current];}
 get key(){return String(this.line?.startMs);}
 required(line=this.line){return this.record.targets?.[String(line?.startMs)]??this.record.target;}
 get completed(){return this.record.lines.filter(l=>this.record.mastered?.[String(l.startMs)]||(this.record.counts[String(l.startMs)]??0)>=this.required(l)).length;}
 get revealed(){return Boolean(this.record.revealed?.[this.key]||this.record.ratings[this.key]);}
 visible(i:number){const r=this.record,l=r.lines[i];return this.mode!=='cue'||i<r.current||!!r.revealed?.[String(l.startMs)]||!!r.ratings[String(l.startMs)];}
 caption(position:number){if(this.mode==='watch')return this.record.lines.find(l=>l.startMs<=position&&position<l.endMs);if(this.mode==='cue'&&(this.phase==='playing'||!this.revealed))return this.record.lines[Math.max(0,this.record.current-1)];return this.line;}
 range(answer=false){
  const r=this.record;if(!this.line)throw Error('正在寻找下一句对白');
  if(this.mode==='cue'&&!answer){if(r.current<1)throw Error('接话需要至少两句对白');const cue=r.lines[r.current-1];return {from:cue.startMs,to:promptEnd(cue.startMs,cue.endMs,this.line.startMs,true)};}
  if(answer&&this.mode==='cue')r.revealed![this.key]=true;
  return {from:this.line.startMs,to:this.line.endMs};
 }
 setMode(mode:MobileMode){
  if(mode==='cue'){
   if(this.record.lines.length<2)throw Error('至少识别两句后才能接话');
   const i=this.record.lines.findIndex((l,i)=>i>0&&!this.record.ratings[String(l.startMs)]);
   const index=i<1?1:i;
   const prior=this.record.current;this.record.current=index;
   try{const cue=this.record.lines[index-1];promptEnd(cue.startMs,cue.endMs,this.line.startMs,true);}catch(e){this.record.current=prior;throw e;}
  }
  this.mode=mode;this.phase='idle';this.reviewKeys=undefined;
 }
 finishStage(){this.setMode('cue');this.record.firstStageCompleted=true;for(const l of this.record.lines)this.record.mastered![String(l.startMs)]=true;}
 restart(){if(!this.line)return;this.record.counts[this.key]=0;delete this.record.mastered![this.key];delete this.record.ratings[this.key];delete this.record.revealed![this.key];delete this.record.targets![this.key];this.record.firstStageCompleted=false;this.phase='idle';}
 master(){if(!this.line)return;this.record.mastered![this.key]=true;return this.next();}
 extra(){if(!this.line)return;this.record.targets![this.key]=Math.max(this.required(),this.record.counts[this.key]??0)+1;delete this.record.mastered![this.key];this.record.firstStageCompleted=false;}
 reviewStuck(){const r=this.record,indices=r.lines.map((l,i)=>i>0&&r.ratings[String(l.startMs)]==='stuck'?i:-1).filter(i=>i>=0);if(!indices.length)throw Error('没有需要重练的句子');const i=indices[0];promptEnd(r.lines[i-1].startMs,r.lines[i-1].endMs,r.lines[i].startMs,true);this.mode='cue';this.phase='idle';this.reviewKeys=new Set(indices.map(i=>String(r.lines[i].startMs)));r.current=i;}
 next(){if(this.reviewKeys){const i=this.record.lines.findIndex((l,i)=>i>this.record.current&&this.reviewKeys!.has(String(l.startMs)));if(i<0)return false;this.record.current=i;return true;}if(this.record.current+1<this.record.lines.length){this.record.current++;return true;}return false;}
 finished(){
  if(this.mode==='cue'){this.phase=this.phase==='answering'?'rating':'waiting';return;}
  if(this.mode==='shadow'&&this.line){this.record.counts[this.key]=(this.record.counts[this.key]??0)+1;this.phase='gap';}
 }
 afterGap(){if((this.record.counts[this.key]??0)<this.required()&&!this.record.mastered![this.key])return true;return this.next();}
 rate(value:'can'|'stuck'|'skip'){if(this.phase!=='rating'&&value!=='skip')throw Error('请先听原声核对');this.record.ratings[this.key]=value;if(value==='skip')this.record.mastered![this.key]=true;return this.next();}
 addLines(rows:MobileLine[],duration=Infinity){
  const r=this.record,selected=this.line?.startMs;
  for(const l of rows){
   if(!Number.isFinite(l.startMs)||!Number.isFinite(l.endMs)||l.startMs<0||l.endMs<=l.startMs||l.endMs>duration+100||!l.text?.trim())continue;
   if(r.lines.some(x=>x.startMs<l.endMs&&x.endMs>l.startMs))continue;
   r.lines.push({...l,text:l.text.trim().slice(0,2000)});r.firstStageCompleted=false;
  }
  r.lines.sort((a,b)=>a.startMs-b.startMs);if(selected!==undefined)r.current=Math.max(0,r.lines.findIndex(l=>l.startMs===selected));
 }
}
