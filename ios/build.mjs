import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['mobile/build.mjs','ios/PlayerAssets'],{stdio:'inherit'});
