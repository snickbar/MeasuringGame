import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ensureBotProfile,botGuess,botPick,botDelay,scheduleBotTurn,planBotReaction,emitBotReaction} from '../functions/public-bots.mjs';
import {reduceParty,publicView} from '../functions/party-engine.mjs';
const seeded=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const game={random:seeded(7),room:{round:1,phase:'question',players:{},guesses:{},questionEndsAt:61000},questions:[{answer:1234.56,prompt:'How many of these objects fit?'}],botAt:{}};
for(let i=0;i<4;i++){game.room.players['b'+i]={isBot:true,name:'Player '+i};ensureBotProfile(game,'b'+i);}
const profiles=Object.values(game.botProfiles),signature=p=>JSON.stringify([p.skill,p.format,p.bias,p.pace,p.risk,p.roundUnit,p.emoji,p.chatterChance]);
const initial=profiles.map(signature);
assert.equal(new Set(profiles.map(p=>p.skill)).size,3,'Roster mixes abilities');
assert.equal(new Set(profiles.map(p=>p.format)).size,3,'Rounding and decimal habits are mixed independently');
assert.equal(new Set(profiles.map(p=>p.emoji)).size,4,'Every bot has its own favorite reaction');
const allowed=JSON.parse(fs.readFileSync(new URL('../functions/reactions.json',import.meta.url)));
assert(profiles.every(p=>allowed.includes(p.emoji)),'Favorite reactions exist in the game');
for(let i=0;i<4;i++)assert.equal(ensureBotProfile(game,'b'+i),profiles[i],'Seat retains its profile');
const averages={};
for(const skill of ['casual','regular','strong']) {
 const random=seeded(301),p={...profiles[0],skill,format:'precise',bias:0};let sum=0,poor=0,close=0;
 for(let i=0;i<4000;i++){
   const value=botGuess(p,1234.56,random),accuracy=Math.max(0,100-Math.abs(value/1234.56-1)*100);
   sum+=accuracy;if(accuracy<50)poor++;if(accuracy>95)close++;
 }
 averages[skill]=sum/4000;assert(poor>0&&close>0,'Even '+skill+' players have good and bad guesses');
}
assert(averages.strong>averages.regular+8&&averages.regular>averages.casual+10,'Skill levels differ without being infallible');
for(const format of ['round','precise','mixed'])for(const answer of [.001,.1,1,9.99,1234.56,1e5,1e12])for(let i=0;i<100;i++){
 const value=botGuess({...profiles[0],format},answer,game.random);
 assert(Number.isFinite(value)&&value>=.01&&value<=99999999.99,'Guess fits the human keypad');
 assert(Math.abs(value*100-Math.round(value*100))<.001,'At most two decimal places');
}
const rounder={...profiles[0],format:'round',skill:'regular',bias:0,roundUnit:1};
assert.equal(botGuess(rounder,1234.56,()=>.5)%100,0,'Rounder submits clean hundreds');
assert.equal(botGuess({...rounder,format:'precise'},1234.56,()=>.5),1234.56,'Precise player preserves hundredths');
const cautious={...profiles[0],risk:0,skill:'strong'};
const cards=[{playerId:'__truth__',value:10,truth:true},{playerId:'nearby',value:24},{playerId:'self',value:25}];
assert.equal(botPick(cautious,25,cards,'self',()=>.5).targetPlayerId,'nearby','Second chance follows their estimate, not the hidden correct answer');
assert.deepEqual(botPick(cautious,25,cards,'self',seeded(88)),botPick(cautious,25,cards.map(c=>({...c,truth:!c.truth})),'self',seeded(88)),'Truth markers cannot influence choices');
assert.equal(botPick({...cautious,risk:1},25,cards,'self',()=>.5).type,'doubledown');
assert.notEqual(botPick({...cautious,risk:1},undefined,cards,'self',()=>.5)?.type,'doubledown','No double down without a guess');
for(const p of profiles){const values=Array.from({length:20},()=>botDelay(p,'question','A different question',game.random));assert(new Set(values).size>15&&values.every(v=>v>=4500&&v<=52000),'Submission times vary');}
for(let i=0;i<4;i++)scheduleBotTurn(game,'b'+i,'question',1000);
const times=Object.values(game.botAt).sort((a,b)=>a-b);
assert(times.every(t=>t<58500)&&times.slice(1).every((t,i)=>t-times[i]>=2200),'Arrivals are staggered before the deadline');
assert.deepEqual(profiles.map(signature),initial,'Guesses/timing do not reroll personalities');
let seen=0,quiet=0;
for(let seed=1;seed<=120;seed++){
 const g={random:seeded(seed),room:{players:{},reactions:{}},botAt:{}};
 for(let i=0;i<4;i++){g.room.players['b'+i]={isBot:true,name:'Player '+i};ensureBotProfile(g,'b'+i);}
 const perBot={};let count=0;
 for(let round=1;round<=5;round++){
  g.room.round=round;g.room.phase='answers';const now=round*100000;
  planBotReaction(g,'answers',now);emitBotReaction(g,now+4000);
  g.room.phase='summary';planBotReaction(g,'summary',now+50000);emitBotReaction(g,now+54000);
  const reactions=Object.values(g.room.reactions).filter(r=>r.sentAt>=now&&r.sentAt<now+100000);
  assert(reactions.length<=1,'Never a volley of bot emojis');
  for(const reaction of reactions){assert.equal(reaction.emoji,g.botProfiles[reaction.playerId].emoji);perBot[reaction.playerId]=(perBot[reaction.playerId]||0)+1;count++;}
 }
 assert(Object.values(perBot).every(v=>v<=2));assert(count<=5);seen+=count;if(!count)quiet++;
}
assert(seen>30&&seen<360&&quiet>0,'Few occasional reactions, including entirely quiet matches');
let state=null,serial=0,now=1000000;
const deps={random:seeded(77),id:()=> 'O_'+String(++serial).padStart(18,'0'),avatarIds:['av01','av02','av03','av04','av05'],reactions:allowed,player:p=>p,questions:()=>Array.from({length:5},()=>({answer:1234.56,animationMs:100,prompt:'Test',unitId:'ant',targetId:'door'}))};
const act=(action,extra={})=>{const r=reduceParty(state,'human',{action,...extra},now,deps);state=JSON.parse(JSON.stringify(r.state));return r.result;};
const result=act('join',{player:{name:'Sam',avatar:'av01',playerFrame:24}});act('ready');now+=3100;act('tick');
const originals=Object.fromEntries(Object.entries(state.games[result.code].botProfiles).map(([id,p])=>[id,signature(p)]));
for(let i=0;i<500&&state.games[result.code].room.phase!=='final';i++){now+=2000;act('tick');}
const finished=state.games[result.code];assert.equal(finished.room.phase,'final');assert.equal(finished.room.players[result.playerId].playerFrame,24);
for(const [id,p] of Object.entries(finished.botProfiles))assert.equal(signature(p),originals[id],'Profile survives five serialized rounds');
assert(!/botProfiles|botPlans|chatterChance|lastGuessDelay/.test(JSON.stringify(publicView(state))),'Private profiles and plans never leak');
console.log('Online bot personalities passed:',JSON.stringify({averageAccuracy:averages,emojiAveragePerMatch:seen/120,quietMatches:quiet}));
