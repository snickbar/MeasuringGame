// Avatar level-up pop-up: a finished game that lifts an owned avatar's level queues it; it shows before the player level-up,
// several avatars share one list, "See avatar" opens the avatar card and the next pop-up waits for it, and it fits small phones.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const {runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n'),fixture=fs.readFileSync('scripts/verify-game-polish-browser.cjs','utf8'),context={};
vm.runInNewContext(fixture.slice(fixture.indexOf('const dbStub='),fixture.indexOf('let checks='))+';globalThis.parts={dbStub,authStub};',context);
const api=`window.__alu={ready:()=>!!myProfile.stats?.gamesPlayed,
 owned:()=>AVATARS.filter(a=>isAvatarUnlocked(a)).slice(0,3),
 game:(me,others,key)=>{const players={p1:{avatar:me,name:'Me'}};others.forEach((a,i)=>players['b'+i]={avatar:a,isBot:true,name:'B'+i});currentPlayerId='p1';noteBotRounds({players,settings:{mode:'classic',totalRounds:3},round:3},key,3)},
 setAp:(id,n)=>{myProfile={...myProfile,avatarPoints:{...(myProfile.avatarPoints||{}),[id]:n}}},
 queue:(g)=>queueLevelUp(g),run:(code)=>eval(code),waiting:()=>levelUpWaiting.map(g=>g.type||'player'),open:()=>levelUpOpen};`;
const html=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs').replace('\n</script>\n</body>',api+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const card=`(()=>{const c=document.querySelector('#levelup-overlay .lu-card');if(!c)return null;const r=c.getBoundingClientRect();return {avatar:c.classList.contains('alu-card'),title:c.querySelector('h2').textContent,rows:c.querySelectorAll('.alu-row').length,chips:[...c.querySelectorAll('.alu-chip b')].map(b=>b.textContent),
 top:r.top,bottom:r.bottom,vh:innerHeight,lastRow:(()=>{const l=c.querySelector('.alu-list');if(!l)return 0;l.scrollTop=1e4;const q=[...l.children].at(-1).getBoundingClientRect(),lr=l.getBoundingClientRect();l.scrollTop=0;return q.bottom-lr.bottom})()}})()`;
runFixture({html,height:640,widths:[320,390],out:'output/avatar-levelup',modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':context.parts.dbStub,'/__fake/auth.mjs':context.parts.authStub},check:async({width,evaluate,screenshot})=>{
 for(let i=0;i<400&&!await evaluate('window.__alu?.ready()');i++)await wait(20);
 await wait(500);await evaluate("document.querySelector('[data-skip]')?.click();document.querySelectorAll('#levelup-overlay').forEach(e=>e.remove());__alu.run('levelUpWaiting.length=0;levelUpOpen=false')");
 const [a,b,c]=await evaluate('__alu.owned()');assert(c,'three owned avatars to test with');
 // A finished game that lifts my avatar from Level 2 to 3 (AP 30 -> 30+play AP) queues one avatar level-up.
 await evaluate(`__alu.setAp('${a}',30);__alu.setAp('${b}',0);__alu.run('levelUpOpen=true');__alu.queue({from:5,to:5,coins:120,pulls:1})`); // hold the queue so both are waiting, as after a game
 await evaluate(`__alu.game('${a}',['${b}'],'t-${width}-1')`);
 assert.deepEqual(await evaluate('__alu.waiting()'),['player','avatars'],'the game queued an avatar level-up behind the player one');
 await evaluate(`__alu.run('levelUpOpen=false;pumpLevelUps()')`);await wait(700);
 let s=await evaluate(card);assert(s?.avatar,'the avatar level-up shows first');assert.equal(s.title,'Avatar level up!');
 assert(s.chips.includes('New: Borders'),'it says what Level 3 opened ('+s.chips+')');
 assert(s.top>=0&&s.bottom<=s.vh,'the card fits the screen');
 await screenshot('one-'+width+'.png');
 await evaluate("document.getElementById('alu-close').click()");await wait(600);
 s=await evaluate(card);assert(s&&!s.avatar&&s.title==='Player level up!','the player level-up follows once it is closed');
 await evaluate("document.getElementById('lu-close').click()");await wait(200);
 // Several avatars (from two games) share one list; a jump of two levels lists both unlocks.
 await evaluate(`__alu.run('levelUpOpen=true');__alu.queue({type:'avatars',list:[{id:'${a}',from:2,to:3},{id:'${b}',from:0,to:2}]});__alu.queue({type:'avatars',list:[{id:'${c}',from:4,to:5},{id:'${a}',from:3,to:4}]});__alu.queue({type:'avatars',list:[{id:'${b}',from:2,to:3},{id:'${c}',from:5,to:6}]});__alu.run('levelUpOpen=false;pumpLevelUps()')`);await wait(700);
 s=await evaluate(card);assert(s?.avatar&&s.rows===3,'one list, one row per avatar ('+s?.rows+')');assert.equal(s.title,'Avatar level ups!');
 assert(s.top>=0&&s.bottom<=s.vh,'the list card fits the screen');assert(s.lastRow<=1,'the last row can scroll into view');
 const rowA=await evaluate(`[...document.querySelectorAll('.alu-row')].find(r=>r.dataset.aluAv==='${a}').innerText`);assert.match(rowA,/Level 4/,'merged rows show the highest level');
 await screenshot('many-'+width+'.png');
 // See avatar: the card opens, and a waiting player level-up holds until it is closed.
 await evaluate(`__alu.run('levelUpWaiting.push({from:6,to:6,coins:120,pulls:1})');document.querySelector('.alu-row').click()`);await wait(300);
 assert(await evaluate("!!document.getElementById('avatar-zoom-overlay')"),'tapping an avatar opens its avatar card');
 await wait(900);assert.equal(await evaluate(card),null,'the player level-up waits while the avatar card is open');
 await evaluate("document.getElementById('avatar-zoom-overlay').remove()");await wait(1200);
 s=await evaluate(card);assert(s&&!s.avatar,'then the player level-up shows');
 await evaluate("document.getElementById('lu-close').click()");
 console.log({pass:true,width});
}}).catch(e=>{console.error(e);process.exitCode=1});
