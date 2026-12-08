import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync,symlinkSync} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
const {migrateLegacy}=createRequire(import.meta.url)('../desktop/standalone/data-migration.cjs');
const extensionId='clmdeglkjmdcjhlhemjglfhaefehclkg';
function fixture(t:import('node:test').TestContext){const root=mkdtempSync(path.join(os.tmpdir(),'shengge-migration-'));t.after(()=>rmSync(root,{recursive:true,force:true}));const source=path.join(root,'old'),target=path.join(root,'new');mkdirSync(path.join(source,'Default'),{recursive:true});mkdirSync(target);return {source,target,extensionId};}
function write(root:string,file:string,value:string){const p=path.join(root,file);mkdirSync(path.dirname(p),{recursive:true});writeFileSync(p,value);}
test('standalone copies only Shengge records and settings, retaining original data and ignoring credentials',t=>{
 const f=fixture(t),store='IndexedDB/chrome-extension_'+extensionId+'_0.indexeddb.leveldb';
 write(f.source,'Default/'+store+'/records','video progress');write(f.source,'Default/'+store+'/LOCK','stale lock');write(f.source,'Default/Cookies','private');write(f.source,'Default/IndexedDB/https_unrelated_0.indexeddb.leveldb/data','unrelated');
 migrateLegacy(f);assert.equal(readFileSync(path.join(f.target,store,'records'),'utf8'),'video progress');assert(existsSync(path.join(f.source,'Default',store,'records')));assert(!existsSync(path.join(f.target,store,'LOCK')));assert(!existsSync(path.join(f.target,'Cookies')));assert(!existsSync(path.join(f.target,'IndexedDB/https_unrelated_0.indexeddb.leveldb')));
 write(f.source,'Default/'+store+'/records','older app changed');migrateLegacy(f);assert.equal(readFileSync(path.join(f.target,store,'records'),'utf8'),'video progress');
});
test('migration never overwrites a standalone record store',t=>{
 const f=fixture(t),store='IndexedDB/chrome-extension_'+extensionId+'_0.indexeddb.leveldb';write(f.source,'Default/'+store+'/records','old');write(f.target,store+'/records','new progress');migrateLegacy(f);assert.equal(readFileSync(path.join(f.target,store,'records'),'utf8'),'new progress');
});
test('running legacy profile must be closed before migration; invalid extension paths are rejected',t=>{
 const f=fixture(t);symlinkSync('test-host-'+process.pid,path.join(f.source,'SingletonLock'));assert.throws(()=>migrateLegacy(f),/退出旧版声格/);assert(!existsSync(path.join(f.target,'shengge-migration.json')));assert.throws(()=>migrateLegacy({...f,extensionId:'../elsewhere'}),/Invalid extension identity/);
});
