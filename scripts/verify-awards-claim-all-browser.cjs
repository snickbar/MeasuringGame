const fs=require('fs'),assert=require('node:assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const source=fs.readFileSync('index.html','utf8');
const extract=(name,async=false)=>source.match(new RegExp('  '+(async?'async ':'')+'function '+name+'\\([^\\n]*\\) \\{[\\s\\S]*?\\n  \\}'))[0];
const start=source.indexOf('  document.getElementById("achievements-content").addEventListener("click"');
const handler=source.slice(start,source.indexOf('  gachaBackBtn.addEventListener',start));
const code=`
let myProfile={coins:100,achClaimed:{old:true},cosmetics:{owned:{homeScreens:{existing:true}}}},deviceId='test',stored=structuredClone(myProfile),achJustClaimed=null,achHideDone=false;
const achClaiming=new Set(),achHold={},ACH_CATS=['Test'],ACH_ICON_IDS=new Set(),TROPHY_SVG='',db={},escapeHtml=s=>s;
const ACHIEVEMENTS=[{id:'old',name:'Old',target:1,reward:5},{id:'coins',name:'Coins',target:1,reward:20},{id:'home',name:'Home',target:1,reward:0,home:'new-home',homeLabel:'New home'},{id:'monthly',name:'Monthly',target:1,reward:0,mrw:{id:'m01',kindLabel:'Reaction',label:'January'}},{id:'locked',name:'Locked',target:2,reward:999}].map(a=>({...a,cat:'Test',desc:'Earn it',progress:()=>1}));
function achDone(a){return a.progress()>=a.target}function achChainOpen(){return true}function achClaimable(a){return !a.auto&&achDone(a)&&!myProfile.achClaimed[a.id]}
function updateCareerDot(){}function badgePinArt(){return null}function playSound(){}function flyCoinsToToolbar(){}function renderCoinBalance(){}
function ref(_,p){return p}function applyProfileData(_,p){myProfile=structuredClone(p)}function showAchToast(text){window.lastToast=text}
let saves=0,fail=false;async function runTransaction(_,change){saves++;await new Promise(r=>setTimeout(r,100));if(fail)throw Error('offline');stored=change(stored);return {committed:true,snapshot:{val:()=>stored}}}
async function claimAchievement(){throw Error('Bulk must not call individual reward popups')}function unclaimAchievement(){}
${extract('achBurstHtml')}
${extract('updateAwardClaimDot')}
${extract('renderAchievementsScreen')}
${extract('claimAllAchievements',true)}
${handler}
window.testAwards={ready:()=>renderAchievementsScreen(),state:()=>({profile:myProfile,saves,stored}),reset:()=>{myProfile={coins:100,achClaimed:{old:true}};stored=structuredClone(myProfile);fail=true;renderAchievementsScreen()}};
renderAchievementsScreen();
`;
const css=source.match(/<style>([\s\S]*?)<\/style>/)[1];
const html=`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><link rel="stylesheet" href="/anim/game-polish.css"></head><body><main><section class="screen active" id="achievements-screen"><div id="achievements-content"></div></section></main><script>${code}</script></body></html>`;
runFixture({html,widths:[320,390,412],height:780,out:'output/awards-claim-all',check:async({evaluate,screenshot,width})=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(let n=0;n<40&&!await evaluate('!!window.testAwards');n++)await wait(50);
 assert(await evaluate('!!window.testAwards'),'Awards fixture loads');
 assert.equal(await evaluate('document.querySelector(".ach-ready-box .items-stat-value").textContent'),'3');
 assert.equal(await evaluate('document.querySelector("#ach-hide-switch .items-stat-value").textContent'),'4','completed includes earned unclaimed awards');
 assert(await evaluate('document.querySelector("#ach-hide-switch").children[0].classList.contains("items-stat-value")&&document.querySelector("#ach-hide-switch").children[2].classList.contains("ach-switch-mini")'),'count, Completed, toggle order');
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'),'summary fits phone width');
 await screenshot('awards-'+width+'.png');
 await evaluate('document.getElementById("ach-claim-all").click()');
 assert.equal(await evaluate('window.testAwards.state().saves'),0,'first tap does not pay');
 assert.equal(await evaluate('document.getElementById("ach-claim-all").textContent'),'Tap again to claim');
 await evaluate('document.getElementById("ach-claim-all").click();document.getElementById("ach-claim-all").click()');await wait(250);
 const result=await evaluate('window.testAwards.state()');
 assert.equal(result.saves,1,'repeated taps cannot duplicate save');assert.equal(result.profile.coins,120);
 assert(result.profile.achClaimed.home&&result.profile.cosmetics.owned.homeScreens['new-home']&&result.profile.cosmetics.owned.homeScreens.existing&&result.profile.cosmetics.owned.monthly.m01,'all reward types and existing ownership survive');
 assert(!result.profile.achClaimed.locked,'incomplete awards never claimed');
 assert(await evaluate('document.getElementById("ach-claim-all").disabled'),'empty claim button disabled');
 await evaluate('document.getElementById("ach-hide-switch").click()');assert(await evaluate('document.getElementById("ach-hide-switch").getAttribute("aria-checked")==="true"'),'completed filter still works');
 await evaluate('window.testAwards.reset();document.getElementById("ach-claim-all").click();document.getElementById("ach-claim-all").click()');await wait(250);
 assert.equal(await evaluate('window.testAwards.state().profile.coins'),100,'failed batch never grants unsaved rewards');
 assert(await evaluate('!document.getElementById("ach-claim-all").disabled&&window.lastToast.includes("try again")'),'failed batch can retry');
 console.log('Awards claim-all passed at '+width+'px');
}}).catch(e=>{console.error(e);process.exitCode=1;});
