import {resolveSource} from '../src/core/domain';
import {parseSubtitles} from '../src/captions/subtitle-file';
import {demoCues} from '../tests/fixtures/demo';
Object.assign(globalThis,{mobileSource:(url:string)=>JSON.stringify(resolveSource(url)),mobileLines:(text:string)=>JSON.stringify(parseSubtitles(text)),mobileDemo:JSON.stringify(demoCues)});
