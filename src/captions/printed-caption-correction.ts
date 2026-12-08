import type {Caption} from './background-captions';
import {languageCode} from './source-language';

/** A stable contemporaneous printed phrase may correct ONE voicing mark in
 * an already recognized long phrase. Never append text, change its timing,
 * or expose the rest of an open on-screen line at a speaker boundary. */
export function correctPrintedCaption(caption:Caption|undefined,printed?:{text:string;confidence:number}):Caption|undefined{
 if(!caption||!printed||languageCode(caption.language)!=='ja'||caption.confidence<.6||printed.confidence<.93)return caption;
 const characters=Array.from(caption.text),heard=characters.flatMap((char,index)=>/[\p{L}\p{N}ー]/u.test(char)?[{char,index}]:[]);
 const shown=Array.from(printed.text).filter(char=>/[\p{L}\p{N}ー]/u.test(char));
 if(shown.length<8||shown.length>90||shown.some(char=>/\p{N}/u.test(char)))return caption;
 const candidates:{index:number;char:string}[]=[];
 for(let start=0;start+shown.length<=heard.length;start++){
  const differences=shown.flatMap((char,i)=>char===heard[start+i].char?[]:[i]);
  if(!differences.length)return caption;
  if(differences.length!==1)continue;
  const i=differences[0],from=heard[start+i].char,to=shown[i];
  const kana=/^[\p{Script=Hiragana}\p{Script=Katakana}]$/u;
  if(!kana.test(from)||!kana.test(to))continue;
  const base=(char:string)=>char.normalize('NFD').replace(/[\u3099\u309a]/g,'');
  if(base(from)!==base(to))continue;
  candidates.push({index:heard[start+i].index,char:to});
 }
 if(candidates.length!==1)return caption;
 characters[candidates[0].index]=candidates[0].char;
 return {...caption,text:characters.join('')};
}
