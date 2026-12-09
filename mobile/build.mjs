import {build} from 'esbuild';
import {mkdir,cp,rm,writeFile} from 'node:fs/promises';
const out=process.argv[2]||'dist/mobile';await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
await build({entryPoints:['mobile/app.ts'],outfile:out+'/app.js',bundle:true,target:'safari16',format:'iife'});
await build({entryPoints:['desktop/media.ts'],outfile:out+'/media.js',bundle:true,target:'safari16',format:'iife',define:{__SHENGGE_DESKTOP__:'false'}});
for(const f of ['index.html','mobile.css'])await cp('mobile/'+f,out+'/'+f);
await cp('assets/branding/macos-icon-512.png',out+'/icon.png');
if(process.env.SHENGGE_QA==='1'){
 await cp('tests/fixtures/media/cafe.mp4',out+'/cafe.mp4');
 await writeFile(out+'/demo.html','<!doctype html><meta name="viewport" content="width=device-width"><video playsinline controls src="cafe.mp4" style="width:100%"></video>');
}
