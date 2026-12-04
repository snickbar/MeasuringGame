const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),old=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};
vm.runInNewContext(old.slice(old.indexOf('const dbStub='),old.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);
let {dbStub,authStub,injected}=scope.parts;
dbStub=dbStub.replace('export async function update(r,v){',`export async function update(r,v){const rewardWrite=Object.keys(v).some(k=>k.startsWith('redeemedCodes'));if(rewardWrite&&window.__failCodeSave){window.__failCodeSave=false;throw Error('offline')}if(rewardWrite&&window.__loseCodeReply){window.__loseCodeReply=false;for(const[k,x]of Object.entries(v))put(r.p+'/'+k,x);notify(r.p);throw Error('reply lost')}`);
const extra=String.raw`
window.__codeSounds=[];const originalCodeSound=playSound;playSound=kind=>{window.__codeSounds.push(kind);originalCodeSound(kind);};
window.__codes={
 ready:()=>!!myProfile.stats?.gamesPlayed,
 setup:async()=>{accountUser={uid:'code-tester',email:'player@example.test'};localStorage.removeItem(repeatCodeKey(accountUser.uid));await update(ref(db,'profiles/'+deviceId),{coins:1000,redeemedCodes:{THANKYOU:1}});openOverlay(settingsScreen);document.getElementById('settings-account-label').hidden=true;document.getElementById('settings-signed-in-box').style.display='flex';document.getElementById('settings-signed-in-email-text').textContent='player@example.test';},
 check:async code=>{redeemInputEl.value=code;await redeemCode();},
 coins:()=>__fakeDB.read('profiles/'+deviceId).coins,
 signed:yes=>{accountUser=yes?{uid:'code-tester',email:'player@example.test'}:null;},
 used:()=>myProfile.redeemedCodes,
 dbCode:(code,value)=>__fakeDB.put('codes/'+code,value),
};`;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
html=html.replace('\n</script>\n</body>',injected+extra+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,widths:[320,390,412],height:740,out:'output/settings-code-review',limitMs:180000,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let n=0;n<250&&!await evaluate('window.__codes?.ready()');n++)await wait(30);
 await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();document.getElementById('install-banner').style.display='none';__codes.setup()");await wait(200);
 if(width===390){await screenshot('settings-current-top.png');console.log('Settings card dimensions',await evaluate("[...document.querySelectorAll('#settings-screen>.settings-card')].map(e=>({id:e.id,height:Math.round(e.getBoundingClientRect().height)}))"));}
 assert(await evaluate("document.getElementById('settings-screen').lastElementChild.id==='settings-debug-card'"),'Debug is last');
 assert(await evaluate("(()=>{const b=document.getElementById('settings-sign-out-btn'),r=b.getBoundingClientRect();return b.checkVisibility()&&r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth&&!b.closest('details')})()"),'Sign out stays directly visible and fits');
 assert(await evaluate("document.querySelector('#settings-about-card h3').textContent==='App info'&&document.querySelector('#settings-updates-card h3').textContent==='Updates'&&!document.querySelector('#settings-about-card #settings-update-btn')"),'App info and Updates are separate');
 await evaluate("window.__codeSounds=[];__codes.check('WRONG')");
 assert.equal(await evaluate("window.__codeSounds.filter(x=>x==='star').length"),0,'Invalid code has no success sound');
 await evaluate("__codes.check('thank-you')");
 assert.equal(await evaluate("window.__codeSounds.filter(x=>x==='star').length"),1,'Valid preview plays one success chime before any claim');
 assert(await evaluate("document.getElementById('code-reward-dialog').open"),'Used THANKYOU can preview its temporary test option');
 assert.equal(await evaluate('__codes.coins()'),1000,'Preview does not award coins');
 assert(await evaluate("document.querySelector('#code-reward-dialog [data-claim]').disabled"),'Used code cannot claim without opting in');
 assert(await evaluate("document.querySelector('#code-reward-dialog [data-code]').textContent==='THANKYOU'&&document.querySelector('#code-reward-dialog [data-coins]').textContent==='+100'"));
 if(width===390)await screenshot('code-preview.png');
 assert(await evaluate("(()=>{const d=document.getElementById('code-reward-dialog'),r=d.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&d.scrollWidth<=d.clientWidth+1})()"),'Reward popup fits');
 await evaluate("document.querySelector('#code-reward-dialog [data-cancel]').click()");await wait(30);assert.equal(await evaluate('__codes.coins()'),1000,'Cancel awards nothing');
 await evaluate("(async()=>{await __codes.check('THANKYOU');document.querySelector('#code-reward-dialog [data-repeat]').click()})()");
 assert(await evaluate("!document.querySelector('#code-reward-dialog [data-claim]').disabled"));
 await evaluate("document.querySelector('#code-reward-dialog [data-claim]').click();document.querySelector('#code-reward-dialog [data-claim]').click()");await wait(250);
 assert.equal(await evaluate('__codes.coins()'),1100,'Double tap pays once');
 assert(await evaluate("!document.getElementById('code-reward-dialog').open"));
 await evaluate("__codes.check('THANKYOU')");assert(await evaluate("document.querySelector('#code-reward-dialog [data-repeat]').checked"),'Repeat preference remembered on this device/account');
 await evaluate("window.__failCodeSave=true;document.querySelector('#code-reward-dialog [data-claim]').click()");await wait(200);
 assert.equal(await evaluate('__codes.coins()'),1100);assert(await evaluate("document.getElementById('code-reward-dialog').open&&!document.querySelector('#code-reward-dialog [data-claim]').disabled&&!!document.querySelector('#code-reward-dialog .crd-status').textContent"),'Failed save keeps retry available');
 await evaluate("document.querySelector('#code-reward-dialog [data-claim]').click()");await wait(200);assert.equal(await evaluate('__codes.coins()'),1200);
 await evaluate("(async()=>{await __codes.check('THANKYOU');window.__loseCodeReply=true;document.querySelector('#code-reward-dialog [data-claim]').click()})()");await wait(200);
 assert.equal(await evaluate('__codes.coins()'),1300);assert(await evaluate("document.getElementById('code-reward-dialog').open"));
 await evaluate("document.querySelector('#code-reward-dialog [data-claim]').click()");await wait(200);assert.equal(await evaluate('__codes.coins()'),1300,'Retry after lost commit response pays no second reward');
 await evaluate("(async()=>{await __codes.check('THANKYOU');__codes.signed(false);document.querySelector('#code-reward-dialog [data-claim]').click()})()");await wait(100);assert.equal(await evaluate('__codes.coins()'),1300,'Account switch cannot credit another profile');
 await evaluate("document.querySelector('#code-reward-dialog [data-cancel]').click();__codes.signed(true);__codes.dbCode('SPRING',{coins:50})");await wait(30);
 await evaluate("__codes.check('SPRING')");assert(await evaluate("document.querySelector('#code-reward-dialog .crd-test').hidden"),'Other codes have no repeat option');
 await evaluate("document.querySelector('#code-reward-dialog [data-claim]').click()");await wait(200);assert.equal(await evaluate('__codes.coins()'),1350);
 await evaluate("__codes.check('SPRING')");assert(await evaluate("!document.getElementById('code-reward-dialog').open&&document.getElementById('settings-code-status').textContent.includes('already')"),'Other codes stay single use');
 await evaluate("__codes.dbCode('ABCDEFGHIJKLMNOPQRST',{coins:100000});__codes.check('ABCDEFGHIJKLMNOPQRST')");
 assert(await evaluate("(()=>{const d=document.getElementById('code-reward-dialog');return d.open&&d.scrollWidth<=d.clientWidth+1})()"),'Longest code and maximum reward fit');
 await evaluate("document.querySelector('#code-reward-dialog [data-cancel]').click()");
 console.log(`Code rewards ${width}px: preview, cancel, claim, repeat opt-in, double tap, failed save, lost reply, account change and single-use codes passed`);
}}).catch(e=>{console.error(e);process.exitCode=1});
