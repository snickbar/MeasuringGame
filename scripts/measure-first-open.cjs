// How fast the shipped app (www/) opens, measured in Chrome with the processor slowed down like a mid-range phone.
// Run `npm run sync-www` first. Prints first paint, when the game code has finished starting, and what was downloaded.
// Usage: node scripts/measure-first-open.cjs [runs=3] [cpuSlowdown=4]
const fs=require('fs'),path=require('path');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),www=path.join(root,'www');
const runs=+process.argv[2]||3,slow=+process.argv[3]||4;
const polish=fs.readFileSync(path.join(__dirname,'verify-game-polish-browser.cjs'),'utf8');
const dbStub=polish.match(/const dbStub=String\.raw`([\s\S]*?)`;/)[1];
const authStub=polish.match(/const authStub='([^']*)'/)[1];
const fake=s=>s.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs')
 .replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs')
 .replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
// A module script placed last runs only after app.mjs and everything it imports have run.
let html=fake(fs.readFileSync(path.join(www,'index.html'),'utf8')).replace('<head>','<head><script src="__longtasks.js"></script>')
;
// (inserted before the page's last </body>, since earlier ones can sit inside script text)
const at=html.lastIndexOf('</body>');
html=html.slice(0,at)+'<script type="module" src="__mark.mjs"></script>'+html.slice(at);
// Serve every file from www/ (the shipped copy), not from the repository.
// (a file, because the page's security policy blocks inline scripts)
// Long tasks (over 50 ms) are moments the phone can't respond to a tap. __longtasks.js records them from the very start.
const longtasks='window.__long=[];new PerformanceObserver(l=>window.__long.push(...l.getEntries().map(e=>[e.startTime,e.duration]))).observe({type:"longtask",buffered:true});';
const modules={'/__longtasks.js':longtasks,'/__mark.mjs':'performance.mark("app-started")','/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub};
for(const f of fs.readdirSync(www,{recursive:true})){
 if(!/\.m?js$/.test(f))continue;
 modules['/'+f.split(path.sep).join('/')]=fake(fs.readFileSync(path.join(www,f),'utf8'));
}
const results=[];
(async()=>{
 for(let i=0;i<runs;i++)await runFixture({html,modules,widths:[390],height:844,out:'output/first-open',async check({evaluate,call,sessionId}){
  await call('Emulation.setCPUThrottlingRate',{rate:slow},sessionId);
  const before=await evaluate('performance.timeOrigin');
  await call('Page.reload',{ignoreCache:true},sessionId);
  // Wait for the reloaded page (a new time origin) to finish starting the game code.
  for(let t=0;t<600;t++){if(await evaluate(`performance.timeOrigin!==${before}&&performance.getEntriesByName("app-started").length>0`).catch(()=>false))break;await new Promise(r=>setTimeout(r,100));}
  // Then wait until the page has been quiet (no long task) for 2 seconds: the Home scene keeps building after the code starts.
  for(let t=0;t<300;t++){const quiet=await evaluate('performance.now()-Math.max(0,...window.__long.map(([s,d])=>s+d))');if(quiet>2000)break;await new Promise(r=>setTimeout(r,100));}
  results.push(await evaluate(`(()=>{
   const fcp=performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0;
   const done=performance.getEntriesByName('app-started')[0]?.startTime||0;
   const res=performance.getEntriesByType('resource');
   const js=res.filter(r=>/\\.m?js(\\?|$)/.test(r.name));
   const nav=performance.getEntriesByType('navigation')[0];
   const long=window.__long;
   const startedAt=performance.getEntriesByName('app-started')[0]?.startTime||0;
   return {frozenBeforeStart:Math.round(long.filter(([s])=>s<startedAt).reduce((n,[s,d])=>n+Math.min(d,startedAt-s),0)),ready:Math.round(Math.max(0,...long.map(([s,d])=>s+d))),frozen:Math.round(long.reduce((n,[,d])=>n+d-50,0)),firstPaint:Math.round(fcp),appStarted:Math.round(done),domReady:Math.round(nav.domContentLoadedEventEnd),
    scripts:js.length,scriptKB:Math.round(js.reduce((n,r)=>n+(r.decodedBodySize||0),0)/1024),
    files:res.length,allKB:Math.round(res.reduce((n,r)=>n+(r.decodedBodySize||0),0)/1024)};
  })()`));
 }});
 const median=k=>results.map(r=>r[k]).sort((a,b)=>a-b)[results.length>>1];
 console.log(results.map(r=>JSON.stringify(r)).join('\n'));
 console.log(`Median with ${slow}x slower processor: frozen ${median('frozenBeforeStart')} ms before the game code finished starting, quiet and responsive at ${median('ready')} ms (frozen ${median('frozen')} ms along the way), first paint ${median('firstPaint')} ms, game code started ${median('appStarted')} ms, `+
  `${median('scripts')} script files (${median('scriptKB')} KB), ${median('files')} files in all (${median('allKB')} KB).`);
})().catch(e=>{console.error(e);process.exit(1)});
