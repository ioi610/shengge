import {Workspace} from '../src/practice/workspace';
import {Engine} from '../src/practice/engine';
import {VideoAdapter,waitForMetadata} from '../src/playback/player';
import {Client} from '../src/records/client';
import {Repository} from '../src/records/storage';
import {Segment,uid} from '../src/core/domain';
/** Real video/DOM and engine, with controlled text to test rendering (not ASR accuracy). */
export async function captionModes(video:HTMLVideoElement){
 await waitForMetadata(video,new AbortController().signal);
 const key='demo:caption-'+uid(),repo=new Repository('caption-qa-'+uid(),true);
 const auth={binding:uid(),controller:true,videoKey:key};
 const client=new Client(request=>repo.request(request,auth));
 const segments:Segment[]=[{id:'a',revision:1,startMs:1000,endMs:2000,source:'manual',text:'Prompt only'},{id:'b',revision:1,startMs:2500,endMs:3500,source:'manual',text:'Revealed answer'}];
 await client.hello();await client.call('SAVE_CLIP',{videoKey:key,url:'local:caption',title:'Caption modes QA',name:'QA',durationMs:video.duration*1000,segments});await client.acquire();
 const adapter=new VideoAdapter(video,key,segments);
 const workspace=new Workspace(adapter,client,{external:true,preAnalyze:true,onExit(){},onRecords(){}});
 document.body.append(workspace.root);
 const engine=new Engine(adapter,client);await engine.attach();
 const internal=workspace as any;internal.engine=engine;
 const text=()=>{internal.updateSubtitle();return document.querySelector('[data-shengge-subtitles]')!.shadowRoot!.querySelector('.original')!.textContent;};
 const expect=(value:string)=>{if(text()!==value)throw Error('subtitle mismatch: '+JSON.stringify({expected:value,actual:text(),mode:engine.mode,state:engine.state}));};
 const wait=async(state:string)=>{for(let i=0;i<150;i++){if(engine.state===state)return;await new Promise(r=>setTimeout(r,40));}throw Error('state timeout '+engine.state+' '+engine.error);};
 try{
  await engine.changeMode('listen');expect('Prompt only');
  await engine.changeMode('shadow');expect('Prompt only');
  workspace.setDesktopCaptions(false);expect('');workspace.setDesktopCaptions(true);
  await engine.beginQuestions();expect('Prompt only');await engine.prompt();await wait('WAIT_ANSWER');expect('Prompt only');
  const host=document.querySelector<HTMLElement>('[data-shengge-subtitles]')!;
  if(getComputedStyle(host).visibility==='hidden')throw Error('cue mask hides the approved subtitle overlay');
  await engine.reveal();await wait('WAIT_RATING');expect('Revealed answer');
  if(getComputedStyle(host.shadowRoot!.querySelector('.subtitle')!).backgroundColor!=='rgba(0, 0, 0, 0)')throw Error('subtitle background is not transparent');
  // Restore missing original text: only safe cached text inside this sentence may appear.
  const clearText=()=>{client.clip!.segments[0].text=undefined;client.clip!.segments[1].text=undefined;};clearText();
  internal.playbackTimeline.add({start:1,end:2.6,text:'Prompt plus secret answer'},false);
  await engine.beginQuestions();clearText();expect('');
  internal.playbackTimeline.add({start:1.01,end:1.99,text:'Cached prompt'},false);expect('Cached prompt');
  internal.playbackTimeline.add({start:2.51,end:3.49,text:'Cached answer'},false);expect('Cached prompt');
  await engine.prompt();await wait('WAIT_ANSWER');await engine.reveal();await wait('WAIT_RATING');clearText();expect('Cached answer');
  workspace.setDesktopCaptions(false);expect('');
  return {listen:true,shadow:true,cuePrompt:true,revealedAnswer:true,missingCaptionCache:true,noAnswerLeak:true,transparent:true,toggle:true};
 }finally{workspace.dispose();adapter.dispose();}
}
