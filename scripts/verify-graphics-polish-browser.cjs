// Actual app styles and controllers with an isolated in-memory player profile.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),old=fs.readFileSync(path.join(__dirname,'verify-screen-visibility-browser.cjs'),'utf8'),scope={};
vm.runInNewContext(old.slice(old.indexOf('const dbStub='),old.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',scope);
const {dbStub,authStub,injected}=scope.parts;
const extra=String.raw`
window.__graphics={badges:()=>showCareerTab('badges'),howto:()=>openOverlay(howtoScreen),shop:()=>openGachaScreen('coins'),
 wb:()=>{ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));wbScreenEl.classList.add('active');wbScreenEl.dataset.tier='easy';wb={streak:0};wbContentEl.innerHTML='<div id="wb-mascots">'+wbMcHtml()+'</div>';wbMascotPose(true);},
 wbSwitch:()=>{document.getElementById('wb-mascots').dataset.pick='yes';wbMascotPose(true);},
 wbReady:()=>Promise.all([...wbPoseImages.values()].map(i=>i.decode().catch(()=>{}))),
 podium:()=>{ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));finalScreenEl.classList.add('active');roomState={gameId:'graphics-tie',settings:{mode:'party'}};currentPlayers={a:{name:'One',avatar:'av01'},b:{name:'Two',avatar:'av02'},c:{name:'Three',avatar:'av03'}};finalListEl.innerHTML='';const p=partyPodiumStage([{id:'a',rank:1,score:10},{id:'b',rank:1,score:10},{id:'c',rank:3,score:4}],currentPlayers,[['anim/mode-mascots/classic-ant-flag.webp','pd-m-ant']],true);finalListEl.appendChild(p.el);p.el.querySelector('.pd-skip').click();},
 robot:()=>{window.__reviewRobot?.hide();const host=document.createElement('div');host.id='robot-review-hud';host.style.cssText='position:fixed;inset:80px 0 0;z-index:1000;background:#fff8ee';const card=document.createElement('div');card.style.cssText='position:absolute;top:220px;left:80px;width:190px;height:100px;border:2px solid #b99a6b;border-radius:16px';host.appendChild(card);document.body.appendChild(host);window.__reviewRobot=createQuickRobot({hud:host,cardFor:()=>card,reduceMotion:()=>false});window.__reviewRobot.react('review:'+performance.now(),50);}
};`;
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
html=html.replace('\n</script>\n</body>',injected+extra+'\n</script>\n</body>');
runFixture({html,widths:[360,390,412],height:844,out:'output/graphics-polish-v1',limitMs:180000,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 for(let n=0;n<250&&!await evaluate('window.__polish?.profile()?.stats?.gamesPlayed===8');n++)await new Promise(r=>setTimeout(r,30));
 await evaluate("for(const d of document.querySelectorAll('dialog[open]'))d.close();localStorage.setItem('mg_motion','full');document.documentElement.dataset.motion='full'");
 for(const [name,open]of [['badges','__graphics.badges()'],['howto','__graphics.howto()'],['shop','__graphics.shop()'],['lobby','await __polish.lobby()'],['podium','__graphics.podium()']]){
  await evaluate(`(async()=>{${open};window.scrollTo(0,0);await new Promise(r=>setTimeout(r,100));document.getElementById('ach-toast')?.remove();document.querySelectorAll('.coin-fly,.coin-award-popup').forEach(e=>e.remove());})()`);
  assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),name+' fits '+width);
  if(name==='badges')assert(await evaluate("getComputedStyle(document.querySelector('.bd-item')).fontSize==='12px'&&!!document.querySelector('.bd-item .bd-state')&&getComputedStyle(document.querySelector('.bd-grid')).gridTemplateColumns.split(' ').length===3"));
  if(name==='howto')assert(await evaluate("getComputedStyle(document.querySelector('.howto-polished-header')).borderTopWidth==='4px'&&!!document.querySelector('.howto-polished-header img[src$=\"howto-tv.webp\"]')"));
  if(name==='shop')assert(await evaluate("(()=>{const row=document.getElementById('coin-pack-row').getBoundingClientRect(),c=document.querySelector('#coin-pack-row>.best-value').getBoundingClientRect();return Math.abs(row.width-c.width)<2})()"),'Featured pack fills row');
  if(name==='lobby')assert(await evaluate("getComputedStyle(document.getElementById('solo-add-bot-btn')).borderImageSource.includes('btn-cream')"));
  if(name==='podium')assert(await evaluate("[...document.querySelectorAll('.pd-rank-correction')].every(e=>{const r=e.getBoundingClientRect(),p=e.closest('.pd-pod').getBoundingClientRect();return r.width<p.width*.19&&getComputedStyle(e).backgroundImage.includes('party-results-podium')&&!e.querySelector('.medal')})"));
  if(name==='podium')assert(await evaluate("(async()=>{const images=[...document.querySelectorAll('.pd-m-ant img')];await Promise.all(images.map(i=>i.decode()));return images.length===3&&images.every(i=>i.naturalWidth===256&&i.naturalHeight===256)&&getComputedStyle(document.querySelector('.pd-ant-flag')).opacity==='1'&&document.querySelector('.pd-ant-party .mp-sprite').style.backgroundImage.includes('ant-motion-v4.webp')})()"),'Podium entrance and celebration use matching registered ant art');
  if(width===390)await screenshot(name+'-'+width+'.png');
 }
 await evaluate('__graphics.wb()');
 await evaluate('__graphics.wbReady()');
 await new Promise(r=>setTimeout(r,450));
 await evaluate(`window.__blinkSeen=[];window.__blinkObserver=new MutationObserver(rows=>{for(const r of rows)if(r.target.matches('.wb-drawn'))__blinkSeen.push(Number(r.target.dataset.wbFrame))});__blinkObserver.observe(document.getElementById('wb-mascots'),{subtree:true,attributes:true,attributeFilter:['data-wb-frame']});__graphics.wbSwitch()`);
 await new Promise(r=>setTimeout(r,700));
 const seen=await evaluate('window.__blinkSeen');assert(seen.some(n=>n>=7&&n<31),'Drawn connecting poses used (all six v3 gestures)');assert(seen.some(n=>n<7),'Settles into chosen pose');
 await evaluate('window.__blinkObserver.disconnect();__graphics.robot()');
 await new Promise(r=>setTimeout(r,450));
 // Sample through the drawn transition and its return, including the readable
 // held expression; the new one-shot action deliberately does not loop.
 const poses=[];for(let n=0;n<16;n++){poses.push(await evaluate("document.querySelector('#robot-review-hud .qr-sprite').style.backgroundPosition"));await new Promise(r=>setTimeout(r,65));}
 assert(new Set(poses).size>=4,'Robot uses drawn connecting frames');
 assert(await evaluate("Number(document.querySelector('#robot-review-hud .qr-sprite').style.getPropertyValue('--n'))>=5"));
 await evaluate("window.__reviewRobot.hide();document.getElementById('robot-review-hud').remove()");
 console.log('Graphics polish at '+width+'px: menus, readable badges, featured pack, tied podium, drawn transitions and robot frames passed');
}}).catch(e=>{console.error(e);process.exitCode=1});
