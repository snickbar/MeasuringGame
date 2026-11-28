const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const source=fs.readFileSync('scripts/build-object-recency.cjs','utf8');
function run(shallow,count){
 const record=Object.fromEntries(Array.from({length:200},(_,i)=>['item-'+i,1000])),writes=[],calls=[];
 const ctx={__dirname:'/game/scripts',console,Date,process:{exit(){ctx.exited=true;throw Error('Must never exit the parent build')}},require(name){
  if(name==='path')return path;
  if(name==='fs')return{readFileSync:()=> 'export const RECENCY = '+JSON.stringify(record)+';\n',existsSync:()=>true,writeFileSync:(file,text)=>writes.push(text)};
  if(name==='child_process')return{execFileSync(_command,args){calls.push(args[0]);if(args[0]==='rev-parse')return shallow?'true\n':'false\n';if(args[0]==='status')return '';if(args[0]==='log')return '@1000 abcdef\n'+Array.from({length:count},(_,i)=>'items/item-'+i+'.webp').join('\n');throw Error('Unexpected git command')}};
  throw Error('Unexpected module');
 }};
 vm.runInNewContext(source+'\nparentBuildContinued=true;',ctx);
 assert(ctx.parentBuildContinued);assert(!ctx.exited);return{writes,calls};
}
const shallow=run(true,99);assert.equal(shallow.writes.length,0);assert(!shallow.calls.includes('log'),'99-file shallow commit must not replace older history');
assert.equal(run(false,1).writes.length,0,'insufficient history leaves the saved ordering intact');
const full=run(false,200);assert.equal(full.writes.length,1);assert.equal(Object.keys(JSON.parse(full.writes[0].match(/RECENCY = (\{[^\n]*\});/)[1])).length,200);
console.log('PASS shallow 99-picture publish preserves full ordering, incomplete history leaves it intact, full history rebuilds, and parent packaging always continues.');
