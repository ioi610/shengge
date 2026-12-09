import {execFileSync} from 'node:child_process';import {cp,readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
execFileSync(process.execPath,['mobile/build.mjs','android/app/src/main/assets/player'],{stdio:'inherit'});
const model=process.env.SHENGGE_MODEL_PATH||'release/声格.app/Contents/Resources/training/asr/ggml-small-q5_1.bin';
const hash=createHash('sha256').update(await readFile(model)).digest('hex');if(hash!=='ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb')throw Error('Android 模型校验失败');
await cp(model,'android/app/src/main/assets/ggml-small-q5_1.bin');
