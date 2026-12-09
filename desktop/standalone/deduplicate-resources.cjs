const fs=require('node:fs/promises');
const path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');

// Share byte-identical, read-only resources within one completed bundle.
// Keep every original path and file byte, including vendor code-signing seals.
// Never follow symlinks, share executables, or link to a file outside the bundle.
const extensions=new Set(['.pak','.dat','.json','.car','.icns','.png','.svg','.txt','.html','.js','.css']);
async function deduplicateResources(root){
 const groups=new Map();let savedBytes=0,linkedFiles=0;
 async function visit(dir){
  for(const entry of (await fs.readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
   const file=path.join(dir,entry.name);
   if(entry.isDirectory()){await visit(file);continue;}
   if(!entry.isFile()||!extensions.has(path.extname(file)))continue;
   const stat=await fs.lstat(file);
   if(stat.size<4096||(stat.mode&0o111))continue;
   const key=[stat.size,stat.mode&0o777,stat.uid,stat.gid,createHash('sha256').update(await fs.readFile(file)).digest('hex')].join(':');
   const prior=groups.get(key);
   if(!prior){groups.set(key,{file,stat});continue;}
   if(stat.dev===prior.stat.dev&&stat.ino===prior.stat.ino)continue;
   const temporary=file+'.dedup-'+randomUUID();
   try{await fs.link(prior.file,temporary);await fs.rename(temporary,file);}
   finally{await fs.rm(temporary,{force:true});}
   linkedFiles++;savedBytes+=stat.size;
  }
 }
 await visit(root);return {linkedFiles,savedBytes};
}
module.exports={deduplicateResources};
