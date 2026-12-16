// Survival (and party High/Low Survival) never shows an object twice in one run, themed rounds included, while it can.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const {runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n'),fixture=fs.readFileSync('scripts/verify-game-polish-browser.cjs','utf8'),context={};
vm.runInNewContext(fixture.slice(fixture.indexOf('const dbStub='),fixture.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',context);
const api=`window.__sv={ready:()=>!!myProfile.stats?.gamesPlayed,run:(code)=>eval(code)};`;
const html=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs').replace('\n</script>\n</body>',api+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,height:700,widths:[390],out:'output/survival-no-repeats',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':context.parts.dbStub,'/__fake/auth.mjs':context.parts.authStub},check:async({evaluate})=>{
 for(let i=0;i<400&&!await evaluate('window.__sv?.ready()');i++)await wait(20);
 const res=JSON.parse(await evaluate(`__sv.run(\`(()=>{const out=[];
  for(let run=0;run<20;run++){const st={asked:0,recent:[],themeId:''};const seen=[];
   for(let n=0;n<40;n++){st.themeId=(n%5===4)?'landmarks':'';const q=survivalNextQuestion(st);seen.push(q.unitId,q.targetId);st.asked++;}
   const dup=seen.filter((id,i)=>seen.indexOf(id)!==i);out.push({dup,big:seen.filter(id=>OBJECT_BY_ID.get(id).mm>100000).length});}
  return JSON.stringify(out)})()\`)`));
 const dups=res.flatMap(r=>r.dup);
 assert.deepEqual(dups,[],'no object repeats within a 40-question run (20 runs): '+dups.slice(0,10).join(', '));
 assert(res.some(r=>r.big>4),'runs include plenty of very big objects (landmarks), where repeats used to happen');
 console.log({pass:true,runs:res.length,bigPerRun:res.map(r=>r.big).join(',')});
}}).catch(e=>{console.error(e);process.exitCode=1});
