// Rapid Fire in the real app: the Solo hub card (with ?rf=1), one fixed layout for question and reveal, a tapped answer lights up,
// the mode moves on by itself, and a wrong answer ends the run. Full actual app with an in-memory Firebase adapter. No live player writes.
const fs=require('fs'),path=require('path'),http=require('http'),os=require('os'),{spawn}=require('child_process');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const dbStub=String.raw`
const root={profiles:{},rooms:{},'.info':{connected:true,serverTimeOffset:0}},watchers=[];
const copy=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
const seed=()=>({coins:5000,hostUnlocked:true,levelPaid:99,freePulls:1,stats:{rounds:24,gamesPlayed:8,gamesWon:3,roundWins:8,spotOns:4,perfects:2,bestStreak:3},seenObjects:{ant:true,door:true,nail:true,hammer:true},seenCombos:{'ant|door':true},worlds:{tiny:{l1:3,l2:3,l3:3,l4:3}},worldRecords:{tiny:{l1:{bestAccuracy:97,attempts:4}}},survival:{best:8,runs:3},history:[{u:'ant',g:'door',r:.8,rawR:.7,s:1,t:1},{u:'ant',g:'door',r:.9,rawR:.8,s:1,t:2},{u:'nail',g:'hammer',r:1,rawR:1,s:3,t:3}],modeStats:{quick:{games:8,wins:3,rounds:20,answered:20,accuracyTotal:1600},worlds:{attempts:4,rounds:20,answered:20,accuracyTotal:1800}},cosmetics:{owned:{homeScreens:{ants:true}},equipped:{homeScreen:'ants'}}});
const at=p=>p.split('/').filter(Boolean);
function read(p){let v=root;for(const k of at(p)){if(v==null)return null;v=v[k];}return copy(v);}
function put(p,v){const keys=at(p),last=keys.pop();let n=root;for(const k of keys)n=n[k]||(n[k]={});if(v==null)delete n[last];else n[last]=copy(v);}
function snap(v,key=null){return {key,val:()=>copy(v),exists:()=>v!=null,size:v?Object.keys(v).length:0,forEach:fn=>Object.entries(v||{}).forEach(([k,x])=>fn(snap(x,k)))};}
function notify(p){for(const w of [...watchers])if(w.p===p||w.p.startsWith(p+'/')||p.startsWith(w.p+'/'))queueMicrotask(()=>w.fn(snap(read(w.p))));}
export const getDatabase=()=>root,ref=(_,p='')=>({p,key:at(p).at(-1)});
export async function get(r){return snap(read(r.p));}
export async function set(r,v){const old=read(r.p);put(r.p,v);if(JSON.stringify(old)!==JSON.stringify(v))notify(r.p);}
export async function update(r,v){const old=JSON.stringify(read(r.p));for(const [k,x]of Object.entries(v))put(r.p+'/'+k,x);if(old!==JSON.stringify(read(r.p)))notify(r.p);}
export async function remove(r){put(r.p,null);notify(r.p);}
export const push=r=>ref(null,r.p+'/'+crypto.randomUUID());
export function onValue(r,fn){if(r.p.startsWith('profiles/')&&at(r.p).length===2&&!read(r.p))put(r.p,seed());const w={p:r.p,fn};watchers.push(w);queueMicrotask(()=>fn(snap(read(r.p))));return ()=>{const i=watchers.indexOf(w);if(i>=0)watchers.splice(i,1);};}
export const onChildAdded=()=>()=>{},serverTimestamp=()=>Date.now(),onDisconnect=()=>({cancel:async()=>{},set:async()=>{},update:async()=>{},remove:async()=>{}});
export async function runTransaction(r,fn){const previous=read(r.p),next=fn(previous);if(next===undefined)return {committed:false,snapshot:snap(previous)};put(r.p,next);if(JSON.stringify(previous)!==JSON.stringify(next))notify(r.p);return {committed:true,snapshot:snap(next)};}
export const query=r=>r,orderByChild=k=>k,limitToLast=n=>n,limitToFirst=n=>n,startAfter=n=>n;
window.__fakeDB={read,put};
`;
const authStub='export const initializeAuth=()=>({currentUser:null}),indexedDBLocalPersistence={},browserLocalPersistence={},inMemoryPersistence={},GoogleAuthProvider={credential:()=>({})},signInWithCredential=async()=>({user:{uid:"test"}}),onAuthStateChanged=(_,fn)=>{queueMicrotask(()=>fn(null));return ()=>{}},signOut=async()=>{};';

const injected=`window.__rf={objects:()=>OBJECTS,describe:rfDescribe,rf:()=>rf,openSolo:()=>openSolo(),toolbar:()=>document.getElementById('app-toolbar').getBoundingClientRect().bottom};`;
let fixture=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
fixture=fixture.replace('\n</script>\n</body>',injected+'\n</script>\n</body>');
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');if(url.pathname==='/test'){res.setHeader('Content-Type','text/html');res.end(fixture);return;}if(url.pathname.startsWith('/__fake/')){res.setHeader('Content-Type','text/javascript');res.end(url.pathname.endsWith('app.mjs')?'export const initializeApp=()=>({});':url.pathname.endsWith('db.mjs')?dbStub:authStub);return;}const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));try{res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});

const sizes=process.env.RF_SIZES?JSON.parse(process.env.RF_SIZES):[[320,650],[360,640],[360,740],[390,780],[412,915]];
server.listen(0,'127.0.0.1',async()=>{
 const {chromium}=require('playwright');const b=await chromium.launch();const errs=[];
 const fail=m=>{console.error('FAIL',m);process.exitCode=1;};
 const box=async(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};},sel);
 const same=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y&&a.w===b.w&&a.h===b.h;
 for(const type of (process.env.RF_TYPES||'bigger,truefalse,bluff,highstakes,ballpark,highlow,orderup').split(','))for(const [W,H] of sizes){
  const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>{errs.push(String(e));console.error('PAGE ERROR',String(e));});
  await p.goto('http://127.0.0.1:'+server.address().port+'/test?rf=1&rftype='+type);await p.waitForFunction('window.__rf',null,{timeout:20000});await p.waitForTimeout(1200);
  await p.evaluate(()=>window.__rf.openSolo());await p.waitForTimeout(400);
  if(!(await box(p,'#sh-rf')))fail(`${type} ${W}x${H}: no Rapid Fire card on the Solo hub with ?rf=1`);
  if(!await p.evaluate(()=>{const m=document.querySelector('#sh-rf .sh-bmasc');return !!m&&m.getBoundingClientRect().width>20;}))fail(`${type} ${W}x${H}: the Rapid Fire hub banner has no rabbit like the other modes`);
  await p.click('#sh-rf');await p.waitForTimeout(500);
  if(!await p.evaluate(()=>document.getElementById('rf-screen').classList.contains('active')))fail(`${type} ${W}x${H}: Rapid Fire screen did not open`);
  // the intro: the same pieces the other solo modes have, the Start button on screen, nothing wider than the phone
  const intro=await p.evaluate(()=>{const c=document.getElementById('rf-content'),st=document.querySelector('#rf-start'),r=st&&st.getBoundingClientRect();return {title:document.querySelector('.rf-intro .dc-title')?.textContent,sub:document.querySelector('.rf-intro .dc-sub')?.textContent,mascot:!!document.querySelector('.rf-intro .rf-body img, .rf-intro .rf-body svg, .rf-intro .rf-body canvas'),mascotBox:(()=>{const m=document.querySelector('.rf-intro .rf-body')?.getBoundingClientRect(),t=document.querySelector('.rf-intro .dc-title')?.getBoundingClientRect();return m&&t?{top:Math.round(m.top),bottom:Math.round(m.bottom),bannerTop:Math.round(t.top),bannerBottom:Math.round(t.bottom),w:Math.round(m.width),h:Math.round(m.height)}:null;})(),rules:document.querySelectorAll('.rf-intro .mode-rule').length,tiles:[...document.querySelectorAll('.rf-intro .cs-tile')].map(e=>e.textContent.replace(/\s+/g,' ').trim()),startBottom:r&&Math.round(r.bottom),startW:r&&Math.round(r.width),startOk:!!r&&r.width>0,wide:c.scrollWidth>c.clientWidth+1,rulesText:document.querySelector('.rf-intro .sv-rules')?.textContent};});
  if(intro.title!=='Rapid Fire')fail(`${type} ${W}x${H}: the intro has no Rapid Fire title (${JSON.stringify(intro)})`);
  if(!intro.mascot)fail(`${type} ${W}x${H}: the intro has no rabbit`);
  if(!intro.mascotBox||intro.mascotBox.top<intro.mascotBox.bannerTop-1||intro.mascotBox.bottom>intro.mascotBox.bannerBottom+1||intro.mascotBox.h<40)fail(`${type} ${W}x${H}: the intro rabbit sits outside its banner or is too small (${JSON.stringify(intro.mascotBox)})`);
  { const o=await p.evaluate(()=>{const q=x=>document.querySelector(x)?.getBoundingClientRect(),h=q('.rf-intro .mode-menu-header'),st=q('#rf-start'),t=q('.rf-intro .tour-btn'),rules=q('.rf-intro .sv-rules');return {h:h&&Math.round(h.bottom),st:st&&[Math.round(st.top),Math.round(st.bottom)],t:t&&Math.round(t.top),r:rules&&Math.round(rules.top),inner:innerHeight};});
    if(!o.h||!o.st||!(o.st[0]>=o.h-1&&o.st[0]<=o.h+24)||!(o.t>=o.st[1])||!(o.r>=o.t)||o.st[1]>o.inner)fail(`${type} ${W}x${H}: Start must sit right under the banner, above "Watch how to play" and the rules, like the other mode menus (${JSON.stringify(o)})`); }
  if(intro.rules!==3||!/Miss 3 in 10/.test(intro.rulesText||'')||!/15 seconds/.test(intro.rulesText||''))fail(`${type} ${W}x${H}: the intro rules are wrong (${JSON.stringify(intro.rulesText)})`);
  if(intro.tiles.length!==3)fail(`${type} ${W}x${H}: the intro should show 3 record tiles (${JSON.stringify(intro.tiles)})`);
  { const x=await p.evaluate(()=>{const c=document.getElementById('rf-content');const earn=c.querySelector('.rf-earn');const tile=c.querySelector('.cs-tile');return {tour:!!c.querySelector('.tour-btn[data-tour="rapidfire"]'),earn:earn?earn.textContent:'',tileAlign:tile?getComputedStyle(tile).textAlign:'',tileBox:tile&&c.querySelector('.cs-tile strong')?(()=>{const t=tile.getBoundingClientRect(),n=c.querySelector('.cs-tile strong').getBoundingClientRect();return Math.abs((t.left+t.width/2)-(n.left+n.width/2));})():99};});
    if(!x.tour)fail(`${type} ${W}x${H}: the intro has no "Watch how to play" button for the Rapid Fire tutorial`);
    if(!/Earn coins/.test(x.earn)||!/1 coin for every 2/.test(x.earn))fail(`${type} ${W}x${H}: the intro needs the Earn coins box (${JSON.stringify(x.earn)})`);
    if(x.tileAlign!=='center'||x.tileBox>2)fail(`${type} ${W}x${H}: the record tiles should be centred (${JSON.stringify(x)})`); }
  if(!intro.startOk||intro.startBottom>H)fail(`${type} ${W}x${H}: the Start button is not fully on screen (${intro.startBottom} > ${H})`);
  const edge=await p.evaluate(()=>Math.round(document.getElementById('rf-content').getBoundingClientRect().bottom));
  if(edge<H-1)fail(`${type} ${W}x${H}: the intro scroll area stops ${H-edge}px above the bottom edge (a flat cut line under the content)`);
  if(intro.wide)fail(`${type} ${W}x${H}: the intro is wider than the phone`);
  if(W===320||W===390)await p.screenshot({path:'output/rapid-fire-intro-'+W+'.png'});
  await p.click('.rf-go');await p.waitForSelector('.rf-a',{timeout:3000});
  // question screen geometry
  const q1={top:await box(p,'.rf-top'),meter:await box(p,'.rf-meter'),q:await box(p,'.rf-q'),stage:await box(p,'.rf-stage'),ans:await box(p,'.rf-ans')};
  { const g=await p.evaluate(()=>{const r=document.querySelector('.rf-rab').getBoundingClientRect(),cs=getComputedStyle(document.querySelector('.rf-rab')),d=document.querySelector('.rf-dots').getBoundingClientRect(),m=document.querySelector('.rf-meter').getBoundingClientRect();return {w:Math.round(r.width),border:cs.borderTopWidth,radius:cs.borderRadius,dots:Math.round(d.width),meter:Math.round(m.width)};});
    if(g.w<56||g.border!=='0px'||g.radius!=='0px')fail(`${type} ${W}x${H}: the rabbit should be big and stand without a circle (${JSON.stringify(g)})`);
    if(g.dots<g.meter*0.6)fail(`${type} ${W}x${H}: the ten-dot meter should spread across the row (${JSON.stringify(g)})`); }
  { const f=await p.getAttribute('.rf-rab','data-f'); if(!['calm','blink'].includes(f))fail(`${type} ${W}x${H}: the rabbit should start calm (it shows ${f})`); if(!(await p.$('.rf-rab img, .rf-rab svg, .rf-rab canvas')))fail(`${type} ${W}x${H}: the rabbit slot is empty`); }
  for(const [k,v] of Object.entries(q1))if(!v||v.w<=0||v.h<=0)fail(`${type} ${W}x${H}: ${k} missing or empty`);
  if(q1.ans.y+q1.ans.h>H)fail(`${type} ${W}x${H}: the answer area runs off the bottom (${q1.ans.y+q1.ans.h} > ${H})`);
  if(q1.ans.h<150)fail(`${type} ${W}x${H}: the answer area is too small (${q1.ans.h}px)`);
  const mt=async()=>p.evaluate(()=>({dots:[...document.querySelectorAll('.rf-dots .rf-d')].map(e=>e.classList.contains('saved')?'saved':e.classList.contains('ok')?'ok':e.classList.contains('bad')?'bad':'empty').join(','),left:document.querySelector('.rf-left')?.textContent.trim(),last:document.querySelector('.rf-left')?.classList.contains('rf-last'),right:Math.round(document.querySelector('.rf-meter').getBoundingClientRect().right),kids:[...document.querySelectorAll('.rf-dots .rf-d')].map(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right<=innerWidth&&r.left>=0;}).every(Boolean)}));
  const m0=await mt();
  if(m0.dots!=='empty,empty,empty,empty,empty,empty,empty,empty,empty,empty'||m0.left!=='2 misses left')fail(`${type} ${W}x${H}: the meter should start empty with 2 misses left (${JSON.stringify(m0)})`);
  if(!m0.kids||m0.right>W)fail(`${type} ${W}x${H}: the meter runs off the side of the screen`);
  const btns=await p.$$eval('.rf-a',els=>els.map(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,b:r.bottom};}));
  const want=type==='bluff'||type==='orderup'?3:2;   // High Stakes, Ballpark and High or low start with 2 choices (the ramp is checked below)if(btns.length!==want)fail(`${type} ${W}x${H}: expected ${want} answer boxes, got ${btns.length}`);
  if(btns.some(x=>x.h<62))fail(`${type} ${W}x${H}: an answer box is smaller than 62px tall`);
  // the E-style question box: 120 real questions of this type must fit inside the box, under the banner, never wider than the box
  const fit=await p.evaluate(async(type)=>{const R=await import('/anim/rapid-fire.mjs'),U=await import('/anim/rapid-fire-ui.mjs');const qb=document.querySelector('.rf-q'),keep=qb.innerHTML,bad=[],objs=window.__rf.objects();let n=0;
   for(let i=0;i<120;i++){const run=R.rfNewRun();let q;try{q=R.rfMakeQuestion({objects:objs,run,describe:window.__rf.describe,names:[type]});}catch(e){continue;}
    n++;qb.innerHTML='<b class="rf-type" data-t="'+type+'">X</b>'+U.rfFaceHtml(q);
    const e=qb.querySelector('.rf-e'),a=qb.getBoundingClientRect(),r=e.getBoundingClientRect(),bn=qb.querySelector('.rf-type').getBoundingClientRect();
    if(r.top<bn.bottom-0.5||r.bottom>a.bottom-3+0.5||e.scrollWidth>e.clientWidth+1||r.width>a.width||a.height<60)bad.push({t:q.face.label+' | '+q.face.big+' | '+q.face.small,top:Math.round(r.top-bn.bottom),bottom:Math.round(a.bottom-3-r.bottom),h:Math.round(a.height)});}
   qb.innerHTML=keep;return {n,bad:bad.slice(0,3),count:bad.length};},type);
  if(fit.n<20)fail(`${type} ${W}x${H}: could only build ${fit.n} questions for the question-box check`);
  if(fit.count)fail(`${type} ${W}x${H}: ${fit.count} questions do not fit the question box, e.g. ${JSON.stringify(fit.bad)}`);
  // seconds circle starts at 10
  if((await p.textContent('.rf-sec'))!=='15')fail(`${type} ${W}x${H}: timer does not start at 15`);
  // tap the right answer: it lights up at once, the others fade
  if(W===390||W===320)await p.screenshot({path:'output/rapid-fire-'+type+'-question-'+W+'.png'});
  if(type==='orderup'){
   const seq=await p.evaluate(()=>window.__rf.rf().run.q.sequence);
   for(let k=0;k<3;k++){
    await p.dispatchEvent(`.rf-a[data-i="${seq[k]}"]`,'pointerdown',{bubbles:true});
    if(k===1&&W===390)await p.screenshot({path:'output/rapid-fire-orderup-tapped.png'});
    const st=await p.evaluate((k)=>({filled:document.querySelectorAll('.rf-slotbox.rf-filled').length,picked:[...document.querySelectorAll('.rf-a.rf-pick')].length,pos:[...document.querySelectorAll('.rf-a[data-pos]')].map(e=>e.dataset.pos).join(',')}),k);
    if(st.filled!==k+1||st.picked!==k+1)fail(`${type} ${W}x${H}: after tap ${k+1} the slots/boxes did not light up (${JSON.stringify(st)})`);
    if(k<2&&await p.$('.rf-verdict'))fail(`${type} ${W}x${H}: the answer showed before the third tap`);
   }
  }else{
  const correct=await p.evaluate(()=>window.__rf.rf().run.q.correct);
  await p.dispatchEvent(`.rf-a[data-i="${correct}"]`,'pointerdown',{bubbles:true});
  if(W===390)await p.screenshot({path:'output/rapid-fire-'+type+'-tapped.png'});
  const lit=await p.evaluate(c=>[...document.querySelectorAll('.rf-a')].map((e,i)=>e.classList.contains('rf-pick')===(i===c)&&e.classList.contains('rf-dim')===(i!==c)),correct);
  if(!lit.every(Boolean))fail(`${type} ${W}x${H}: the tapped answer did not light up and dim the other`);
  }
  // the reveal replaces the answer boxes; the question box and object boxes do not move
  await p.waitForSelector('.rf-verdict.ok',{timeout:2000}).catch(()=>fail(`${type} ${W}x${H}: no RIGHT verdict after a right answer`));
  { const f=await p.getAttribute('.rf-rab','data-f'); if(f!=='cheer')fail(`${type} ${W}x${H}: the rabbit should cheer on a right answer (it shows ${f})`); }
  await p.waitForTimeout(700);if(W===390)await p.screenshot({path:'output/rapid-fire-'+type+'-reveal.png'});
  const m1=await mt();
  if(m1.dots!=='ok,empty,empty,empty,empty,empty,empty,empty,empty,empty'||m1.left!=='2 misses left')fail(`${type} ${W}x${H}: after a right answer the meter should show one green dot (${JSON.stringify(m1)})`);
  const r1={top:await box(p,'.rf-top'),meter:await box(p,'.rf-meter'),q:await box(p,'.rf-q'),stage:await box(p,'.rf-stage'),ans:await box(p,'.rf-ans')};
  for(const k of Object.keys(q1))if(!same(q1[k],r1[k]))fail(`${type} ${W}x${H}: ${k} moved or changed size in the reveal ${JSON.stringify(q1[k])} -> ${JSON.stringify(r1[k])}`);
  await p.waitForTimeout(100);
  const g=await p.evaluate(()=>{const r=e=>e?e.getBoundingClientRect():null,pn=r(document.querySelector('.rf-panel')),lab=r(document.querySelector('.rf-big')),stack=r(document.querySelector('.rf-stack')),slots=[...(stack?[stack]:[]),...document.querySelectorAll('.rf-cols > .rf-colw:not(:has(.rf-stack)) .rf-slot')].map(e=>e.getBoundingClientRect?e.getBoundingClientRect():e);const cl=document.querySelector('.rf-claim');return {pn,lab,slots,hasStack:!!stack,claim:cl?cl.getBoundingClientRect():null,claimN:cl?Number(cl.dataset.n):0,span:stack?Number(document.querySelector('.rf-stack').dataset.span):0};});
  if(type==='orderup'){if(g.slots.length!==3)fail(`${type} ${W}x${H}: reveal should draw 3 pictures, drew ${g.slots.length}`);else if(!(g.slots[0].height<=g.slots[1].height+1&&g.slots[1].height<=g.slots[2].height+1))fail(`${type} ${W}x${H}: the reveal is not ordered small to large`);else if(Math.abs(g.slots[0].bottom-g.slots[2].bottom)>2)fail(`${type} ${W}x${H}: the three pictures do not stand on one floor`);else if(g.slots[0].left>g.slots[1].left||g.slots[1].left>g.slots[2].left)fail(`${type} ${W}x${H}: the reveal is not left to right`);}
  else if(g.slots.length!==2&&!(type!=='bigger'&&g.slots.length===3))fail(`${type} ${W}x${H}: reveal should draw 2 pictures, drew ${g.slots.length}`);
  else{
   for(const sl of g.slots){if(sl.height<6)fail(`${type} ${W}x${H}: a reveal picture is tiny (${Math.round(sl.width)}x${Math.round(sl.height)})`);
    if(sl.top<g.pn.top-1||sl.bottom>g.pn.bottom+1||sl.left<g.pn.left-1||sl.right>g.pn.right+1)fail(`${type} ${W}x${H}: a reveal picture leaves the panel`);
    if(sl.bottom>g.lab.top+1)fail(`${type} ${W}x${H}: a reveal picture overlaps the answer text`);}
   if(!g.claim){const mid=await p.evaluate(()=>{const c=document.querySelector('.rf-cols').getBoundingClientRect();return (c.top+c.bottom)/2;});const tall=g.slots.reduce((x,y)=>y.height>x.height?y:x);
    if(Math.abs((tall.top+tall.bottom)/2-mid)>(type==='orderup'?20:8))fail(`${type} ${W}x${H}: the biggest object should be centred in the picture area (${Math.round((tall.top+tall.bottom)/2)} vs ${Math.round(mid)})`);}
   if(Math.abs(g.slots[0].bottom-g.slots[1].bottom)>2&&type==='bigger')fail(`${type} ${W}x${H}: the two pictures do not stand on one floor`);
   if(type!=='bigger'&&type!=='orderup'){
    if(!g.hasStack)fail(`${type} ${W}x${H}: no stack of small objects`);
    else{
     if(g.slots[0].right>g.slots[1].left+1)fail(`${type} ${W}x${H}: the stack of small objects is not to the left of the big object`);
     if(Math.abs(g.slots[0].bottom-g.slots[1].bottom)>2)fail(`${type} ${W}x${H}: the stack and the big object do not stand on one floor`);
     if(Math.abs(g.slots[0].height-g.slots[1].height)>2)fail(`${type} ${W}x${H}: the stack is not as tall as the big object (not to scale)`);
     if(g.claim){
      if(g.claim.right>g.slots[0].left+1)fail(`${type} ${W}x${H}: the dashed claim box is not to the left of the stack`);
      if(Math.abs(g.claim.bottom-g.slots[0].bottom)>2)fail(`${type} ${W}x${H}: the claim box is not on the same floor`);
      if(Math.abs(g.claim.height/g.claimN-g.slots[0].height/g.span)>.5)fail(`${type} ${W}x${H}: the claim box is not drawn to the same scale as the stack`);
      if(g.claim.top<g.pn.top-1)fail(`${type} ${W}x${H}: the claim box leaves the panel`);
     }
    }
   }
  }
  if(W===390||W===320)await p.screenshot({path:'output/rapid-fire-'+type+'-reveal2-'+W+'.png'});
  // the object boxes are the game's own cards: name under the picture, measuring arrow drawn
  await p.waitForTimeout(0);
  if(await p.$('.rf-go,.rf-next,#rf-next'))fail(`${type} ${W}x${H}: a Next/Go button showed during the reveal`);
  // it moves on by itself to round 2 with no tap
  await p.waitForFunction(()=>document.querySelector('.rf-round')?.textContent==='ROUND 2'&&document.querySelector('.rf-a'),null,{timeout:8000}).catch(()=>fail(`${type} ${W}x${H}: did not move on to round 2 by itself`));
  const q2={top:await box(p,'.rf-top'),meter:await box(p,'.rf-meter'),q:await box(p,'.rf-q'),stage:await box(p,'.rf-stage'),ans:await box(p,'.rf-ans')};
  for(const k of Object.keys(q1))if(!same(q1[k],q2[k]))fail(`${type} ${W}x${H}: ${k} is not in the same place and size in round 2`);
  // a wrong answer is a miss, not the end: the meter shows a red dot at the left and the run goes on by itself
  const wrongOf=()=>p.evaluate(()=>{const q=window.__rf.rf().run.q;return q.type==='orderup'?q.sequence[2]:(q.correct+1)%q.answers.length;});
  const miss=async()=>{await p.dispatchEvent(`.rf-a[data-i="${await wrongOf()}"]`,'pointerdown',{bubbles:true});await p.waitForSelector('.rf-verdict.bad',{timeout:2000}).catch(()=>fail(`${type} ${W}x${H}: no NOT QUITE verdict after a wrong answer`));const f=await p.getAttribute('.rf-rab','data-f');if(f!=='wince')fail(`${type} ${W}x${H}: the rabbit should wince on a miss (it shows ${f})`);};
  await miss();
  const m2=await mt();
  if(m2.dots!=='bad,ok,empty,empty,empty,empty,empty,empty,empty,empty'||m2.left!=='1 miss left')fail(`${type} ${W}x${H}: after a miss the meter should show red then green with 1 miss left (${JSON.stringify(m2)})`);
  const r2={meter:await box(p,'.rf-meter'),q:await box(p,'.rf-q'),stage:await box(p,'.rf-stage'),ans:await box(p,'.rf-ans')};
  for(const k of Object.keys(r2))if(!same(q1[k],r2[k]))fail(`${type} ${W}x${H}: ${k} moved or changed size in the miss reveal`);
  await p.waitForFunction(()=>document.querySelector('.rf-round')?.textContent==='ROUND 3'&&document.querySelector('.rf-a'),null,{timeout:9000}).catch(()=>fail(`${type} ${W}x${H}: one miss ended the run (it should go on)`));
  if(W===390){
   // second miss: 0 misses left (shown in red), still going; third miss in the last 10: the run is over
   await miss();
   const m3=await mt();
   if(m3.left!=='0 misses left'||!m3.last||m3.dots!=='bad,bad,ok,empty,empty,empty,empty,empty,empty,empty')fail(`${type} ${W}x${H}: after 2 misses the meter should say 0 misses left in red (${JSON.stringify(m3)})`);
   await p.screenshot({path:'output/rapid-fire-'+type+'-meter-last.png'});
   await p.waitForFunction(()=>document.querySelector('.rf-round')?.textContent==='ROUND 4'&&document.querySelector('.rf-a'),null,{timeout:9000}).catch(()=>fail(`${type} ${W}x${H}: two misses ended the run (it should go on)`));
   await miss();
   await p.waitForSelector('.rf-offer [data-act="continue"]',{timeout:9000}).catch(()=>fail(`${type} ${W}x${H}: the ad-to-continue offer never appeared after the 3rd miss`));
   const offer=await p.evaluate(()=>{const c=document.getElementById('rf-content'),b=document.querySelector('.rf-offer .pin-bottom')?.getBoundingClientRect();return {finish:!!document.querySelector('.rf-offer [data-act="finish"]'),text:c.textContent,wide:c.scrollWidth>c.clientWidth+1,bar:b?{b:Math.round(b.bottom),h:innerHeight}:null,out:[...c.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>c.getBoundingClientRect().right+1).slice(0,4).map(e=>e.className+':'+Math.round(e.getBoundingClientRect().right)+'/'+Math.round(c.getBoundingClientRect().right))};});
   if(!offer.finish||!/1\s*right out of 4/.test(offer.text)||offer.wide||!offer.bar||offer.bar.b>offer.bar.h)fail(`${type} ${W}x${H}: the offer needs See my score + the ad button, the score so far, and must fit (${JSON.stringify(offer)})`);
   { const o=await p.evaluate(()=>{const b=document.querySelector('.rf-offer .rf-body');return {mode:b?.dataset.rfBody,svg:!!b?.querySelector('img, svg, canvas'),f:b?.dataset.f};}); if(o.mode!=='offer'||!o.svg)fail(`${type} ${W}x${H}: the offer screen needs the begging rabbit (${JSON.stringify(o)})`); }
   { const o=await p.evaluate(()=>{const q=(x)=>document.querySelector(x),r=q('.rf-offer-say')?.getBoundingClientRect(),b=q('.rf-offer-hero .rf-body')?.getBoundingClientRect();return {say:!!r,panel:!!q('.rf-offer-panel'),ring:!!q('.rf-offer-dots .rf-d.now'),score:q('.rf-offer-score b')?.textContent,sayLeft:r&&Math.round(r.left),rabRight:b&&Math.round(b.right),wide:document.documentElement.scrollWidth>innerWidth};});
     if(!o.say||!o.panel||!o.ring||o.wide||o.rabRight>o.sayLeft+2)fail(`${type} ${W}x${H}: the One more chance screen needs the speech bubble beside the rabbit, the score panel and the glowing dot (${JSON.stringify(o)})`); }
   await p.screenshot({path:'output/rapid-fire-'+type+'-offer.png'});
   await p.click('.rf-offer [data-act="finish"]');
   await p.waitForSelector('.rf-over .wb-over-num',{timeout:9000}).catch(()=>fail(`${type} ${W}x${H}: the run-over screen never appeared after the 3rd miss`));
   if((await p.textContent('.rf-over .wb-over-num'))!=='1'||!/right out of 4/.test(await p.textContent('.rf-over .wb-over-cap')))fail(`${type} ${W}x${H}: run over should say 1 right out of 4`);
   const over=await p.evaluate(()=>{const c=document.getElementById('rf-content'),t=s=>document.querySelector(s);return {coins:t('#rf-coin-n')?.textContent||'',finish:!!t('#rf-finish'),again:!!t('.rf-over [data-act="start"]'),share:!!t('#rf-share'),best:/best/i.test(t('.rf-over .rf-hero')?.textContent||''),title:t('.rf-over .dc-title')?.textContent,thumbs:[...document.querySelectorAll('.rf-over .discovery-thumb')].filter(e=>{const r=e.getBoundingClientRect();return r.width>8&&r.height>8;}).length,strip:!!t('.rf-over .session-discoveries'),wide:c.scrollWidth>c.clientWidth+1,bar:(()=>{const r=t('#ad-done-bar')?.getBoundingClientRect();return r?{b:Math.round(r.bottom),h:innerHeight}:null;})()};});
   if(!over.finish||!over.again||!over.share)fail(`${type} ${W}x${H}: run over must have the finish bar, Play again and Share (${JSON.stringify(over)})`);
   { const o=await p.evaluate(()=>{const b=document.querySelector('.rf-over .rf-body');return {mode:b?.dataset.rfBody,svg:!!b?.querySelector('img, svg, canvas')};}); if(o.mode!=='sad'||!o.svg)fail(`${type} ${W}x${H}: a short run (1 right of 4) should show the sad rabbit on the end screen (${JSON.stringify(o)})`); }
   { const g=await p.evaluate(()=>{const b=document.querySelector('.rf-over .rf-body').getBoundingClientRect(),n=document.querySelector('.rf-over .wb-over-num').getBoundingClientRect();return {rabRight:Math.round(b.right),numLeft:Math.round(n.left),rabW:Math.round(b.width),rabH:Math.round(b.height)};});
     if(g.rabRight>g.numLeft+2||g.rabW<80)fail(`${type} ${W}x${H}: the end-screen rabbit should be big and stand left of the score number (${JSON.stringify(g)})`); }
   if(!over.strip||over.thumbs<1)fail(`${type} ${W}x${H}: the objects discovered strip (with pictures) should show on the run-over screen (${JSON.stringify({strip:over.strip,thumbs:over.thumbs})})`);
   if(over.best)fail(`${type} ${W}x${H}: run over should not show the personal best`);
   if(over.title!=='Run over'||over.wide)fail(`${type} ${W}x${H}: run over title/overflow wrong (${JSON.stringify(over)})`);
   if(!over.bar||over.bar.b>over.bar.h)fail(`${type} ${W}x${H}: the run-over bar runs off the bottom (${JSON.stringify(over.bar)})`);
   await p.waitForFunction(()=>{const r=document.getElementById('rf-rank');return r&&!r.hidden&&/this week/.test(r.textContent);},null,{timeout:4000}).catch(()=>fail(`${type} ${W}x${H}: the weekly rank card never showed on the run-over screen`));
   await p.waitForFunction(()=>document.getElementById('rf-coin-n')?.textContent==='+1',null,{timeout:4000}).catch(()=>fail(`${type} ${W}x${H}: the coins earned should end on +1`));
   await p.waitForFunction(()=>document.querySelectorAll('#rf-board .dc-lb-row').length>=1,null,{timeout:4000}).catch(()=>fail(`${type} ${W}x${H}: the worldwide leaderboard rows never showed on the run-over screen`));
   await p.screenshot({path:'output/rapid-fire-'+type+'-run-over.png'});
   await p.click('.rf-over [data-act="start"]');
   await p.waitForFunction(()=>document.querySelector('.rf-round')?.textContent==='ROUND 1'&&document.querySelector('.rf-a'),null,{timeout:9000}).catch(()=>fail(`${type} ${W}x${H}: Play again did not start a new run`));
   // the ad to continue: three misses, watch the ad, the last miss is forgiven (gold dot) and the run goes on; the next miss ends it for good
   const round=n=>p.waitForFunction(k=>document.querySelector('.rf-round')?.textContent==='ROUND '+k&&document.querySelector('.rf-a'),n,{timeout:9000});
   await miss();await round(2).catch(()=>fail(`${type} ${W}x${H}: continue test: no round 2`));
   await miss();await round(3).catch(()=>fail(`${type} ${W}x${H}: continue test: no round 3`));
   await miss();
   await p.waitForSelector('.rf-offer [data-act="continue"]',{timeout:9000}).catch(()=>fail(`${type} ${W}x${H}: continue test: no offer`));
   await p.click('.rf-offer [data-act="continue"]');
   await p.waitForFunction(()=>{const b=document.getElementById('fake-ad-close');return b&&!b.disabled;},null,{timeout:6000}).catch(()=>fail(`${type} ${W}x${H}: the ad never finished`));
   await p.click('#fake-ad-close');
   await round(4).catch(()=>fail(`${type} ${W}x${H}: after the ad the run should go on at round 4`));
   const after=await mt();
   if(after.dots!=='saved,bad,bad,empty,empty,empty,empty,empty,empty,empty'||after.left!=='0 misses left')fail(`${type} ${W}x${H}: after the ad the meter should show a gold saved dot and 0 misses left (${JSON.stringify(after)})`);
   await miss();
   await p.waitForSelector('.rf-over .wb-over-num',{timeout:9000}).catch(()=>fail(`${type} ${W}x${H}: the next miss should end the run with no second offer`));
   if(await p.$('.rf-offer'))fail(`${type} ${W}x${H}: only one ad to continue per run`);
  }
  await p.close();
  // the ramp in the real screen: round 11 shows 4 choices for the three multiple-choice types, and all of them fit above the bottom edge
  if(['highstakes','ballpark','highlow'].includes(type)){
   const q=await b.newPage({viewport:{width:W,height:H}});q.on('pageerror',e=>{errs.push(String(e));console.error('PAGE ERROR',String(e));});
   await q.goto('http://127.0.0.1:'+server.address().port+'/test?rf=1&rftype='+type);await q.waitForFunction('window.__rf',null,{timeout:20000});await q.waitForTimeout(1200);
   await q.evaluate(()=>window.__rf.openSolo());await q.waitForTimeout(400);await q.click('#sh-rf');await q.waitForTimeout(500);await q.click('.rf-go');
   await q.waitForSelector('.rf-a',{timeout:5000});
   const look=async(round,count)=>{
    const got=await q.$$eval('.rf-a',els=>els.map(e=>{const r=e.getBoundingClientRect();return {h:r.height,b:r.bottom};}));
    if(got.length!==count)fail(`${type} ${W}x${H}: round ${round} should offer ${count} answers, it offers ${got.length}`);
    if(got.some(x=>x.h<62||x.b>H))fail(`${type} ${W}x${H}: at round ${round} an answer box is too small or runs off the bottom (${JSON.stringify(got)})`);
   };
   await look(1,2);
   for(const [round,count] of [[5,3],[11,4]]){
    await q.evaluate(r=>{window.__rf.rf().run.round=r-1;},round);
    const right=await q.evaluate(()=>window.__rf.rf().run.q.correct);
    await q.dispatchEvent(`.rf-a[data-i="${right}"]`,'pointerdown',{bubbles:true});
    await q.waitForFunction(r=>window.__rf.rf().phase==='question'&&document.querySelector('.rf-round')?.textContent==='ROUND '+r&&document.querySelector('.rf-a'),round,{timeout:20000}).catch(()=>fail(`${type} ${W}x${H}: ramp test: never reached round ${round}`));
    await look(round,count);
   }
   await q.close();
  }
  // leaving mid-run: Home asks first, Keep playing goes on, Leave ends the run and counts what was scored; the clock does not run on behind the next screen
  if(type==='bigger'&&W===390){
   const q=await b.newPage({viewport:{width:W,height:H}});q.on('pageerror',e=>{errs.push(String(e));console.error('PAGE ERROR',String(e));});
   await q.goto('http://127.0.0.1:'+server.address().port+'/test?rf=1&rftype='+type);await q.waitForFunction('window.__rf',null,{timeout:20000});await q.waitForTimeout(1200);
   await q.evaluate(()=>window.__rf.openSolo());await q.waitForTimeout(400);await q.click('#sh-rf');await q.waitForTimeout(500);await q.click('.rf-go');await q.waitForSelector('.rf-a',{timeout:5000});
   const right=await q.evaluate(()=>window.__rf.rf().run.q.correct);await q.dispatchEvent(`.rf-a[data-i="${right}"]`,'pointerdown',{bubbles:true});
   await q.waitForFunction(()=>document.querySelector('.rf-round')?.textContent==='ROUND 2'&&document.querySelector('.rf-a'),null,{timeout:9000});
   await q.click('#toolbar-home-btn');
   await q.waitForTimeout(400);
   const asked=await q.evaluate(()=>/Leave|Keep playing/.test(document.body.innerText)&&document.getElementById('rf-screen').classList.contains('active'));
   if(!asked)fail(`${type} ${W}x${H}: Home during a run should ask before leaving (and stay on the game until you answer)`);
   else{
    await q.getByRole('button',{name:'Keep playing',exact:true}).click();await q.waitForTimeout(300);
    if(!await q.evaluate(()=>document.getElementById('rf-screen').classList.contains('active')&&!!document.querySelector('.rf-a')))fail(`${type} ${W}x${H}: Keep playing should return to the same question`);
    await q.click('#toolbar-home-btn');await q.waitForTimeout(300);
    await q.getByRole('button',{name:'Leave',exact:true}).click();await q.waitForTimeout(600);
    const st=await q.evaluate(()=>({phase:window.__rf.rf().phase,active:document.getElementById('rf-screen').classList.contains('active')}));
    if(st.active||st.phase==='question'||st.phase==='reveal')fail(`${type} ${W}x${H}: Leave should end the run and close the game (${JSON.stringify(st)})`);
    await q.waitForTimeout(1800);
    if(await q.evaluate(()=>window.__rf.rf().phase)!=='over'&&await q.evaluate(()=>window.__rf.rf().phase)!=='idle')fail(`${type} ${W}x${H}: the game kept running after Leave`);
   }
   await q.close();
  }
 }
 if(errs.length)fail('page errors '+errs.join('; '));
 if(!process.exitCode)console.log('Rapid Fire screen: fixed layout, tap lights up, reveal in place, auto-advance, the miss meter and run over at '+sizes.length+' phone sizes.');
 await b.close();server.close();});
