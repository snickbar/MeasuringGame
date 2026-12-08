// Runs a command with extra environment variables, the same on Windows, macOS and Linux
// (the old "set NAME=value&& node ..." npm scripts only worked in the Windows command prompt).
// Usage: node scripts/with-env.cjs NAME=value [NAME=value ...] -- command [args ...]
const {spawnSync}=require('node:child_process');
const args=process.argv.slice(2),cut=args.indexOf('--');
if(cut<0||cut===args.length-1){console.error('Usage: node scripts/with-env.cjs NAME=value ... -- command [args ...]');process.exit(2);}
const env={...process.env};
for(const pair of args.slice(0,cut)){const i=pair.indexOf('=');if(i<1){console.error('Not NAME=value: '+pair);process.exit(2);}env[pair.slice(0,i)]=pair.slice(i+1);}
const [command,...rest]=args.slice(cut+1);
const run=spawnSync(command,rest,{env,stdio:'inherit'});
if(run.error){console.error(run.error.message);process.exit(1);}
process.exit(run.status===null?1:run.status);
