import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import {playerFrameCatalog,frameAwards,canUsePlayerFrame,createEarnedFrameAchievements,playerFrameArt,shadedPalette,shinyFrames,isSupporterFrame} from '../anim/player-frames.mjs';
assert.equal(playerFrameCatalog.length,25);   // 0 to 23, plus frame 24: Jewel Setting, the Founders border (never earnable, see test:jewel-frame)
assert(isSupporterFrame(24));assert(!canUsePlayerFrame(24,true,{}));
for(let id=0;id<=20;id++){assert(canUsePlayerFrame(id,true,{}));assert.equal(canUsePlayerFrame(id,false,{}),id===0);}
for(const id of [-1,25,1.5,'21',NaN])assert(!canUsePlayerFrame(id,true,{}));
for(const id of [21,22,23]){const frame=playerFrameCatalog[id];assert.equal(frameAwards[frame.award],id);assert(!canUsePlayerFrame(id,true,{}));assert(!canUsePlayerFrame(id,false,{[frame.award]:true}));assert(canUsePlayerFrame(id,true,{[frame.award]:true}));}
const spec=JSON.parse(fs.readFileSync('scripts/approved-frames-2026-11-28.json','utf8'));
for(const o of spec.frames)for(const [name,hash]of [[o.id+'.webp',o.grayWebpSha256],['equipped-'+o.id+'.webp',o.equippedWebpSha256]]){assert.equal(crypto.createHash('sha256').update(fs.readFileSync('anim/player-frames/'+name)).digest('hex'),hash);assert(playerFrameArt(o.id));}
const objects=Array.from({length:101},(_,i)=>({id:'object-'+i}));let profile={modeStats:{highstakes:{wins:4},teamvteam:{games:9}},seenObjects:Object.fromEntries(objects.slice(0,99).map(o=>[o.id,true]))};
const awards=createEarnedFrameAchievements(()=>profile,objects);assert.deepEqual(awards.map(a=>a.progress()),[4,99,9]);
profile.modeStats.highstakes.wins=5;profile.modeStats.teamvteam.games=10;profile.seenObjects['object-99']=true;profile.seenObjects.unknown=true;profile.seenObjects['object-100']=false;assert.deepEqual(awards.map(a=>a.progress()),[5,100,10]);
for(const id of [10,17,21,22,23])for(const rgb of [[212,130,95],[79,176,224],[76,192,53]]){const palette=shadedPalette(rgb,shinyFrames.has(id));assert(palette[235][0]>palette[50][0],'shading retained after recoloring');}
const source=fs.readFileSync('index.html','utf8');
function fn(name){const start=source.indexOf('  async function '+name+'('),brace=source.indexOf('{',start);assert(start>=0);let i=brace+1,depth=1;for(;depth;i++){if(source[i]==='{')depth++;if(source[i]==='}')depth--;}return source.slice(start,i);}
let server,transactions=0;const notifications=[];const ctx=vm.createContext({myProfile:{...profile,coins:123,achClaimed:{},avatarFrames:{corgi:17}},deviceId:'owner',currentAvatar:'corgi',gameFrame:17,FRAME_LEVEL:3,achClaiming:new Set(),achHold:{},ACH_HOLD_MS:10,
 achDone:a=>a.progress()>=a.target,achChainOpen:()=>true,playSound(){},renderCoinBalance(){},renderAchievementsScreen(){},setTimeout(){},showAchToast(){throw Error('Unexpected claim failure')},ref:(_db,path)=>path,db:{},
 runTransaction:async(_ref,update)=>{transactions++;server=update(server);return{committed:true};},syncDiag:()=>'',uiDelight:{unlock:value=>notifications.push(value)},avatarLevel:()=>3,setDefaultFrame:(_avatar,id)=>{ctx.myProfile.avatarFrames.corgi=id;},setGameFrame:id=>{ctx.gameFrame=id;},console});
ctx.ACHIEVEMENTS=createEarnedFrameAchievements(()=>ctx.myProfile,objects);ctx.achClaimable=a=>a.progress()>=a.target&&!ctx.myProfile.achClaimed[a.id];server=structuredClone(ctx.myProfile);
vm.runInContext(fn('claimAchievement'),ctx);
for(const award of ctx.ACHIEVEMENTS){await Promise.all([ctx.claimAchievement(award.id),ctx.claimAchievement(award.id)]);await Promise.resolve();assert(server.achClaimed[award.id]);assert(canUsePlayerFrame(award.frame,true,ctx.myProfile.achClaimed));}
assert.equal(transactions,3,'one save per award');assert.equal(server.coins,123,'cosmetic claims do not change coins');assert.equal(notifications.length,3);assert.equal(ctx.myProfile.avatarFrames.corgi,17,'claiming does not overwrite equipped border');
assert.equal(ctx.gameFrame,17);notifications[0].equip();assert.equal(ctx.myProfile.avatarFrames.corgi,21);assert.equal(ctx.gameFrame,21,'explicit Equip also updates the current-game override');ctx.deviceId='other';notifications[1].equip();assert.equal(ctx.myProfile.avatarFrames.corgi,21,'old unlock popup cannot equip into a different account');
console.log('PASS five approved frame assets, 21 existing IDs/level unlocks, three new achievements and thresholds, saved progress, claim-once behavior, palette shading and safe optional Equip.');
