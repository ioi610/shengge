import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,stat,lstat,symlink,rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
const {deduplicateResources}=createRequire(import.meta.url)('../desktop/standalone/deduplicate-resources.cjs');

test('bundle resource sharing preserves bytes and paths without touching executables or external symlinks',async t=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'shengge-resources-'));t.after(()=>rm(root,{recursive:true,force:true}));
 const bundle=path.join(root,'app');await mkdir(bundle);const bytes=Buffer.alloc(8192,42);
 const a=path.join(bundle,'a.pak'),b=path.join(bundle,'b.pak'),different=path.join(bundle,'different.pak'),executable=path.join(bundle,'executable.pak'),otherMode=path.join(bundle,'private.pak'),external=path.join(root,'external.pak');
 for(const p of [a,b,external])await writeFile(p,bytes,{mode:0o644});
 await writeFile(different,Buffer.alloc(8192,43));await writeFile(executable,bytes,{mode:0o755});await writeFile(otherMode,bytes,{mode:0o600});
 await symlink(external,path.join(bundle,'linked.pak'));await symlink(root,path.join(bundle,'cycle'));
 const result=await deduplicateResources(bundle);assert.deepEqual(result,{linkedFiles:1,savedBytes:8192});
 assert.equal((await stat(a)).ino,(await stat(b)).ino);assert.deepEqual(await readFile(b),bytes);
 for(const p of [different,executable,otherMode,external])assert.notEqual((await stat(a)).ino,(await stat(p)).ino);
 assert((await lstat(path.join(bundle,'linked.pak'))).isSymbolicLink());
 assert.deepEqual(await deduplicateResources(bundle),{linkedFiles:0,savedBytes:0});
});
