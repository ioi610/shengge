const fs=require('node:fs');const path=require('node:path');
/** Copy only this app's record origin and settings. Never migrate or delete a
 * personal browser profile, cookies, credentials, or other extensions. */
function migrateLegacy({source,target,extensionId}){
 const marker=path.join(target,'shengge-migration.json');if(fs.existsSync(marker))return {alreadyMigrated:true};
 if(!/^[a-p]{32}$/.test(extensionId))throw Error('Invalid extension identity');
 const base=path.join(source,'Default');
 if(!fs.existsSync(base))return {sourceMissing:true};
 const lock=path.join(source,'SingletonLock');
 try{const pid=Number(fs.readlinkSync(lock).match(/-(\d+)$/)?.[1]);if(pid){try{process.kill(pid,0);throw Error('请先退出旧版声格，再打开独立桌面版。');}catch(e){if(e.code!=='ESRCH')throw e;}}}catch(e){if(!['ENOENT','EINVAL'].includes(e.code))throw e;}
 const selected=[['IndexedDB','chrome-extension_'+extensionId+'_0.indexeddb.leveldb'],['IndexedDB','chrome-extension_'+extensionId+'_0.indexeddb.blob'],['Local Extension Settings',extensionId]];
 const copied=[];
 for(const parts of selected){const from=path.join(base,...parts),to=path.join(target,...parts);if(!fs.existsSync(from))continue;
  // An existing standalone store belongs to the user and must never be overwritten.
  if(fs.existsSync(to))continue;
  fs.mkdirSync(path.dirname(to),{recursive:true});fs.cpSync(from,to,{recursive:true,filter:entry=>path.basename(entry)!=='LOCK'});copied.push(parts.join('/'));
 }
 fs.mkdirSync(target,{recursive:true});
 fs.writeFileSync(marker,JSON.stringify({source,copied,at:new Date().toISOString()},null,2),{mode:0o600});return {copied};
}
module.exports={migrateLegacy};
