import type {Segment} from '../core/domain';
/** Only an identifiable Chinese secondary line is a translation. Wrapped
 * foreign-language subtitles remain original text, never mislabeled Chinese. */
export function subtitleText(body:string[]):Pick<Segment,'text'|'chineseText'>{
 const chinese=(line:string)=>/\p{Script=Han}/u.test(line)&&!/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(line);
 const split=body.findIndex((line,i)=>i>0&&chinese(line));
 if(split>0&&!chinese(body[0])&&body.slice(split).every(chinese))return {text:body.slice(0,split).join('\n'),chineseText:body.slice(split).join('\n')};
 return {text:body.join('\n')};
}
export function parseSubtitles(text:string):Segment[]{
 const rows:Segment[]=[];
 const clock=(s:string)=>s.replace(',','.').split(':').reduce((v,x)=>v*60+Number(x),0)*1000;
 for(const block of text.replace(/^\uFEFF/,'').replace(/\r/g,'').split(/\n\s*\n/)){
  const parts=block.trim().split('\n'),i=parts.findIndex(s=>s.includes('-->'));if(i<0)continue;
  const m=parts[i].match(/^\s*((?:\d+:)?\d{2}:\d{2}[.,]\d{3})\s+-->\s+((?:\d+:)?\d{2}:\d{2}[.,]\d{3})(?:\s.*)?$/);
  if(!m)throw new Error('字幕时间格式有误。');
  const body=parts.slice(i+1).map(x=>x.replace(/<[^>]*>/g,'').trim()).filter(Boolean);
  if(body.length)rows.push({id:crypto.randomUUID(),revision:1,source:'platform',startMs:Math.round(clock(m[1])),endMs:Math.round(clock(m[2])),...subtitleText(body)});
 }
 if(!rows.length)throw new Error('字幕文件里没有可读取的对白。');
 return rows.sort((a,b)=>a.startMs-b.startMs);
}
