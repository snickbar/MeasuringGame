// Naming a preset uses the game's own keyboard (never the phone keyboard), with a space bar and Clear, and the whole card fits small phones.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const {runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n'),fixture=fs.readFileSync('scripts/verify-game-polish-browser.cjs','utf8'),context={};
vm.runInNewContext(fixture.slice(fixture.indexOf('const dbStub='),fixture.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',context);
const api=`window.__pk={ready:()=>!!myProfile.stats?.gamesPlayed,run:(code)=>eval(code)};`;
const html=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs').replace('\n</script>\n</body>',api+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,height:640,widths:[320,360,412],out:'output/preset-keyboard',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':context.parts.dbStub,'/__fake/auth.mjs':context.parts.authStub},check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<400&&!await evaluate('window.__pk?.ready()');i++)await wait(20);await wait(300);
 await evaluate(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());__pk.run('openPresetSaveModal("2")')`);await wait(450);
 const s=JSON.parse(await evaluate(`(()=>{const i=document.getElementById('preset-save-name-input'),k=document.getElementById('preset-save-keyboard'),b=document.getElementById('preset-save-cancel-btn').getBoundingClientRect(),c=document.getElementById('preset-save-card').getBoundingClientRect();
  return JSON.stringify({ro:i.readOnly,mode:i.getAttribute('inputmode'),value:i.value,keys:k.querySelectorAll('.kbd-key').length,space:!!k.querySelector('.kbd-key-space'),clear:!!k.querySelector('.kbd-key-clear'),cancelBottom:b.bottom,top:c.top,vh:innerHeight,cardRight:c.right,vw:innerWidth})})()`));
 assert(s.ro&&s.mode==='none','the phone keyboard never opens');assert.equal(s.value,'Preset 2');
 assert(s.keys>=38&&s.space&&s.clear,'the game keyboard with space and Clear is in the card');
 assert(s.top>=0&&s.cancelBottom<=s.vh&&s.cardRight<=s.vw,'the whole card, Cancel included, fits the screen '+JSON.stringify(s));
 await screenshot('preset-'+width+'.png');
 const typed=await evaluate(`(()=>{const k=document.getElementById('preset-save-keyboard'),key=c=>k.querySelector('[data-key="'+c+'"]').click();
  k.querySelector('[data-action="clear"]').click();key(' ');'FUN'.split('').forEach(key);key(' ');key(' ');key('5');k.querySelector('[data-action="backspace"]').click();key('9');return document.getElementById('preset-save-name-input').value})()`);
 assert.equal(typed,'FUN 9','typing, Clear, backspace and the space bar (no leading or double spaces)');
 await evaluate(`document.getElementById('preset-save-cancel-btn').click()`);
 console.log({pass:true,width});
}}).catch(e=>{console.error(e);process.exitCode=1});
