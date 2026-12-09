import {build} from 'esbuild';
import {mkdir,cp,rm,writeFile} from 'node:fs/promises';
const out=process.argv[2]||'dist/mobile';await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
await build({entryPoints:['mobile/app.ts'],outfile:out+'/app.js',bundle:true,target:'safari16',format:'iife'});
await build({entryPoints:['desktop/media.ts'],outfile:out+'/media.js',bundle:true,target:'safari16',format:'iife',define:{__SHENGGE_DESKTOP__:'false'}});
for(const f of ['index.html','mobile.css'])await cp('mobile/'+f,out+'/'+f);
await cp('assets/branding/macos-icon-512.png',out+'/icon.png');
if(process.env.SHENGGE_QA==='1'){
 await cp('tests/fixtures/media/cafe.mp4',out+'/cafe.mp4');
 await writeFile(out+'/demo.html',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Japanese fixture</title><video playsinline controls preload="auto" src="cafe.mp4" style="width:100%"></video><script>
const v=document.querySelector('video'),t=v.addTextTrack('subtitles','日本語','ja');t.mode='hidden';
for(const [a,b,s] of [[2,6.5,'今日は、何にしますか。'],[8.5,13,'温かいコーヒーをください。'],[15,19.5,'砂糖とミルクは、いりますか。']])t.addCue(new VTTCue(a,b,s));
window.qaEvents=[];for(const e of ['play','playing','pause','seeking','seeked','ended','error'])v.addEventListener(e,()=>{window.qaEvents.push([e,v.currentTime,performance.now()]);window.qaEvents=window.qaEvents.slice(-16)});
const ac=new AudioContext(),source=ac.createMediaElementSource(v),analyser=ac.createAnalyser();source.connect(analyser);analyser.connect(ac.destination);window.qaAudioPeak=0;window.qaAudioContext=ac;ac.resume();v.addEventListener('play',()=>ac.resume());
setInterval(()=>{const a=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(a);window.qaAudioPeak=Math.max(window.qaAudioPeak,...a.map(Math.abs));},50);
</script>`);
}
