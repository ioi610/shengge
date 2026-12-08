import type {Reading} from './visual-turns';
type Box={top:number;height:number;left:number;width:number};
type Frame=Reading&{box?:Box};
const normalized=(text:string)=>text.replace(/[\s\p{P}]/gu,'');
const sameRow=(a:Box,b:Box)=>Math.abs(a.top+a.height-b.top-b.height)<=Math.max(3,a.height*.2)&&b.height>=a.height*.8&&b.height<=a.height*1.25;

/** Pure kanji cannot identify Japanese by script. Require a previously repeated
 * kana row in this video, the same vertical band, and independent audio-language
 * evidence. This is geometry evidence, never a dictionary of expected phrases. */
export class PrintedJapaneseRow {
 private candidate?:{box:Box;text:string;first:number;last:number;hits:number};
 private anchor?:{box:Box;at:number};
 private last=-Infinity;private geometry='';
 reset(){this.candidate=undefined;this.anchor=undefined;this.last=-Infinity;this.geometry='';}
 observe(time:number,read:Frame|undefined,geometry:string,audioJapanese:boolean):Reading|undefined{
  if(!Number.isFinite(time))return read;
  // Recognition may hear beyond a sentence and rewind to its end for the
  // next pass. Keep evidence already observed BEFORE that rewind point.
  if(this.geometry!==geometry||time<(this.anchor?.at??this.last)-200||time-this.last>20000)this.reset();
  else if(time<this.last-200)this.candidate=undefined;
  this.geometry=geometry;this.last=time;
  if(this.anchor&&time-this.anchor.at>15000)this.anchor=undefined;
  if(!read)return;
  // Ordinary caption evidence remains usable without layout metadata, but it
  // cannot establish or consume a geometric source-language witness.
  if(!read.box||![read.box.top,read.box.height,read.box.left,read.box.width].every(Number.isFinite)||read.box.height<=0||read.box.width<=0)return read;
  const text=normalized(read.text);
  const kanaCount=(text.match(/[\p{Script=Hiragana}\p{Script=Katakana}]/gu)??[]).length;
  if(read.confidence>=.96&&read.min>=.8&&kanaCount>=3&&kanaCount>=text.length*.25&&text.length>=6&&
     /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]+$/u.test(text)){
   const prior=this.candidate;
   if(prior&&prior.text===text&&sameRow(prior.box,read.box)&&time>prior.last&&time-prior.last<=800){
    prior.last=time;prior.hits++;
    if(prior.hits>=2&&time-prior.first>=120)this.anchor={box:{...read.box},at:time};
   }else this.candidate={box:{...read.box},text,first:time,last:time,hits:1};
  }
  const trusted=audioJapanese&&this.anchor&&sameRow(this.anchor.box,read.box)&&
   read.confidence>=.97&&read.min>=.8&&/^[\p{Script=Han}々]{2,12}$/u.test(text);
  return trusted?{...read,originalJapaneseRow:true}:read;
 }
}
