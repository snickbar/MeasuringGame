import assert from 'node:assert/strict';
import {MAYHEM_RULES,newMayhem,dealMayhem,mayhemQuestion,mayhemAdvance,mayhemAction,commitMayhem,mayhemLap,automaticMayhemSelection,validMayhemSelection,scoreMayhem,mayhemCanContinue,mayhemMysteryClue} from '../anim/mayhem.mjs';
import {normalize,present} from '../anim/local-rooms.mjs';
import {uncoverFactEncounter,encounterFact,factMask} from '../anim/object-facts.mjs';
import {applyCareerRecord} from '../anim/career-ledger.mjs';
const pool=Array.from({length:72},(_,i)=>({id:'o'+i,name:'Object '+i,mm:10*Math.pow(1.18,i),category:'Toy'})),families=Array.from({length:6},(_,i)=>({name:'Family '+i,ids:pool.slice(i*12,i*12+12).map(o=>o.id)}));
let seed=123456;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
assert.throws(()=>newMayhem(['a','b']),/3–10/,'Maker Mayhem needs at least 3 players: with 2 the only guesser wins every round');assert.throws(()=>newMayhem(['a']),/3–10/);
for(const count of [3,5,10]){
 const ids=Array.from({length:count},(_,i)=>'p'+i),turns={};let now=1000,s=newMayhem(ids,rng),completed=0;
 while(s.stage!=='over'){
  s=present(normalize(s,()=>now)); // Every transition also survives an RTDB round trip.
  if(s.stage==='ready')s=dealMayhem(s,pool,families,now,rng);
  while(['intro','spin','rule'].includes(s.stage)){now=s.endsAt;s=mayhemAdvance(s,pool,families,now,{rng});}
  if(s.stage==='make'){assert.equal(s.endsAt-s.startedAt,30000);turns[s.maker]=(turns[s.maker]||0)+1;const picks=automaticMayhemSelection(s,rng);assert(validMayhemSelection(s,picks));const room={phase:'mayhem',gameId:'test',players:Object.fromEntries(ids.map(id=>[id,{isHost:id===ids[0],connected:true}])),mayhem:s};const action={gameId:'test',round:s.round,stage:'make',actor:s.maker,action:'select',value:picks};assert.equal(mayhemAction(room,{...action,actor:ids.find(id=>id!==s.maker)},now,pool),undefined);s=mayhemAction(room,action,now,pool).mayhem;}
  assert.equal(s.stage,'preview');assert.equal(s.endsAt-s.startedAt,5000);now=s.endsAt;s=mayhemAdvance(s,pool,families,now,{rng});assert.equal(s.stage,'question');assert(Number.isFinite(s.q.answer)&&s.q.answer>0);
  {const guessers=ids.filter(id=>id!==s.maker),room={phase:'mayhem',gameId:'test',players:Object.fromEntries(ids.map(id=>[id,{isHost:id===ids[0],connected:true}])),mayhem:s};let r=room;
   for(const [i,id] of guessers.entries()){r=mayhemAction(r,{gameId:'test',round:s.round,stage:'question',actor:id,action:'guess',value:s.q.answer},now+i,pool);assert(r,'guess accepted');}
   const lastAt=now+guessers.length-1;assert.equal(mayhemAdvance(r.mayhem,pool,families,lastAt+500,{rng}),null,'Holds a beat after the last guess');assert.equal(mayhemAdvance(r.mayhem,pool,families,lastAt+1000,{rng}).stage,'locked','Moves on one second after the last guess');}
  s.guesses=Object.fromEntries(ids.filter(id=>id!==s.maker).map(id=>[id,s.q.answer]));s=mayhemAdvance(s,pool,families,now,{rng});assert.equal(s.stage,'locked');assert.equal(mayhemAdvance(s,pool,families,s.startedAt+4999,{force:true}),null);now=s.endsAt;s=mayhemAdvance(s,pool,families,now,{rng,animationMs:23456});assert.equal(s.stage,'animation');assert.equal(s.endsAt-s.startedAt,24156);assert(!mayhemCanContinue(s,s.startedAt+4999));now=s.endsAt;s=mayhemAdvance(s,pool,families,now,{rng});assert.equal(s.stage,'reveal');assert.equal(mayhemAdvance(s,pool,families,s.startedAt+4999,{force:true}),null);
  if(s.maker)assert.equal(s.result.points[s.maker],0);
  const voters=count-(s.maker?1:0),each=5*(mayhemLap(s)===3?2:1);for(const id of ids.filter(id=>id!==s.maker))assert.equal(s.result.points[id],each);
  const saved=JSON.stringify(s.scores);s=mayhemAdvance(s,pool,families,s.endsAt,{rng});assert.equal(s.stage,'summary');assert.equal(JSON.stringify(s.scores),saved);assert.equal(mayhemAdvance(s,pool,families,s.startedAt+4999,{force:true}),null);const players=Object.fromEntries(ids.map(id=>[id,{isHost:id===ids[0]}]));const room={phase:'mayhem',gameId:'test',players,mayhem:s};strictValue(commitMayhem(room,room,s,ids[0]));completed++;now=s.endsAt;s=mayhemAdvance(s,pool,families,now,{rng});
 }
 assert.equal(completed,count*2+1);assert(ids.every(id=>turns[id]===2));assert.equal(Object.keys(s.history).length,s.total);
 console.log('PASS '+count+' players: equal Maker turns, all guesses, 5s buffers, animated reveal, no Second Chance, no Maker points, double finale, complete history');
}
for(const r of MAYHEM_RULES){
 let s={...newMayhem(['a','b','c']),round:3,rules:[r.id],ray:r.id==='size'?{kind:'shrink',factor:4}:null,hl:r.id==='highlow'?'low':null,stage:'make',cards:pool.slice(0,6).map(o=>o.id),maker:'a'};
 for(let i=0;i<20;i++){s=dealMayhem({...s,stage:'summary',round:2},pool,families,100,rng);if(s.rules[0]===r.id)break;}
 s={...s,rules:[r.id],ray:r.id==='size'?{kind:'shrink',factor:4}:null,hl:r.id==='highlow'?'low':null};const picks=automaticMayhemSelection(s,rng),q=mayhemQuestion(s,picks,pool);assert(validMayhemSelection(s,picks));assert(Math.abs(q.answer*q.unitMM-q.targetMM.reduce((n,v)=>n+v,0))<1e-7);
 if(['double','triple'].includes(r.id))assert.equal(q.targetIds.length,2);if(r.id==='mystery')assert(q.hiddenId);if(r.id==='size'){assert.equal(q.unitScale,.25);assert(q.answer>=4,'a shrunk unit always makes the answer bigger');}if(r.id==='highlow')assert.equal(q.hl,'low');if(s.groups)assert(!validMayhemSelection(s,s.groups[0].slice(0,2)));
}
let s=dealMayhem(newMayhem(['a','b','c']),pool,families,100,rng),room={phase:'mayhem',gameId:'race',players:{a:{isHost:true,connected:true},b:{},c:{}},mayhem:s};
const next=mayhemAdvance(s,pool,families,s.endsAt,{rng}),stored=present(normalize(room,()=>1));assert(commitMayhem(stored,room,next,'a'),'Firebase empty maps and key order must compare by meaning');assert.equal(commitMayhem({...stored,paused:true},room,next,'a'),undefined);assert.equal(commitMayhem(stored,room,next,'b'),undefined);assert.equal(commitMayhem({...stored,gameId:'new'},room,next,'a'),undefined);
const action={gameId:'race',round:s.round,stage:s.stage,actor:s.maker,action:'select',value:automaticMayhemSelection(s,rng)};assert.equal(mayhemAction(room,action,s.endsAt,pool),undefined);assert.equal(mayhemAction(room,{...action,round:99},100,pool),undefined);
const chance={...next,stage:'chance',guesses:{},picks:{}};assert.equal(mayhemAction({...room,mayhem:chance},{gameId:'race',round:chance.round,stage:'chance',actor:'b',action:'pick',value:'double'},100,pool),undefined);
let p={};for(let i=0;i<5;i++){p=uncoverFactEncounter(p,'enc'+i,['banana','banana','giraffe']);const before=JSON.stringify(p);p=uncoverFactEncounter(p,'enc'+i,['banana','giraffe']);assert.equal(JSON.stringify(p),before);assert.equal(encounterFact(p,'enc'+i,'banana'),i<3?i:encounterFact(p,'enc'+i,'banana'));assert.equal(Object.keys(p.objectFacts.banana).length,Math.min(3,i+1));}assert.equal(factMask(p.objectFacts.banana),7);assert(!p.seenObjects&&!p.stats);
const f=applyCareerRecord({}, {kind:'factEncounter',key:'once',ids:['banana']});assert.equal(factMask(f.objectFacts.banana),1);assert.deepEqual(applyCareerRecord(f,{kind:'factEncounter',key:'once',ids:['banana']}),f);
assert.equal(mayhemMysteryClue({id:'zipper-ride',category:'Toy'}),'Fairground ride');assert.equal(mayhemMysteryClue({id:'zipper'}),'Clothing fastener');let hidden=uncoverFactEncounter({},'mystery',['banana']);hidden=uncoverFactEncounter(hidden,'mystery',['banana','zipper']);assert.equal(encounterFact(hidden,'mystery','banana'),0);assert.equal(factMask(hidden.objectFacts.zipper),1);
console.log('PASS all nine rule formulas, selection constraints, deadlines, stale/duplicate actions, Firebase normalization, host ownership and one fact per encounter');
let missed=newMayhem(['a','b','c']),clock=100;
while(missed.stage!=='over'){
 const next=missed.stage==='ready'?dealMayhem(missed,pool,families,clock,rng):mayhemAdvance(missed,pool,families,missed.endsAt,{rng});
 assert(next,'Every missed-turn deadline must advance');const room={phase:'mayhem',gameId:'test',players:{a:{isHost:true},b:{},c:{}},mayhem:missed};strictValue(commitMayhem(room,room,next,'a'));missed=present(normalize(next,()=>clock));clock+=100;
}
assert(Object.values(missed.scores).every(n=>n===0));
console.log('PASS fully missed game auto-progresses through all Maker turns, guesses, animation and SDK-safe finale');

{ // Podium: 3/2/1 by closeness (ties share the place), +2 bullseye within 1%, double in the finale, Maker never scores.
 const base={...newMayhem(['m','a','b','c','d','e']),maker:'m',round:1,stage:'locked',q:{answer:100}};
 const score=(guesses,extra={})=>scoreMayhem({...base,...extra,guesses},500).result.points;
 assert.deepEqual(score({a:101,b:110,c:85,d:150,e:300}),{m:0,a:5,b:2,c:1,d:0,e:0},'closest 3 plus bullseye, second 2, third 1');
 assert.deepEqual(score({a:120,b:80,c:130,d:50,e:1}),{m:0,a:3,b:3,c:1,d:0,e:0},'a tie shares first place and skips second');
 assert.deepEqual(score({a:105,b:100.9,c:100.5}),{m:0,a:1,b:4,c:5,d:0,e:0},'any guess within 1% earns the bullseye, even when not closest');
 assert.deepEqual(score({a:140,b:160},{round:13}),{m:0,a:6,b:4,c:0,d:0,e:0},'finale doubles podium points');
 const r=scoreMayhem({...base,guesses:{a:101,b:110}},500).result.entries;assert(r.find(e=>e.id==='a').closest&&r.find(e=>e.id==='a').rank===1&&r.find(e=>e.id==='a').bullseye&&r.find(e=>e.id==='b').rank===2&&!r.find(e=>e.id==='b').closest);
 console.log('PASS podium scoring: 3/2/1, ties, bullseye, finale double');
}

{ // Size Ray never lets the answer drop under 1, whichever two objects are picked; High / Low drops guesses on the wrong side.
 const sz=(kind,factor)=>({...newMayhem(['a','b','c']),round:3,rules:['size'],ray:{kind,factor},stage:'make',cards:pool.slice(0,6).map(o=>o.id),maker:'a'});
 for(const kind of ['shrink','grow'])for(const factor of [2,4])for(let i=0;i<pool.length-1;i++){const pair=['o'+i,'o'+(i+1)],q=mayhemQuestion({...sz(kind,factor),cards:pair},pair,pool);
  assert(q.answer>=2*(pool[i+1].mm/pool[i].mm)-1e-9&&q.answer>=2-1e-9,'Size Ray always makes the answer bigger, never under 1');
  assert.equal(q.ray.kind,kind);assert.equal(kind==='shrink'?q.unitScale:q.scale,kind==='shrink'?1/factor:factor);}
 {const pair=['o3','o4'],q=mayhemQuestion({...sz('shrink',2),cards:pair},pair,pool);assert.equal(q.unitMM,pool[3].mm/2);assert(Math.abs(q.answer-2*pool[4].mm/pool[3].mm)<1e-9);}
 const hl=(side,guesses)=>scoreMayhem({...newMayhem(['m','a','b','c','d']),maker:'m',round:1,stage:'locked',q:{answer:100,hl:side},guesses},500).result;
 {const r=hl('high',{a:98,b:101,c:130,d:140});assert.deepEqual(r.points,{m:0,a:0,b:5,c:2,d:1});assert(r.entries.find(e=>e.id==='a').out);assert(!r.entries.find(e=>e.id==='b').out);}
 {const r=hl('low',{a:98,b:101,c:60,d:140});assert.deepEqual(r.points,{m:0,a:3,b:0,c:2,d:0});}
 {const r=hl('high',{a:90,b:80,c:50,d:10});assert.deepEqual(r.points,{m:0,a:0,b:0,c:0,d:0});assert(r.entries.every(e=>e.out&&!e.closest));}
 console.log('PASS Size Ray never under 1, High / Low wrong side is out and unranked');
}

{ // Away players never hold a turn up (same rule as the other modes): an away Maker is picked for at once, and the question moves on once everyone still here has guessed.
 const rng=()=>.3;let now=1000,s=dealMayhem(newMayhem(['m','a','b','c']),pool,families,now,rng);
 while(['intro','spin','rule'].includes(s.stage)){now=s.endsAt;s=mayhemAdvance(s,pool,families,now,{rng});}
 assert.equal(s.stage,'make');assert.equal(mayhemAdvance(s,pool,families,s.startedAt+1000,{rng}),null,'A present Maker keeps the full pick time');
 assert.equal(mayhemAdvance(s,pool,families,s.startedAt+1000,{rng,away:[s.maker]})?.stage,'preview','An away Maker is picked for straight away');
 s=mayhemAdvance(s,pool,families,s.endsAt,{rng});now=s.endsAt;s=mayhemAdvance(s,pool,families,now,{rng});assert.equal(s.stage,'question');
 const guessers=s.order.filter(id=>id!==s.maker),[g1,g2,g3]=guessers;
 const two={...s,guesses:{[g1]:5,[g2]:6},lastGuessAt:now};
 assert.equal(mayhemAdvance(two,pool,families,now+5000,{rng}),null,'Without the away rule the question waits for the third guesser');
 assert.equal(mayhemAdvance(two,pool,families,now+5000,{rng,away:[g3]})?.stage,'locked','The question does not wait for an away player');
 assert.equal(mayhemAdvance({...s,guesses:{},lastGuessAt:0},pool,families,now+5000,{rng,away:guessers}),null,'If everybody is away the normal timer still decides');
 console.log('PASS away Maker is auto-picked and away guessers do not hold the question up');
}

function strictValue(v,path="root"){assert(v!==undefined,"Firebase rejects undefined: "+path);if(v&&typeof v==="object")for(const [k,x]of Object.entries(v))strictValue(x,path+"."+k);}
{
 // The real object list has big clusters of equal sizes (24 objects are 300 mm). No deal may offer two cards of the same size, or the answer is just 1.
 const sizes=[5,8,20,25,40,50,80,100,150,150,150,200,200,200,200,200,250,250,250,300,300,300,300,300,300,400,400,450,500,600,600,600,900,1000,1000,1200,1500,1500,1500,1800,1800,2000,2400,3000,3000,5000,8000,12000,20000,50000];
 const crowded=sizes.flatMap((mm,i)=>[0,1].map(k=>({id:'c'+i+'_'+k,name:'C'+i,mm}))),groups=Array.from({length:7},(_,g)=>({name:'G'+g,ids:crowded.filter((_,i)=>i%7===g).map(o=>o.id)})),byId=new Map(crowded.map(o=>[o.id,o])),seen=new Set();
 for(let i=0;i<4000;i++){
  const d=dealMayhem({...newMayhem(['a','b','c'],rng),stage:'summary',round:i%2?3:0},crowded,groups,100,rng),mm=d.cards.map(id=>byId.get(id).mm).sort((a,b)=>a-b);seen.add(d.rules[0]||'plain');
  assert.equal(new Set(d.cards).size,6,'six different cards');
  for(let k=1;k<6;k++)assert(mm[k]/mm[k-1]>=(d.rules[0]==='family'?1.0001:1.1),(d.rules[0]||'plain')+' dealt sizes too close: '+mm);
  if(d.rules[0]==='twins')assert(d.groups.every(g=>g.length===3)&&d.groups.flat().every(id=>d.cards.includes(id)));
 }
 for(const id of ['twins','odd','family','mix','plain'])assert(seen.has(id),id+' covered');
 console.log('PASS no deal ever offers two same-size objects');
}
