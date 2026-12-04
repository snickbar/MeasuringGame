// Visual proposal only. Mutates an isolated browser fixture, never app source.
const fs=require('fs'),path=require('path'),vm=require('vm');
const {runFixture}=require('./browser-fixture.cjs');
const src=fs.readFileSync(path.join(__dirname,'verify-code-reward-browser.cjs'),'utf8'),scope={require,__dirname,console};
vm.runInNewContext(src.slice(0,src.indexOf('const wait='))+';globalThis.review={html,dbStub,authStub};',scope);
const {html,dbStub,authStub}=scope.review;
const proposed=String.raw`(()=>{
 const $=id=>document.getElementById(id),style=document.createElement('style');
 style.textContent=\`#settings-screen .settings-card{padding:12px;margin-bottom:12px;border-radius:17px}
 #settings-screen .settings-card h3{font-size:16px;margin-bottom:9px}
 #settings-screen #settings-account-card{display:block;padding:12px}
 #settings-account-label,#settings-account-hint{display:none!important}
 #settings-screen #settings-account-card .settings-signed-in-box{display:block!important}
 #settings-screen #settings-account-card .google-account-row{margin:0;font-size:14px}
 #settings-screen #review-manage-account{margin-top:8px;font-size:13px}
 #review-manage-account>summary{min-height:32px;display:flex;align-items:center;cursor:pointer}
 #review-manage-account button{min-height:44px}
 #settings-screen #settings-toggles-panel label{min-height:48px;border-bottom:1px solid #9f8b6426;font-size:14px}
 #settings-screen #settings-sound-toggle,#settings-screen #settings-vibe-toggle{width:64px;height:40px}
 #settings-screen #settings-sound-toggle::after,#settings-screen #settings-vibe-toggle::after{width:28px;height:28px;margin-top:-14px}
 #settings-screen #settings-sound-toggle.is-on::after,#settings-screen #settings-vibe-toggle.is-on::after{transform:translateX(23px)}
 #settings-screen .comfort-block{display:flex;align-items:center;gap:8px;margin:10px 0 0}
 #settings-screen .comfort-head{flex:0 0 86px;font-size:14px;margin:0}
 #settings-screen .seg{flex:1;gap:4px}
 #settings-screen .seg button{min-height:44px;padding:4px;font-size:13px}
 #motion-hint{display:none}
 #settings-screen #settings-presets-card{padding:8px}
 #settings-screen #settings-presets-card #edit-preset-settings-btn{min-height:56px;border:0;background:none;box-shadow:none;padding:4px 6px}
 #settings-screen #settings-code-card{padding:12px}
 #settings-screen #settings-support-card{background:#ffe9deaa!important}
 #settings-screen #settings-support-card .settings-about-row{flex-direction:row;align-items:center;gap:10px}
 #settings-screen #settings-support-card h3{font-size:15px;margin:0;flex:1}
 #settings-screen #settings-tip-btn{width:154px;min-height:48px;font-size:15px!important;padding:5px 9px!important;gap:7px}
 #settings-screen #settings-tip-btn .tip-jar-art{width:25px;height:32px}
 #settings-screen #settings-tip-btn .tip-heart-art{width:22px;height:24px}
 #settings-screen #settings-support-card .settings-profile-hint{margin:8px 0 0;font-size:12px;text-align:left}
 #settings-screen #settings-about-card{padding:10px 12px}
 #settings-about-card>summary{cursor:pointer;min-height:44px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:4px}
 #settings-about-card>summary b{font-size:15px}
 #settings-about-card>summary small{font-size:11px}
 #settings-screen #settings-update-net{display:block}
 #settings-screen #settings-update-net[hidden]{display:none}
 #settings-screen #settings-update-net .comfort-head{margin-bottom:8px}
 #settings-screen #settings-update-net .seg-hint{margin-top:8px}
 #settings-screen .review-privacy{display:flex;align-items:center;justify-content:center;min-height:44px;margin:0 0 8px}
 #settings-screen #settings-privacy-btn{font-size:13px;text-decoration:underline}
 #settings-screen #settings-privacy-btn::after{display:none}
 \`;
 document.head.append(style);
 const manage=document.createElement('details');manage.id='review-manage-account';manage.innerHTML='<summary>Manage account &amp; data ▾</summary>';
 manage.append($('settings-sign-out-btn'),$('settings-delete-account-btn'));$('settings-account-card').append(manage);
 $('settings-presets-card').querySelector('h3').remove();$('settings-presets-card').querySelector('p').remove();$('edit-preset-settings-btn').querySelector('span').innerHTML='Game rules presets<small>Timer, rounds and object choices</small>';
 $('settings-code-card').querySelector('p').textContent='Preview your reward before claiming.';
 $('settings-support-card').querySelector('p').textContent='Optional tips earn a Supporter medal.';
 const about=$('settings-about-card'),details=document.createElement('details');details.id=about.id;details.className=about.className;
 details.innerHTML='<summary><b>App info &amp; updates ▾</b><small>Version 1.0 · Check for updates</small></summary>';
 const privacy=document.createElement('div');privacy.className='review-privacy';privacy.append($('settings-privacy-btn'));
 for(const id of ['settings-version','settings-update-net','settings-update-row'])details.append($(id));about.replaceWith(details);details.after(privacy);
 window.scrollTo(0,0);
})()`;
runFixture({html,widths:[390],height:840,out:'output/settings-code-review',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({evaluate,call,sessionId})=>{
 for(let n=0;n<250&&!await evaluate('window.__codes?.ready()');n++)await new Promise(r=>setTimeout(r,30));
 await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none';__codes.setup()");
 await evaluate("(()=>{const s=document.createElement('style');s.textContent='#ach-toast,#delight-toast,.coin-award-popup,.mg-toast,.coin-toast{display:none!important}img[src$=\"/coin-pouch/coin.webp\"]{visibility:hidden!important}';document.head.append(s)})()");
 await evaluate("document.getElementById('settings-version').hidden=false;document.getElementById('settings-version').textContent='Version 1.0.20261204184057-b393cf2';document.getElementById('settings-update-net').hidden=false;document.getElementById('settings-update-row').hidden=false;document.getElementById('update-net-hint').textContent='Choose which connection can download updates.';document.getElementById('settings-update-status').textContent='Your app is up to date.';window.scrollTo(0,0)");
 const shot=async name=>{await evaluate('document.fonts.ready');const height=await evaluate('document.documentElement.scrollHeight');const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:390,height,scale:1}},sessionId);fs.writeFileSync(path.join(__dirname,'../output/settings-code-review/',name),Buffer.from(r.data,'base64'));return height;};
 console.log('Current Settings height',await shot('settings-before.png'));
 await evaluate(proposed.replaceAll('\\`','`'));console.log('Proposed Settings height',await shot('settings-proposed.png'));
}}).catch(e=>{console.error(e);process.exitCode=1});
