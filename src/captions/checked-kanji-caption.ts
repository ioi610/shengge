import type {Transcript} from './background-captions';
import {languageCode} from './source-language';
const key=(s:string)=>s.normalize('NFKC').replace(/[\s\p{P}]/gu,'');
/** An unlocated all-kanji print is only a proposal. An automatic audio decode
 * must independently read the entire same phrase in the observed interval.
 * This validates one utterance, never the language of the rest of the video. */
export function checkedKanjiCaption(text:string,result:Transcript|undefined,start:number,end:number,duration:number){
 const printed=key(text);
 if(!/^[\p{Script=Han}々]{2,12}$/u.test(printed)||languageCode(result?.language)!=='ja'||
    ![start,end,duration].every(Number.isFinite)||start<0||end<=start||duration<end)return false;
 const overlapping=result!.segments.filter(r=>r.startMs<end&&r.endMs>start);
 if(overlapping.length!==1)return false;
 const r=overlapping[0];
 return r.timing==='aligned'&&(r.confidence??0)>=.85&&key(r.text)===printed&&
  r.startMs>=start&&r.endMs<=end&&r.endMs-r.startMs>=120&&!!r.words?.length&&
  key(r.words.map(w=>w.text).join(''))===printed&&r.words.every((w,i)=>
   Number.isFinite(w.startMs)&&Number.isFinite(w.endMs)&&w.startMs>=r.startMs&&w.endMs>w.startMs&&w.endMs<=r.endMs&&(!i||w.startMs>=r.words![i-1].startMs));
}
