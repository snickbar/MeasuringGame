// Capture the current Settings layout using isolated data; never writes to a live account.
const fs=require('fs'),path=require('path'),vm=require('vm');
const {runFixture}=require('./browser-fixture.cjs');
const src=fs.readFileSync(path.join(__dirname,'verify-code-reward-browser.cjs'),'utf8'),scope={require,__dirname,console};
vm.runInNewContext(src.slice(0,src.indexOf('const wait='))+';globalThis.review={html,dbStub,authStub};',scope);
const {html,dbStub,authStub}=scope.review;
runFixture({html,widths:[320,390,412],height:840,out:'output/settings-code-review',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,call,sessionId})=>{
 for(let n=0;n<250&&!await evaluate('window.__codes?.ready()');n++)await new Promise(r=>setTimeout(r,30));
 await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none';__codes.setup()");
 await evaluate(`(()=>{const s=document.createElement('style');s.textContent='#ach-toast,#delight-toast,.coin-award-popup,.mg-toast,.coin-toast{display:none!important}img[src$="/coin-pouch/coin.webp"]{visibility:hidden!important}';document.head.append(s);const $=id=>document.getElementById(id);$('settings-version').hidden=false;$('settings-version').textContent='Version 1.0 · Current build';$('settings-updates-card').hidden=false;$('settings-update-net').hidden=false;$('settings-update-row').hidden=false;window.scrollTo(0,0)})()`);
 await evaluate('document.fonts.ready');await new Promise(r=>setTimeout(r,500));
 const height=await evaluate('document.documentElement.scrollHeight');
 const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width,height,scale:1}},sessionId);
 fs.writeFileSync(path.join(__dirname,'../output/settings-code-review/settings-refined-'+width+'.png'),Buffer.from(r.data,'base64'));
 console.log('Settings '+width+'px: '+height+'px tall');
}}).catch(e=>{console.error(e);process.exitCode=1});
