import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { roomGameFinished } from '../anim/room-safety.mjs';
const source = fs.readFileSync('index.html', 'utf8');
const actual = name => source.match(new RegExp('  (?:async )?function ' + name + '\\([^\\n]+\\{[\\s\\S]*?\\n  \\}'))[0];

const initialText={textContent:'0'};
vm.runInNewContext(source.match(/<script id="restore-visible-coins">([\s\S]*?)<\/script>/)[1],{
  localStorage:{getItem:key=>key==='mg_visibleWallet'?JSON.stringify({owner:'account',balance:4366}):null},
  document:{getElementById:()=>initialText},
});
assert.equal(initialText.textContent,'4366','restore the current number before deferred modules and auth finish loading');

const walletText = {}, cached = new Map();
const wallet = vm.createContext({walletAuthReady:false,walletProfileOwner:'guest',deviceId:'account',
  myProfile:{coins:5979},toolbarCoinCountEl:walletText,observedCoinOwner:'guest',observedCoinBalance:5979,
  coinArrival:{reset(){},update(balance){walletText.textContent=String(balance);}},formatCoinDisplay:String,CACHED_COINS_KEY:'legacy',
  lastVisibleWallet:null,localStorage:{setItem:(key,value)=>cached.set(key,value)},sparkleCoins(){},prefersReducedMotion:()=>true,toolbarCoinBalanceEl:{}});
vm.runInContext(actual('renderCoinBalance'),wallet);
wallet.renderCoinBalance();assert.equal(walletText.textContent,'…');assert.equal(cached.size,0);
wallet.walletAuthReady=true;wallet.renderCoinBalance();assert.equal(walletText.textContent,'…','never show a different owner’s balance');
wallet.walletProfileOwner='account';wallet.myProfile.coins=4366;wallet.renderCoinBalance();
assert.equal(walletText.textContent,'4366');assert.equal(wallet.myProfile.coins,4366,'display fix does not alter coins');
assert.equal(cached.get('legacy'),'4366');
wallet.walletAuthReady=false;wallet.walletProfileOwner='guest';wallet.myProfile.coins=5979;
wallet.renderCoinBalance();assert.equal(walletText.textContent,'4366','Home refresh keeps the last visible account balance while auth restores');
wallet.walletAuthReady=true;wallet.deviceId='other-account';wallet.renderCoinBalance();
assert.equal(walletText.textContent,'…','an actual account switch cannot reuse the prior owner’s coins');

const accountElements=new Map(),chipText={};
const account = vm.createContext({isNativeApp:true,accountUser:{displayName:'Test Player',email:'test@example.com'},
  settingsSignInBtn:{style:{}},settingsSignOutBox:{style:{}},settingsSignedInEmailEl:{},
  homeAccountChip:{hidden:true,classList:{toggle(){}},querySelector:()=>chipText,setAttribute(){}},toolbarSettingsBtn:{classList:{toggle(){},remove(){}}},acctHintSeen:()=>false,
  document:{getElementById:id=>{if(!accountElements.has(id))accountElements.set(id,{});return accountElements.get(id);}}});
vm.runInContext(actual('renderAccountUi'),account);account.renderAccountUi();
assert.equal(accountElements.get('settings-account-label').hidden,true,'signed-in identity is shown once, alongside Sign out');
assert.equal(account.settingsSignOutBox.style.display,'flex');
assert.equal(account.settingsSignedInEmailEl.textContent,'test@example.com');
assert.equal(chipText.textContent,'Test','the home chip shows the first name');
account.accountUser=null;account.renderAccountUi();assert.equal(chipText.textContent,'Guest · Sign in');account.accountUser={displayName:'Test Player',email:'test@example.com'};
account.accountUser=null;account.renderAccountUi();assert.equal(account.settingsSignedInEmailEl.textContent,'');
assert.equal(accountElements.get('settings-account-label').hidden,false,'guest status is visible after signing out');
assert.equal(account.settingsSignOutBox.style.display,'none');

const recap=vm.createContext({currentPlayers:{me:{score:0,roundsCounted:0},bot:{score:0}},currentPlayerId:'me',currentRoomCode:'TEST',
  roomState:{phase:'question',round:1,settings:{totalRounds:5}},currentSettings:{},
  roomGameFinished,computeRanks:()=>[{id:'me',rank:1}],formatAccuracy:String,HS:{HS_MAX_ROUNDS:10,hsPlaceOf:()=>1}});
vm.runInContext(source.match(/  function isGameOver\(\) [^\n]+/)[0]+'\n'+source.match(/  const isHlSettings = [^\n]+/)[0],recap);
vm.runInContext(actual('gameRecapTiles'),recap);
let rows=recap.gameRecapTiles();assert(rows.some(r=>r[0]==='Not finished'));assert(!rows.some(r=>['Rank','Place'].includes(r[1])));
recap.roomState={phase:'hs',settings:{mode:'highstakes'},hs:{stage:'bet',round:1,chips:{me:100},seatsAll:['me','bot']}};
rows=recap.gameRecapTiles();assert(!rows.some(r=>r[1]==='Place'));
recap.roomState.hs.stage='over';assert(recap.gameRecapTiles().some(r=>r[1]==='Place'));
assert(!recap.gameRecapTiles().some(r=>r[1]==='Room code'),'High Stakes completion has no room code tile');
for(const mode of ['classic','quick','teamvteam','bluff']){recap.roomState={phase:'final',round:5,settings:{mode,totalRounds:5}};assert(!recap.gameRecapTiles().some(r=>r[1]==='Room code'),'No completed room code in '+mode);}
recap.roomState={phase:'question',round:8,hlSurvived:5,settings:{mode:'teamworlds',variant:'hl'}};
rows=Object.fromEntries(recap.gameRecapTiles().map(([value,label])=>[label,value]));
assert.equal(rows['Rounds survived'],'5');assert.equal(rows['Round reached'],'8');assert.equal(rows.Stars,undefined);
assert(!actual('hostExit').includes('careerLedger.save'));assert(!actual('guestExit').includes('careerLedger.save'));

const classList=()=>{const values=new Set();return {toggle:(key,on)=>on?values.add(key):values.delete(key),contains:key=>values.has(key)}};
const toolbar={classList:classList()},tabs=[{classList:classList()},{classList:classList()}],content={};
const awards=vm.createContext({myProfile:{achClaimed:{}},ACHIEVEMENTS:[{id:'one',cat:'Test',name:'One',desc:'Test',target:1,reward:15,progress:()=>1}],
  ACH_CATS:['Test'],achChainOpen:()=>true,ACH_ICON_IDS:new Set(),badgeTierArt:()=>null,badgePinArt:()=>null,playerFrameCatalog:[],frameAwards:{},TROPHY_SVG:'',achHideDone:false,achJustClaimed:null,achClaiming:new Set(),achHold:{},escapeHtml:String,
  document:{getElementById:id=>id==='achievements-content'?content:toolbar,querySelectorAll:()=>tabs}});
for(const name of ['achDone','achClaimable'])vm.runInContext(source.match(new RegExp('  function '+name+'\\([^\\n]+'))[0],awards);
vm.runInContext(['updateCareerDot','updateAwardClaimDot','renderAchievementsScreen'].map(actual).join('\n'),awards);
awards.renderAchievementsScreen();assert(tabs.every(tab=>tab.classList.contains('has-dot')));
awards.myProfile.achClaimed.one=true;awards.renderAchievementsScreen();
assert(!toolbar.classList.contains('has-claim'));assert(tabs.every(tab=>!tab.classList.contains('has-dot')),'last claim clears every tab dot without navigating');
// A tap on a label's words goes to the first button inside it: around a stepper that is the minus, around two choices it is the first one.
for (const [label] of source.matchAll(/<label\b[\s\S]*?<\/label>/g)) {
  const buttons = (label.match(/<button\b/g) || []).length, target = label.match(/^<label[^>]*\bfor="([\w-]+)"/)?.[1];
  assert(buttons < 2 || (target && label.includes(`<input id="${target}"`)), 'tapping the words must not press a button: ' + label.slice(0, 160));
}
// Maker Mayhem cards are dealt from invisible, so hovering or focusing one must never pause it.
assert(!/mm-object-box[^{}]*\{[^}]*animation-play-state:\s*paused/.test(fs.readFileSync('anim/mayhem.css', 'utf8')), 'a dealt card is never paused');
// Every start of the double-tap guard also dims the buttons it holds back.
assert.equal(source.split('navGuardAt = nowMs()').length - 1, 1, 'the guard is only started by startNavGuard()');
console.log('PASS: wallet owner/auth isolation, account identity, unfinished exit recaps and immediate award-dot refresh.');
