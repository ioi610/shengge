import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {VideoCollections,collectionLinks} from '../src/records/video-collections';
const a='https://www.bilibili.com/video/BV1eX4y1o7Zc/',b=a+'?p=2',y='https://youtu.be/abcdefghijk';
test('collection URLs deduplicate canonical identities while retaining distinct episodes',()=>{
 const links=collectionLinks(a+'?spm_id_from=test\n'+a+'\n'+b+'\n'+y+'\nhttps://www.youtube.com/watch?v=abcdefghijk');
 assert.equal(links.length,3);assert.equal(links[0].url,a);assert.notEqual(links[0].videoKey,links[1].videoKey);
 assert.throws(()=>collectionLinks(a+'\njavascript:alert(1)'),/第 2 行/);
});
test('collections persist custom names, colors, episode titles and ordering after reopen',async()=>{
 const name='collections-'+crypto.randomUUID(),store=new VideoCollections(name);
 const c=await store.create('我的电视剧',2,a+'\n'+b);await store.renameVideo(c.id,c.videos[1].videoKey,'第二集：再会');await store.move(c.id,c.videos[1].videoKey,-1);await store.rename(c.id,'电视剧第一季',1);await store.close();
 const reopened=new VideoCollections(name);try{const [saved]=await reopened.list();assert.equal(saved.name,'电视剧第一季');assert.equal(saved.color,1);assert.equal(saved.videos[0].title,'第二集：再会');assert.equal(saved.videos[0].url,b);}finally{await reopened.close();}
});
test('simultaneous windows append without overwriting each other; invalid batches are atomic',async()=>{
 const name='collections-'+crypto.randomUUID(),one=new VideoCollections(name),two=new VideoCollections(name);
 try{const c=await one.create('同一合集');await Promise.all([one.add(c.id,a),two.add(c.id,b)]);assert.equal((await one.list())[0].videos.length,2);
 assert.throws(()=>one.add(c.id,y+'\nnot-a-video'),/第 2 行/);assert.equal((await two.list())[0].videos.length,2);
 await two.add(c.id,a);assert.equal((await one.list())[0].videos.length,2);
 }finally{await one.close();await two.close();}
});
test('removing a collection item does not affect another collection using the same video',async()=>{
 const store=new VideoCollections('collections-'+crypto.randomUUID());try{const first=await store.create('第一季',0,a),second=await store.create('精选',1,a);await store.removeVideo(first.id,first.videos[0].videoKey);await store.delete(first.id);const values=await store.list();assert.equal(values.length,1);assert.equal(values[0].id,second.id);assert.equal(values[0].videos.length,1);await assert.rejects(store.rename(first.id,'已删除',0),/已被删除/);}finally{await store.close();}
});
test('boundary moves preserve order and failed storage writes roll back',async t=>{
 const store=new VideoCollections('collections-'+crypto.randomUUID());try{const c=await store.create('测试',0,a+'\n'+b);await store.move(c.id,c.videos[0].videoKey,-1);assert.deepEqual((await store.list())[0].videos,c.videos);
 const mock=t.mock.method(IDBObjectStore.prototype,'put',()=>{throw new DOMException('full','QuotaExceededError');});await assert.rejects(store.rename(c.id,'未保存',2));mock.mock.restore();assert.equal((await store.list())[0].name,'测试');}finally{await store.close();}
});
test('create and batch add save names with their video identity, not the input position',async()=>{
 const store=new VideoCollections('named-collections-'+crypto.randomUUID());try{
  const [first,second]=collectionLinks(a+'\n'+b),third=collectionLinks(y)[0];
  const c=await store.create('剧情片',0,a+'\n'+b,{[first.videoKey]:'第 01 集 · 初次见面',[second.videoKey]:'第二集：重逢'});
  assert.equal(c.videos[0].title,'第 01 集 · 初次见面');assert.equal(c.videos[1].title,'第二集：重逢');
  await store.add(c.id,y+'\n'+a,{[third.videoKey]:'特别篇',[first.videoKey]:'不应覆盖原集名'});
  const saved=(await store.list())[0];assert.equal(saved.videos.length,3);assert.equal(saved.videos[0].title,'第 01 集 · 初次见面');assert.equal(saved.videos[2].title,'特别篇');
  assert.throws(()=>store.add(c.id,b,{[second.videoKey]:' '}),/名称/);assert.equal((await store.list())[0].videos[1].title,'第二集：重逢');
 }finally{await store.close();}
});
