import test from 'node:test';import assert from 'node:assert/strict';
import {fetchAudio} from '../src/recognition/prepared-audio';
import {AudioSourceUnavailable} from '../src/playback/page-audio';

test('expired or blocked audio is recoverable through capture instead of a dead-end analysis error',async t=>{
 for(const status of [403,404,410,503]){t.mock.method(globalThis,'fetch',async()=>new Response('unavailable',{status}));await assert.rejects(fetchAudio('https://example.invalid/audio',new AbortController().signal,()=>{}),AudioSourceUnavailable);t.mock.restoreAll();}
});
test('network audio failures expose fallback but cancellation remains cancellation',async t=>{
 t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('Failed to fetch');});await assert.rejects(fetchAudio('https://example.invalid/audio',new AbortController().signal,()=>{}),AudioSourceUnavailable);
 const controller=new AbortController();controller.abort();await assert.rejects(fetchAudio('https://example.invalid/audio',controller.signal,()=>{}),e=>(e as Error).name==='AbortError');
});
test('audio capacity and empty payload errors are not mislabelled as unavailable URLs',async t=>{
 t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array(44),{headers:{'content-length':String(129*1024*1024)}}));await assert.rejects(fetchAudio('https://example.invalid/audio',new AbortController().signal,()=>{}),e=>!(e instanceof AudioSourceUnavailable)&&/容量/.test((e as Error).message));
 t.mock.restoreAll();t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array(0)));await assert.rejects(fetchAudio('https://example.invalid/audio',new AbortController().signal,()=>{}),e=>!(e instanceof AudioSourceUnavailable)&&/为空/.test((e as Error).message));
});
