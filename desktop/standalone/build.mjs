import {packager} from '@electron/packager';
import {mkdir,cp,writeFile,readFile,rename,rm,readdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {desktopVersion,desktopBuild} from '../version.mjs';
import {deduplicateResources} from './deduplicate-resources.cjs';
const root=path.resolve(import.meta.dirname,'../..'),release=path.join(root,'release');
const electronVersion='45.6.1';
const platform=process.env.SHENGGE_PLATFORM||process.platform,arch=process.env.SHENGGE_ARCH||process.arch;
if(!['darwin','win32','linux'].includes(platform)||!['arm64','x64'].includes(arch)||(platform!=='darwin'&&arch!=='x64'))throw Error('当前支持 macOS arm64/x64、Windows x64、Linux x64');
const mac=platform==='darwin';
if(mac&&arch!=='arm64'&&!process.env.SHENGGE_TRANSLATOR_APP)throw Error('Intel Mac 构建必须提供已验证的 x64 翻译运行时 SHENGGE_TRANSLATOR_APP');
const dependencies=path.join(root,'dist/standalone-dependencies',platform+'-'+arch);
if(!mac)execFileSync(process.platform==='win32'?'python':'python3',['desktop/standalone/prepare-runtime.py',platform==='win32'?'win64':'linux64',dependencies],{cwd:root,stdio:'inherit'});
const stage=path.join(root,'dist/standalone-source');await rm(stage,{recursive:true,force:true});await mkdir(stage,{recursive:true});
await writeFile(path.join(stage,'package.json'),JSON.stringify({name:'shengge',productName:'声格',version:desktopVersion,main:'main.cjs',description:'声格独立桌面播放器',author:'Shengge',license:'UNLICENSED'}));
for(const file of ['main.cjs','translation-service.cjs','data-migration.cjs'])await cp(path.join(root,'desktop/standalone',file),path.join(stage,file));
execFileSync(process.execPath,['scripts/build.mjs'],{cwd:root,env:{...process.env,SHENGGE_OUTPUT:'dist/standalone-training'},stdio:'inherit'});
const training=path.join(root,'dist/standalone-training');
await cp(path.join(root,'assets/branding/macos-icon-512.png'),path.join(training,'icons/macos-icon-512.png'));
const old=path.join(release,'声格.app/Contents');
const model=process.env.SHENGGE_MODEL_PATH||(mac?path.join(old,'Resources/training/asr/ggml-small-q5_1.bin'):path.join(dependencies,'ggml-small-q5_1.bin'));
const bytes=await readFile(model);if(createHash('sha256').update(bytes).digest('hex')!=='ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb')throw Error('语音模型校验失败');
await cp(model,path.join(training,'asr/ggml-small-q5_1.bin'));
let icon;
if(mac){
const icons=path.join(root,'dist/standalone.iconset');await mkdir(icons,{recursive:true});
for(const size of [16,32,128,256,512])for(const scale of [1,2]){
 const suffix=scale===2?'@2x':'';
 execFileSync('sips',['-z',String(size*scale),String(size*scale),path.join(root,'assets/branding/macos-icon-1024.png'),'--out',path.join(icons,`icon_${size}x${size}${suffix}.png`)],{stdio:'ignore'});
}
icon=path.join(root,'dist/standalone.icns');execFileSync('iconutil',['-c','icns',icons,'-o',icon]);
}else if(platform==='win32'){
 const png=await readFile(path.join(training,'icons/icon-128.png'));const header=Buffer.alloc(22);header.writeUInt16LE(1,2);header.writeUInt16LE(1,4);header[6]=128;header[7]=128;header.writeUInt16LE(1,10);header.writeUInt16LE(32,12);header.writeUInt32LE(png.length,14);header.writeUInt32LE(22,18);icon=path.join(root,'dist/standalone.ico');await writeFile(icon,Buffer.concat([header,png]));
}
// Keep the physical bundle/executable paths ASCII: this Electron build fails ANGLE initialization
// when launched from a localized bundle path on macOS. Localize the display name instead.
const outputs=await packager({dir:stage,name:'Shengge',platform,arch,electronVersion,electronZipDir:process.env.SHENGGE_ELECTRON_ZIP_DIR,appBundleId:'app.shengge.desktop',appVersion:desktopVersion,buildVersion:String(desktopBuild),icon,out:path.join(root,'dist/standalone-packaged'),overwrite:true,asar:false,extendInfo:{LSApplicationCategoryType:'public.app-category.education',NSMicrophoneUsageDescription:'用于声格跟读练习',NSHighResolutionCapable:true}});
if(!mac){
 const bundle=outputs[0],resources=path.join(bundle,'resources');
 await cp(training,path.join(resources,'training'),{recursive:true});
 await cp(path.join(dependencies,'runtime'),path.join(resources,'translation-runtime'),{recursive:true});
 await mkdir(release,{recursive:true});
 const dest=path.join(release,`Shengge-${platform}-${arch}`);await rm(dest,{recursive:true,force:true});await rename(bundle,dest);
 console.log(dest);
}else{
const bundle=path.join(outputs[0],'Shengge.app');
execFileSync('/usr/libexec/PlistBuddy',['-c','Set :CFBundleDisplayName 声格',path.join(bundle,'Contents/Info.plist')]);await cp(training,path.join(bundle,'Contents/Resources/training'),{recursive:true});
// The translation runtime remains an unmodified signed vendor bundle.
await cp(process.env.SHENGGE_TRANSLATOR_APP||path.join(old,'Helpers/Brave Browser.app'),path.join(bundle,'Contents/Resources/translation-runtime/Brave Browser.app'),{recursive:true,verbatimSymlinks:true});
const frameworks=path.join(bundle,'Contents/Frameworks');
for(const entry of await readdir(frameworks))if(entry.endsWith('.app')||entry.endsWith('.framework'))execFileSync('codesign',['--force','--deep','--sign','-',path.join(frameworks,entry)],{stdio:'inherit'});
execFileSync('codesign',['--force','--sign','-',bundle],{stdio:'inherit'});
// Do this after signing: signatures must never mutate a shared file later.
const deduplicated=await deduplicateResources(bundle);
console.log('Shared identical bundle resources:',deduplicated);
execFileSync('codesign',['--verify','--deep','--strict',bundle],{stdio:'inherit'});
const dest=path.join(release,'Shengge.app');await rm(dest,{recursive:true,force:true});await rename(bundle,dest);console.log(dest);
// tar preserves the shared resource inodes; ZIP can expand them into duplicates.
const archive=path.join(release,`Shengge-macOS-${arch}-${desktopVersion}.tar.gz`);
execFileSync('/usr/bin/tar',['-czf',archive,'-C',release,'Shengge.app'],{stdio:'inherit',env:{...process.env,LC_ALL:'C'}});
console.log(archive);

}
