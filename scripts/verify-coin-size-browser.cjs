// The toolbar coin number shrinks as the balance gets longer, and always sits inside the plaque (no overflow), at every phone width.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const existing=fs.readFileSync(path.join(root,'scripts/verify-game-polish-browser.cjs'),'utf8');
const sandbox={};vm.runInNewContext(existing.slice(existing.indexOf('const dbStub='),existing.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',sandbox);
const {authStub}=sandbox.parts;
// The shared fake database does not hand out its change announcer; this test needs it to give the player coins from outside.
assert(sandbox.parts.dbStub.includes('window.__fakeDB={read,put};'),'The fake database exposes read and put');
const dbStub=sandbox.parts.dbStub.replace('window.__fakeDB={read,put};','window.__fakeDB={read,put,notify};');
const html=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
const script=String.raw`(async()=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(const d of document.querySelectorAll('dialog[open]'))d.close();
 let out_t;const c=document.getElementById('toolbar-coin-count'),box=document.getElementById('toolbar-coin-box'),out=[];
 for(const t of ['7','120','1234','9999+']){c.textContent=t;await wait(80);out_t=c.textContent;const a=c.getBoundingClientRect(),b=box.getBoundingClientRect();out.push({t:out_t,want:t,len:c.dataset.len,fs:parseFloat(getComputedStyle(c).fontSize),left:a.left-b.left,right:b.right-a.right});}
 return JSON.stringify(out);
})()`;
runFixture({html,widths:[320,360,412],modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate})=>{
 await evaluate("new Promise(r=>{const t=()=>document.getElementById('home-screen')?.classList.contains('active')?r(true):setTimeout(t,50);t()})");
 await evaluate('new Promise(r=>setTimeout(r,6000))');
 const rows=JSON.parse(await evaluate(script));
 for(const r of rows){assert.equal(r.len,String(r.t.length),'length marked for '+r.t);assert(r.left>=2&&r.right>=2,width+': '+r.t+' sits inside the plaque with room at both sides: '+JSON.stringify(r));}
 assert(rows[3].fs<rows[0].fs&&rows[2].fs<rows[0].fs&&rows[3].fs<=rows[2].fs,'longer numbers get a smaller font: '+JSON.stringify(rows));
 console.log({pass:true,width,checks:'coin number fits the plaque and shrinks for long balances',sizes:rows.map(r=>r.t+':'+r.fs)});
}}).catch(e=>{console.error(e);process.exitCode=1});
