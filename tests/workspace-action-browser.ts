import {Workspace} from '../src/practice/workspace';
import {VideoAdapter,waitForMetadata} from '../src/playback/player';
import {Client} from '../src/records/client';
/** Browser regression: desktop controls must observe idle after an action, including failure. */
export async function workspaceActionRecovery(video:HTMLVideoElement){
 await waitForMetadata(video,new AbortController().signal);
 const adapter=new VideoAdapter(video,'demo:cafe');
 const workspace=new Workspace(adapter,new Client(async()=>({ok:true,dataEpoch:1,data:{}}) as any),{demo:true,preAnalyze:true,onExit(){},onRecords(){}});
 document.body.append(workspace.root);
 const busy:boolean[]=[];workspace.root.addEventListener('desktop-state',()=>busy.push(workspace.desktopState().busy));
 const actions=workspace as any;
 try{
  await actions.act(async()=>{actions.renderControls();throw new Error('模拟音轨读取失败');});
  if(workspace.desktopState().busy||busy.at(-1)!==false)throw Error('desktop controls remain busy after failure');
  if(!workspace.root.textContent?.includes('模拟音轨读取失败'))throw Error('failure notice was lost');
  await actions.act(async()=>{await video.play();actions.renderControls();});
  if(workspace.desktopState().busy||busy.at(-1)!==false||video.paused)throw Error('playback did not recover');
  await actions.act(async()=>{video.pause();actions.renderControls();});
  if(workspace.desktopState().busy||busy.at(-1)!==false||!video.paused)throw Error('pause did not recover');
  await workspace.setDesktopLines([{id:'known',revision:1,startMs:5000,endMs:6000,source:'manual',text:'Already known'}],false);
  actions.playbackTimeline.add({start:0,end:2,text:'Later recognized sentence'},false);video.currentTime=0;
  let caption='';const original=actions.subtitles.setText.bind(actions.subtitles);actions.subtitles.setText=(text:string,...args:any[])=>{caption=text;original(text,...args);};actions.updateSubtitle();
  if(caption!=='Later recognized sentence')throw Error('partial saved captions suppressed later automatic subtitles: '+JSON.stringify({caption,time:video.currentTime,position:adapter.position,visible:actions.showCaptions,discovering:actions.discovering,native:actions.nativeCaptions,ordinary:!actions.engine,lines:actions.playbackTimeline.ordered}));
  const skip=workspace.root.querySelector<HTMLButtonElement>('[aria-label="跳过本句（已掌握）"]');
  if(!skip||!skip.disabled)throw Error('sentence action disappeared before recognition');
  return {busy,playAfterFailure:true,pauseAfterFailure:true,partialCaptionFallback:true,sentenceActionsVisible:true};
 }finally{workspace.dispose();adapter.dispose();}
}
