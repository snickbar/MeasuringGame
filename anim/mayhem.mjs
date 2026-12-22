// Shared, deterministic rules. All transitions are committed against the current room snapshot.
export const MAYHEM_RULES = [
  {id:'odd',name:'Odd Couple',color:'#efa449',kind:'deal',text:'Pick one small object and one big object.'},
  {id:'twins',name:'Twin Peaks',color:'#54bfd5',kind:'deal',text:'Pick one object from each group of similar sizes.'},
  {id:'family',name:'Same Family',color:'#9fc959',kind:'deal',text:'Six objects from the same family.'},
  {id:'mix',name:'Mix Tape',color:'#ec8cbd',kind:'deal',text:'Six objects from six different worlds.'},
  {id:'double',name:'Double Stack',color:'#a37bd8',kind:'twist',text:'Pick three. The two bigger objects stack together.'},
  {id:'triple',name:'Triple Trouble',color:'#ed7d71',kind:'twist',text:'Pick three. Match their combined measured sizes.'},
  {id:'mystery',name:'Mystery Stack',color:'#6fa99d',kind:'twist',text:'One target stays a silhouette until the reveal.'},
  {id:'size',name:'Size Ray',color:'#85a6df',kind:'twist',text:'After you pick, one of the two objects gets resized.'},
  {id:'highlow',name:'High / Low',color:'#edc758',kind:'twist',text:'Everyone guesses HIGH or everyone guesses LOW.'},
];
export const MAYHEM_PICK_MS=30000, MAYHEM_SPIN_MS=5000, MAYHEM_SPIN_HOLD_MS=3000, MAYHEM_ANSWER_MS=60000;
// Each spin runs MAYHEM_SPIN_MS; the finale's first result then holds for MAYHEM_SPIN_HOLD_MS (shown big) before the second spin starts.
export const MAYHEM_SPIN_PERIOD_MS=MAYHEM_SPIN_MS+MAYHEM_SPIN_HOLD_MS, mayhemSpinStageMs=spins=>spins*MAYHEM_SPIN_MS+(spins-1)*MAYHEM_SPIN_HOLD_MS;
export const MAYHEM_PODIUM=[3,2,1], MAYHEM_BULLSEYE=2;
export const MAYHEM_BUFFER_MS=5000, MAYHEM_RULE_MS=5500, MAYHEM_READ_MS=5000;
const copy=x=>structuredClone(x),shuffle=(xs,rng)=>{const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const rule=id=>MAYHEM_RULES.find(r=>r.id===id);
function shape(v){if(v==null)return null;if(typeof v!=='object')return v;if(Array.isArray(v))return v.length?v.map(shape):null;const entries=Object.keys(v).sort().map(k=>[k,shape(v[k])]).filter(([,v])=>v!==null);return entries.length?Object.fromEntries(entries):null;}
const clean=x=>JSON.stringify(shape(x));
export const mayhemLap=s=>s.round>s.order.length*2?3:s.round>s.order.length?2:1;
export const mayhemRequired=s=>s.rules?.some(id=>['double','triple'].includes(id))?3:2;
export const mayhemEligible=s=>s.order.filter(id=>id!==s.maker);
// Presentation order is independent of the scoring ledger: winning guesses lead.
export const mayhemAnswerOrder=s=>[...(s.result?.entries||[])].sort((a,b)=>Number(b.closest)-Number(a.closest)||a.error-b.error||s.order.indexOf(a.id)-s.order.indexOf(b.id));
// The answer board: every losing guess pops in together as a pyramid, then the winner drops in big, then the points stamp lands.
export const MAYHEM_REVEAL_MS=10000, MAYHEM_LAST_GUESS_PAUSE_MS=1000;
export function mayhemRevealTimes(s){const entries=s.result?.entries||[],winners=entries.filter(e=>e.closest).length,losers=entries.length-winners,winnerAt=losers?1800:300;return {losers:losers?250:null,winner:winners?winnerAt:null,points:winners?winnerAt+1500:null};}
// Row sizes for n losing cards: a pyramid (small row on top, widest at the bottom), never more than `cap` cards in a row.
export function mayhemPyramidRows(n,cap=4){if(n<=0)return [];if(n<=cap)return [n];for(let k=2;k<=n;k++){const tri=k*(k+1)/2;let prev=0;const rows=Array.from({length:k},(_,i)=>{const cum=Math.round(n*((i+1)*(i+2)/2)/tri),size=cum-prev;prev=cum;return size;});if(rows.every(r=>r>=1&&r<=cap))return rows;}return [n];}
export const mayhemCanContinue=(s,now)=>['animation','reveal','summary'].includes(s.stage)&&now>=s.startedAt+MAYHEM_READ_MS;
// The SDK rejects undefined children; RTDB also removes empty maps and null fields.
// Keep every transition writable, including a finale with no Maker and an unanswered turn.
export const mayhemFirebaseValue=value=>JSON.parse(JSON.stringify(value));
export function mayhemMysteryClue(object){
  if(/(?:-ride|roller-coaster|ferris-wheel|carousel)$/.test(object.id))return 'Fairground ride';
  if(object.id==='zipper')return 'Clothing fastener';
  return 'Measured by '+(object.measurement?.dimension||'length');
}
export function newMayhem(ids,rng=Math.random){
  if(new Set(ids).size!==ids.length||ids.length<3||ids.length>10)throw Error('Mayhem needs 3–10 players');
  return {version:2,order:shuffle(ids,rng),round:0,total:ids.length*2+1,stage:'ready',scores:Object.fromEntries(ids.map(id=>[id,0])),accuracy:{},judged:{},rules:[],history:{}};
}
// No two cards in a deal may be the same size (or nearly), or the answer would just be 1. Walks the candidates in the order
// given and keeps the ones at least MAYHEM_MIN_GAP apart; relaxes to "any difference" only when a small family needs it.
export const MAYHEM_MIN_GAP=1.1;
const apart=(o,chosen,gap)=>chosen.every(c=>c.mm!==o.mm&&Math.max(o.mm,c.mm)/Math.min(o.mm,c.mm)>=gap);
function pickApart(candidates,count,gaps=[MAYHEM_MIN_GAP,1]){
  let best=[];
  for(const gap of gaps){const chosen=[];for(const o of candidates){if(apart(o,chosen,gap))chosen.push(o);if(chosen.length===count)return chosen;}if(chosen.length>best.length)best=chosen;}
  return best;
}
// Similar sizes, never the same: start from 12 neighbours by size and widen the window until six of them are far enough apart.
function pickNeighbours(ordered,rng){
  let from=Math.floor(rng()*Math.max(1,ordered.length-12)),to=from+12;
  for(;;){
    const chosen=pickApart(shuffle(ordered.slice(from,to),rng),6,[MAYHEM_MIN_GAP]);
    if(chosen.length===6)return chosen;
    if(from===0&&to>=ordered.length)return pickApart(shuffle(ordered,rng),6);
    from=Math.max(0,from-3);to+=3;
  }
}
function makeDeal(pool,families,id,rng){
  const usable=pool.filter(o=>o.mm>0),ordered=[...usable].sort((a,b)=>a.mm-b.mm),byId=new Map(usable.map(o=>[o.id,o]));
  if(usable.length<6)throw Error('Mayhem needs six available objects');
  // Only a tiny pool with too few different sizes ever needs the plain shuffle.
  const six=list=>{const chosen=pickApart(list,6);return (chosen.length===6?chosen:list.slice(0,6)).map(o=>o.id);};
  const all=()=>six(shuffle(usable,rng));
  if(id==='odd'||id==='twins'){
    let a,b;
    if(id==='odd'){const n=Math.max(3,Math.floor(ordered.length/4)),three=list=>{const mixed=shuffle(list,rng),chosen=pickApart(mixed,3);return chosen.length===3?chosen:mixed.slice(0,3);};a=three(ordered.slice(0,n));b=three(ordered.slice(-n));}
    else{let close=pickNeighbours(ordered,rng);if(close.length<6)close=shuffle(ordered,rng).slice(0,6);a=close.slice(0,3);b=close.slice(3);}
    return {cards:a.flatMap((o,i)=>[o.id,b[i].id]),groups:[a.map(o=>o.id),b.map(o=>o.id)]};
  }
  const groups=shuffle(families.map(f=>({...f,ids:f.ids.filter(id=>byId.has(id))})).filter(f=>f.ids.length>=6),rng);
  if(id==='family'&&groups.length)return {cards:six(shuffle(groups[0].ids,rng).map(id=>byId.get(id))),family:groups[0].name};
  if(id==='mix'){
    const chosen=[];for(const f of groups){const mixed=shuffle(f.ids,rng).map(id=>byId.get(id)),next=mixed.find(o=>apart(o,chosen,MAYHEM_MIN_GAP))||mixed.find(o=>apart(o,chosen,1));if(next)chosen.push(next);if(chosen.length===6)break;}
    if(chosen.length===6)return {cards:chosen.map(o=>o.id)};
  }
  return {cards:all()};
}
export function validMayhemSelection(s,ids){
  return Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.length===mayhemRequired(s)&&ids.every(id=>s.cards.includes(id))&&(!s.groups||s.groups.every(g=>ids.some(id=>g.includes(id))));
}
export function automaticMayhemSelection(s,rng=Math.random){
  if(s.groups){const ids=s.groups.map(g=>shuffle(g,rng)[0]);return ids.concat(shuffle(s.cards.filter(id=>!ids.includes(id)),rng).slice(0,mayhemRequired(s)-ids.length));}
  return shuffle(s.cards,rng).slice(0,mayhemRequired(s));
}
export function mayhemQuestion(s,ids,pool,describe){
  if(!validMayhemSelection(s,ids))throw Error('Invalid Maker selection');
  const objects=ids.map(id=>pool.find(o=>o.id===id));if(objects.some(o=>!(o?.mm>0)))throw Error('Missing Mayhem object');
  objects.sort((a,b)=>a.mm-b.mm);
  // Size Ray: decided at the deal, applied once the pair is known. It always makes the answer bigger (the small unit shrinks, or the bigger target grows), so it never drops under 1.
  const unit=objects[0],targets=objects.slice(1),ray=(s.rules||[]).includes('size')&&s.ray?.factor?{kind:s.ray.kind==='shrink'?'shrink':'grow',factor:s.ray.factor}:null,unitScale=ray?.kind==='shrink'?1/ray.factor:1,scale=ray?.kind==='grow'?ray.factor:1;
  const q={unitId:unit.id,targetId:targets[0].id,targetIds:targets.map(o=>o.id),ids:objects.map(o=>o.id),unitName:unit.name,targetName:targets.map(o=>o.name).join(' + '),unitMM:unit.mm*unitScale,targetMM:targets.map(o=>o.mm*scale),scale,unitScale,ray,hl:(s.rules||[]).includes('highlow')?(s.hl==='low'?'low':'high'):null,
    answer:targets.reduce((v,o)=>v+o.mm*scale,0)/(unit.mm*unitScale),hiddenId:(s.rules||[]).includes('mystery')?targets[0].id:null,clue:(s.rules||[]).includes('mystery')?mayhemMysteryClue(targets[0]):null};
  const subject=q.hiddenId?'the mystery object':targets.map(o=>o.name).join(' + ');
  q.prompt=describe?describe(unit,targets,{scale,unitScale,mystery:!!q.hiddenId}):`How many ${unit.name} units match ${targets.length>1?'the combined measured sizes of ':''}${subject}${scale===1?'':' at '+scale+'× size'}?`;
  return q;
}
const stage=(s,name,now,ms)=>({...s,version:2,stage:name,startedAt:now,endsAt:now+ms});
function beginQuestion(s,ids,pool,now,describe){return {...stage(s,'preview',now,MAYHEM_BUFFER_MS),q:mayhemQuestion(s,ids,pool,describe),selected:ids,guesses:{},picks:{}};}
export function dealMayhem(s,pool,families,now,rng=Math.random,describe){
  if(!['ready','summary'].includes(s.stage)||s.round>=s.total)return null;
  const round=s.round+1,lap=round>s.order.length*2?3:round>s.order.length?2:1;
  const rules=lap===1?[]:lap===2?[shuffle(MAYHEM_RULES,rng)[0].id]:[shuffle(MAYHEM_RULES.filter(r=>r.kind==='deal'),rng)[0].id,shuffle(MAYHEM_RULES.filter(r=>r.kind==='twist'),rng)[0].id];
  const ray=rules.includes('size')?{kind:rng()<.5?'shrink':'grow',factor:rng()<.5?2:4}:null,hl=rules.includes('highlow')?(rng()<.5?'high':'low'):null;
  const next={...stage(s,'intro',now,MAYHEM_BUFFER_MS),round,rules,ray,hl,maker:lap===3?null:s.order[(round-1)%s.order.length],previous:s.q||null,result:null,selected:[],guesses:{},picks:{},groups:null,family:null,...makeDeal(pool,families,rules.find(id=>rule(id).kind==='deal'),rng)};
  if(lap===3)next.finalSelection=automaticMayhemSelection(next,rng);
  return next;
}
export function scoreMayhem(s,now){
  const eligible=mayhemEligible(s),entries=eligible.filter(id=>Number.isFinite(s.guesses?.[id])).map(id=>({id,guess:s.guesses[id],error:Math.abs(s.guesses[id]-s.q.answer)})).sort((a,b)=>b.error-a.error);
  // High / Low: everyone is HIGH (a guess under the answer is out) or everyone is LOW (a guess over it is out). Out guesses never rank or score.
  const wrong=e=>s.q.hl==='high'?e.guess<s.q.answer-Math.max(1e-9,s.q.answer*1e-12):s.q.hl==='low'?e.guess>s.q.answer+Math.max(1e-9,s.q.answer*1e-12):false;
  for(const e of entries)e.out=wrong(e);
  const ranked=entries.filter(e=>!e.out),best=ranked.at(-1)?.error,tolerance=Math.max(1e-9,s.q.answer*1e-12),points=Object.fromEntries(s.order.map(id=>[id,0])),scores={...s.scores},accuracy={...s.accuracy},judged={...s.judged};
  const closest=new Set(ranked.filter(e=>Math.abs(e.error-best)<=tolerance).map(e=>e.id)),mult=mayhemLap(s)===3?2:1;
  for(const id of eligible){const entry=entries.find(e=>e.id===id),pct=entry?Math.max(0,100-Math.abs(entry.guess/s.q.answer-1)*100):0;
    // Podium: the closest guess earns 3, second 2, third 1 (ties share the place), and any guess within 1% adds a +2 bullseye.
    let n=0,rank=0,bullseye=false;
    if(entry&&!entry.out){rank=1+ranked.filter(o=>o.error<entry.error-tolerance).length;bullseye=entry.error<=s.q.answer*.01+tolerance;n=(MAYHEM_PODIUM[rank-1]||0)+(bullseye?MAYHEM_BULLSEYE:0);}
    points[id]=n*mult;scores[id]=(scores[id]||0)+points[id];accuracy[id]=(accuracy[id]||0)+pct;judged[id]=(judged[id]||0)+1;
    if(entry)Object.assign(entry,{accuracy:pct,closest:closest.has(id),rank,bullseye,out:!!entry.out,points:points[id]});
  }
  return {...stage(s,'reveal',now,MAYHEM_REVEAL_MS),scores,accuracy,judged,result:{entries,points,before:{scores:s.scores||{},accuracy:s.accuracy||{},judged:s.judged||{}}}};
}
export function mayhemStandings(s,before=false,ids=s.order){
  const old=before?s.result?.before:null;
  const scores=old?.scores||s.scores||{},accuracy=old?.accuracy||s.accuracy||{},judged=old?.judged||s.judged||{};
  const rows=ids.map(id=>({id,score:scores[id]||0,accuracy:(accuracy[id]||0)/(judged[id]||1)})).sort((a,b)=>b.score-a.score||b.accuracy-a.accuracy);
  let rank=0;return rows.map((r,i)=>{if(!i||r.score!==rows[i-1].score||Math.abs(r.accuracy-rows[i-1].accuracy)>1e-8)rank=i+1;return {...r,rank};});
}
export function mayhemAdvance(s,pool,families,now,{force=false,rng=Math.random,describe,animationMs=15000,away=[]}={}){
  if(!s||s.stage==='over')return null;
  // Players who are away (closed or minimized the app) never hold a turn up: an away Maker is auto-picked for, and once everyone still here has guessed the question moves on.
  const timed=now>=s.endsAt,eligible=mayhemEligible(s),gone=new Set(away),here=eligible.filter(id=>!gone.has(id)),waiting=here.length?here:eligible;
  if(s.version!==2&&s.stage!=='chance')return {...s,version:2,...(s.stage==='make'?{startedAt:now,endsAt:now+MAYHEM_PICK_MS}:{})};
  if(s.stage==='intro'&&timed)return (s.rules||[]).length?stage(s,'spin',now,mayhemSpinStageMs(mayhemLap(s)===3?2:1)):stage(s,'make',now,MAYHEM_PICK_MS);
  if(s.stage==='spin'&&timed)return stage(s,'rule',now,MAYHEM_RULE_MS);
  if(s.stage==='rule'&&timed)return mayhemLap(s)===3?beginQuestion(s,s.finalSelection,pool,now,describe):stage(s,'make',now,MAYHEM_PICK_MS);
  if(s.stage==='make'&&(timed||gone.has(s.maker)))return beginQuestion(s,automaticMayhemSelection(s,rng),pool,now,describe);
  if(s.stage==='preview'&&timed)return stage(s,'question',now,MAYHEM_ANSWER_MS);
  // When the last guess lands, hold a beat so the final guesser sees their lock-in before the screen changes.
  if(s.stage==='chance'||s.stage==='question'&&(timed||waiting.every(id=>s.guesses?.[id]!==undefined)&&now>=(Number(s.lastGuessAt)||0)+MAYHEM_LAST_GUESS_PAUSE_MS))return {...stage(s,'locked',now,MAYHEM_BUFFER_MS),picks:{}};
  if(s.stage==='locked'&&timed)return stage(s,'animation',now,Math.max(1000,Math.min(60000,Number(animationMs)||15000))+700);
  if(s.stage==='animation'&&(timed||force&&mayhemCanContinue(s,now)))return scoreMayhem(s,now);
  if(s.stage==='reveal'&&(timed||force&&mayhemCanContinue(s,now)))return {...stage(s,'summary',now,Math.max(15000,s.order.length*1700)),history:{...s.history,['r'+s.round]:{q:s.q,maker:s.maker||null,guesses:s.guesses||{},result:s.result,lap:mayhemLap(s)}}};
  if(s.stage==='summary'&&(timed||force&&mayhemCanContinue(s,now)))return s.round===s.total?stage(s,'over',now,0):dealMayhem(s,pool,families,now,rng,describe);
  return null;
}
export function mayhemAction(room,a,now,pool,describe){
  const s=room?.mayhem;if(!s||room.phase!=='mayhem'||room.paused||room.gameId!==a.gameId||s.round!==a.round||s.stage!==a.stage||!room.players?.[a.actor]||!s.order.includes(a.actor)||now>=s.endsAt)return;
  let next;
  if(a.action==='select'&&s.stage==='make'&&a.actor===s.maker&&validMayhemSelection(s,a.value))next=beginQuestion(s,a.value,pool,now,describe);
  if(a.action==='guess'&&s.stage==='question'&&a.actor!==s.maker&&s.guesses?.[a.actor]===undefined&&Number.isFinite(a.value)&&a.value>=0&&a.value<1e8)next={...s,guesses:{...s.guesses,[a.actor]:a.value},lastGuessAt:now};
  return next?mayhemFirebaseValue({...room,mayhem:next}):undefined;
}
export function commitMayhem(room,expected,next,host){
  if(room===null)return null;
  if(!room||room.phase!=='mayhem'||room.paused||room.gameId!==expected.gameId||!room.players?.[host]?.isHost||room.players[host].connected===false||clean(room.mayhem)!==clean(expected.mayhem))return;
  return mayhemFirebaseValue({...room,phase:next.stage==='over'?'final':'mayhem',round:next.round,mayhem:next,players:Object.fromEntries(Object.entries(room.players).map(([id,p])=>[id,next.order.includes(id)?{...p,score:next.scores?.[id]||0,accuracySum:next.accuracy?.[id]||0,roundsCounted:next.judged?.[id]||0}:p]))});
}
