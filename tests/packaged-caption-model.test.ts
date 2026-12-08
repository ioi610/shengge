import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {verifiedModel} from '../src/recognition/recognition-model';

test('packaged visual model retains the previously verified weights',async()=>{
 const bytes=await readFile(new URL('../assets/visual-captions/model.onnx',import.meta.url));
 assert.equal(bytes.length,16631306);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'5825fc7ebf84ae7a412be049820b4d86d77620f204a041697b0494669b1742c5');
});

test('packaged models load without CacheStorage and reject corrupted content',async t=>{
 const bytes=new Uint8Array([2,7,1]),original=globalThis.fetch;
 t.after(()=>{globalThis.fetch=original;});
 let calls=0;
 globalThis.fetch=async()=>{calls++;return new Response(bytes);};
 const spec={url:'chrome-extension://test/vad/visual-captions.onnx',bytes:3,sha256:createHash('sha256').update(bytes).digest('hex'),cache:'unused'};
 const signal=new AbortController().signal;
 assert.deepEqual(new Uint8Array(await verifiedModel(()=>{},signal,spec)),bytes);
 await assert.rejects(verifiedModel(()=>{},signal,{...spec,bytes:4}),/校验失败/);
 await assert.rejects(verifiedModel(()=>{},signal,{...spec,sha256:'0'.repeat(64)}),/校验失败/);
 assert.equal(calls,3);
});
