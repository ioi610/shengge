import {cp,mkdir,writeFile,chmod,rm,readdir,lstat} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {desktopVersion} from '../version.mjs';
const stage='dist/standalone-deb';await rm(stage,{recursive:true,force:true});
await mkdir(stage+'/DEBIAN',{recursive:true});await mkdir(stage+'/usr/share/applications',{recursive:true});
await cp('release/Shengge-linux-x64',stage+'/opt/shengge',{recursive:true,verbatimSymlinks:true});
// Packager's staging root can be 0700. deb installs as root, so normalize only
// shipped application files and directories; sandbox setuid is applied by postinst.
async function readable(dir){for(const name of await readdir(dir)){const p=dir+'/'+name,st=await lstat(p);if(st.isSymbolicLink())continue;if(st.isDirectory()){await chmod(p,0o755);await readable(p);}else await chmod(p,st.mode&0o111?0o755:0o644);}}
await chmod(stage+'/opt/shengge',0o755);await readable(stage+'/opt/shengge');
await writeFile(stage+'/DEBIAN/control',`Package: shengge\nVersion: ${desktopVersion}\nArchitecture: amd64\nMaintainer: Shengge\nDepends: libnss3, libatk-bridge2.0-0, libgtk-3-0 | libgtk-3-0t64, libgbm1, libasound2 | libasound2t64, libxkbcommon0, libx11-6, libxcomposite1, libxdamage1, libxrandr2, libcups2 | libcups2t64\nDescription: Video dialogue listening and practice\n`);
await writeFile(stage+'/DEBIAN/postinst','#!/bin/sh\nset -e\nfor p in /opt/shengge/chrome-sandbox /opt/shengge/resources/translation-runtime/chrome_sandbox; do\n if [ -f "$p" ]; then chown root:root "$p"; chmod 4755 "$p"; fi\ndone\n');await chmod(stage+'/DEBIAN/postinst',0o755);
await writeFile(stage+'/usr/share/applications/shengge.desktop','[Desktop Entry]\nType=Application\nName=声格\nExec=/opt/shengge/Shengge\nIcon=/opt/shengge/resources/training/icons/macos-icon-512.png\nCategories=Education;AudioVideo;\nTerminal=false\n');
execFileSync('dpkg-deb',['--root-owner-group','--build',stage,`release/shengge_${desktopVersion}_amd64.deb`],{stdio:'inherit'});
