// Match-long online identities. These profiles/plans stay in private server
// state, independently of an avatar, and never enter the readable room.
const SKILLS={casual:{spread:1.35,slip:.20},regular:{spread:.65,slip:.12},strong:{spread:.24,slip:.06}};
const FORMATS=['round','precise','mixed'];
const EMOJIS=['👍','😅','🤔','🤞','🤷','😂','😎','👏','😀','🤭'];
const pick=(values,random)=>values[Math.min(values.length-1,Math.floor(random()*values.length))];
const between=(lo,hi,random)=>lo+(hi-lo)*random();
const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
const MAX_GUESS=99999999.99; // The same eight whole digits/two decimals as the human keypad.
function unused(values,profiles,key){const used=new Set(profiles.map(p=>p[key]));const left=values.filter(v=>!used.has(v));return left.length?left:values;}
export function ensureBotProfile(game,id) {
  game.botProfiles ||= {};
  if(game.botProfiles[id]) return game.botProfiles[id];
  const random=game.random,others=Object.values(game.botProfiles);
  return game.botProfiles[id]={
    skill:pick(unused(Object.keys(SKILLS),others,'skill'),random),
    format:pick(unused(FORMATS,others,'format'),random),
    bias:between(-.08,.08,random),pace:between(.65,1.5,random),risk:between(.06,.62,random),
    roundUnit:random()<.5?1:5,
    emoji:pick(unused(EMOJIS,others,'emoji'),random),
    chatterChance:random()<.3?0:between(.08,.23,random),reactionsSent:0,
  };
}
export function botGuess(profile,answer,random) {
  const level=SKILLS[profile.skill]||SKILLS.regular;
  // Most misses cluster near this person's ability; even a strong player can
  // occasionally misjudge an object badly. Precision and ability are separate.
  let error=((random()+random()+random())/3-.5)*2*level.spread+profile.bias;
  if(random()<level.slip) error+=(random()<.5?-1:1)*between(.45,1.5,random);
  let value=Math.max(.01,answer*Math.max(.03,1+error));
  if(value>MAX_GUESS) value=MAX_GUESS*between(.6,.995,random);
  const rounded=profile.format==='round'||profile.format==='mixed'&&random()<.7;
  if(rounded) {
    const step=Math.max(.01,10**(Math.floor(Math.log10(value))-1)*profile.roundUnit);
    value=Math.min(Math.floor(MAX_GUESS/step)*step,Math.max(step,Math.round(value/step)*step));
  }
  return clamp(Math.round(value*100)/100,.01,MAX_GUESS);
}
export function botPick(profile,ownGuess,answers,id,random) {
  const options=answers.filter(a=>a.playerId!==id);
  const hasGuess=Number.isFinite(ownGuess);
  if(hasGuess&&random()<profile.risk) return {type:'doubledown',targetPlayerId:id};
  if(!options.length) return hasGuess?{type:'doubledown',targetPlayerId:id}:null;
  // Reconsider their own estimate. Never inspect the truth flag, true-answer
  // player ID or actual answer when choosing a second-chance card.
  const spread=profile.skill==='strong'?.25:profile.skill==='casual'?.8:.45;
  const estimate=hasGuess?Math.max(.01,ownGuess*(1+between(-spread,spread,random))):pick(options,random).value;
  const softness=profile.skill==='strong'?.22:profile.skill==='casual'?.7:.4;
  const weights=options.map(a=>Math.exp(-Math.abs(Math.log((Math.max(0,a.value)+.01)/(estimate+.01)))/softness)+.001);
  let target=random()*weights.reduce((sum,w)=>sum+w,0),choice=options.at(-1);
  for(let i=0;i<options.length;i++){target-=weights[i];if(target<=0){choice=options[i];break;}}
  return {type:'pick',targetPlayerId:choice.playerId};
}
export function botDelay(profile,phase,prompt,random) {
  const question=phase==='question';
  let delay=question
    ? 2500+Math.min(7000,String(prompt||'').length*25)+between(2500,25000,random)*profile.pace
    : between(1800,10000,random)*(.65+profile.pace*.35);
  if(question&&random()<.15) delay+=between(5000,14000,random);
  const key=question?'lastGuessDelay':'lastPickDelay',min=question?4500:1800,max=question?52000:11500;
  delay=clamp(Math.round(delay),min,max);
  if(Number.isFinite(profile[key])&&Math.abs(delay-profile[key])<1800) {
    const adjustment=between(2200,5000,random);
    delay=delay+adjustment<=max?delay+adjustment:delay-adjustment;
  }
  profile[key]=Math.round(clamp(delay,min,max));return profile[key];
}
export function scheduleBotTurn(game,id,phase,now) {
  const r=game.room;
  if(!['question','answers'].includes(phase)) return;
  const field=phase==='question'?'guesses':'picks';
  if(r[field]?.[id]!==undefined) return;
  const profile=ensureBotProfile(game,id),q=game.questions[r.round-1],random=game.random;
  const deadline=phase==='question'?Math.min(r.questionEndsAt,r.graceEndsAt||Infinity):r.answersEndsAt;
  if(!Number.isFinite(deadline)||now>=deadline) return;
  let at=now+botDelay(profile,phase,q.prompt,random);
  const latest=Math.max(now,deadline-2500);
  at=Math.min(at,latest);
  // Separate normal deadlines by more than one heartbeat, rather than sending
  // a row of answers together. A late takeover still respects the real deadline.
  const others=Object.entries(game.botAt||{}).filter(([other])=>other!==id).map(([,time])=>time);
  for(let i=0;i<10&&others.some(time=>Math.abs(time-at)<2200);i++) at=at+2400<=latest?at+2400:Math.max(now,at-2700);
  game.botAt[id]=Math.round(at);game.botPlans ||= {};
  game.botPlans[id]={phase,round:r.round,...(phase==='question'
    ?{guess:botGuess(profile,q.answer,random)}
    :{pick:botPick(profile,r.guesses[id],r.answers,id,random)})};
}
export function planBotReaction(game,phase,now) {
  const r=game.room;
  if(game.lastBotReactionRound===r.round||game.botReaction||now<(game.nextBotReactionAt||0)) return;
  const candidates=Object.entries(r.players).filter(([id,p])=>{
    if(!p.isBot)return false;
    const profile=ensureBotProfile(game,id);
    return profile.reactionsSent<2&&game.random()<profile.chatterChance*(phase==='answers'?.4:1);
  });
  if(!candidates.length)return;
  const [id]=pick(candidates,game.random);
  game.botReaction={id,phase,round:r.round,at:now+Math.round(between(1000,3500,game.random))};
}
export function emitBotReaction(game,now) {
  const plan=game.botReaction,r=game.room;
  if(!plan||now<plan.at)return;
  delete game.botReaction;
  if(r.paused||plan.phase!==r.phase||plan.round!==r.round||!r.players[plan.id]?.isBot||
    now-plan.at>4000||game.lastBotReactionRound===r.round||now<(game.nextBotReactionAt||0))return;
  const profile=ensureBotProfile(game,plan.id);
  if(profile.reactionsSent>=2)return;
  r.reactions ||= {};
  r.reactions['r_bot_'+r.round+'_'+plan.id]={playerId:plan.id,name:r.players[plan.id].name,emoji:profile.emoji,sentAt:now};
  profile.reactionsSent++;game.lastBotReactionRound=r.round;game.nextBotReactionAt=now+30000;
}
