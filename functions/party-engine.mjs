// Only the trusted service runs this reducer. Answers and ownership never enter
// the readable room. A single bounded transaction arbitrates queue/seat races.
import {ensureBotProfile,scheduleBotTurn,planBotReaction,emitBotReaction} from './public-bots.mjs';
export const WAIT_MS = 30000, RECONNECT_MS = 300000, LEASE_MS = 20000;
export const REVEAL_GAP_MS=2500, WINNER_HOLD_MS=5500;
export const CLEANUP_BUFFER_MS=120000, FINAL_KEEP_MS=120000, LOBBY_MAX_MS=120000;
const COUNTDOWN_MS=3000, QUESTION_MS=60000, SECOND_CHANCE_MS=15000, ANIMATION_LEAD_MS=1000, ANIMATION_TAIL_MS=1500, SUMMARY_MS=6000;
// Five papers: the first appears immediately, four gaps, then the winner hold.
export const matchMaxDuration = questions => questions.reduce((total,q) => total + COUNTDOWN_MS + QUESTION_MS + SECOND_CHANCE_MS + ANIMATION_LEAD_MS + q.animationMs + ANIMATION_TAIL_MS + 4*REVEAL_GAP_MS + WINNER_HOLD_MS + SUMMARY_MS,0);
export const SETTINGS = Object.freeze({ mode: 'classic', publicMatch: true, totalRounds: 5,
  timerSeconds: 60, autoAdvanceEnabled: true, autoAdvanceSeconds: REVEAL_GAP_MS/1000,
  animationReveal: true, includeMakeBelieve: false, hostTransferMode: 'service' });
const NAMES = 'Sam Maria Jonathan Mike Alex Jamie Taylor Jordan Casey Morgan Riley Robin Chris Charlie Dana Jules Lee Jesse Pat Avery Cameron Dylan Erin Finley Frankie Harper Hayden Jade Kai Kelly Logan Max Nico Parker Quinn Reese Rory Sasha Sidney Skyler Terry Toby'.split(' ');
const phases = ['questionEndsAt','graceEndsAt','answersEndsAt','countdownEndsAt','animStartAt','animEndsAt','revealAdvanceAt','summaryAdvanceAt'];
const copy = value => structuredClone(value);
const humans = game => Object.values(game.members || {}).filter(m => !m.left);
const active = (game, now) => humans(game).filter(m => now - m.seenAt < LEASE_MS);
const inProgress = game => ['countdown','question','answers','animation','reveal','summary'].includes(game.room.phase);
const ownsReturnableSeat = (game,uid) => {
  const member=game?.members?.[uid];
  return !!(member&&game.room.players?.[member.seat]&&(!member.left||inProgress(game)&&humans(game).length));
};
const error = message => { throw new Error(message); };
const randomPick = (xs, random) => xs[Math.min(xs.length - 1, Math.floor(random() * xs.length))];
function hydrate(game,deps) {
  // RTDB removes empty maps; restore them before applying a server action.
  game.botAt ||= {}; game.members ||= {}; game.room.players ||= {};
  game.room.guesses ||= {}; game.room.picks ||= {};
  game.room.answers ||= []; game.room.revealOrder ||= [];
  game.random=deps.random; game.avatarIds=deps.avatarIds;
}
export function botName(used, random = Math.random) {
  const base = randomPick(NAMES.filter(n => !used.has(n)), random) || 'Player';
  let name = random() < .25 ? base + (10 + Math.floor(random() * 90)) : base;
  while (used.has(name)) name = base + (10 + Math.floor(random() * 990));
  return name;
}
export function scoreRound(room, answer) {
  const entries = Object.entries(room.guesses || {}).map(([playerId, guess]) => ({ playerId,
    name: room.players[playerId].name, flair: room.players[playerId].flair || 'classic',
    guess, effectiveGuess: guess, error: Math.abs(guess - answer), pickedBy: [] })).sort((a,b) => b.error-a.error);
  const best = entries.at(-1)?.error, closest = new Set(entries.filter(e => Math.abs(e.error-best) <= Math.max(1e-9, Math.abs(answer)*1e-12)).map(e=>e.playerId));
  for (const e of entries) {
    e.isClosest = closest.has(e.playerId); e.isSpotOn = e.error <= answer*.01+Math.max(1e-9, answer*1e-12); e.isPerfect = e.error < .005;
    e.accuracyPercent = Math.max(0, Math.min(100, 100-Math.abs(e.guess/answer-1)*100));
    e.basePoints = e.isClosest ? e.isSpotOn ? 5 : 3 : 0;
    e.doubledOwn = room.picks?.[e.playerId]?.type === 'doubledown';
    e.doubleDownPoints = e.doubledOwn && e.isClosest && entries.length >= 2 ? 2 : 0;
    e.consecutiveWins = e.isClosest ? (room.players[e.playerId].consecutiveWins || 0)+1 : 0;
  }
  const truthPickedBy = [];
  for (const [id,pick] of Object.entries(room.picks || {})) {
    if (pick.type !== 'pick' || pick.targetPlayerId === id) continue;
    const target = entries.find(e=>e.playerId===pick.targetPlayerId), p=room.players[id];
    if (target) target.pickedBy.push({playerId:id,name:p.name,avatar:p.avatar,points:0});
    if (pick.targetPlayerId === '__truth__' && !closest.has(id)) truthPickedBy.push({playerId:id,name:p.name,avatar:p.avatar,points:1});
  }
  const max = Math.max(0,...entries.map(e=>e.pickedBy.length)), points={};
  for (const e of entries) { e.crowdFavoritePoints = max>=2 && e.pickedBy.length===max ? 1:0; points[e.playerId]=e.basePoints+e.doubleDownPoints+e.crowdFavoritePoints; }
  for (const p of truthPickedBy) points[p.playerId]=(points[p.playerId]||0)+1;
  for (const [id,p] of Object.entries(room.players)) {
    const e=entries.find(e=>e.playerId===id); p.score=(p.score||0)+(points[id]||0);
    p.accuracySum=(p.accuracySum||0)+(e?.accuracyPercent||0); p.roundsCounted=(p.roundsCounted||0)+1;
    p.consecutiveWins=e?.consecutiveWins||0;
    if(e && (!p.bestGuess || e.accuracyPercent>p.bestGuess.percent)) p.bestGuess={percent:e.accuracyPercent,guess:e.guess,rawGuess:e.guess,answer,prompt:room.currentQuestion.prompt,round:room.round};
  }
  return {revealOrder:entries,revealIndex:0,lastRoundPoints:points,truthPickedBy};
}
function beginQuestion(game, now) {
  const r=game.room, q=game.questions[r.round-1];
  r.currentQuestion=copy(q); delete r.currentQuestion.answer; delete r.currentQuestion.animationMs;
  r.currentQuestion.powerupKey=r.gameId+'_'+r.round;
  r.phase='question'; r.guesses={}; r.picks={}; r.answers=[]; r.revealOrder=[]; r.revealIndex=0;
  r.lastRoundPoints={}; r.truthPickedBy=[]; r.graceEndsAt=null; r.animStartAt=null; r.animEndsAt=null;
  r.questionEndsAt=now+QUESTION_MS; r.questionClock={key:r.currentQuestion.powerupKey,duration:QUESTION_MS,waitUntil:now,startedAt:now};
  // Reclaim only at a question boundary, retaining every cosmetic and score.
  for(const m of humans(game)) if(m.pendingReturn && now-m.seenAt<LEASE_MS) { r.players[m.seat].isBot=false; m.pendingReturn=false; m.disconnectedAt=null; }
  game.botAt={};game.botPlans={};delete game.botReaction;
  for(const [id,p] of Object.entries(r.players)) if(p.isBot) scheduleBotTurn(game,id,'question',now);
}
function start(game, now) {
  const r=game.room, used=new Set(Object.values(r.players).map(p=>p.name));
  game.startedAt=now;
  game.expiresAt=now+matchMaxDuration(game.questions)+CLEANUP_BUFFER_MS+RECONNECT_MS;
  const avatars=new Set(Object.values(r.players).map(p=>p.avatar));
  while(Object.keys(r.players).length<5) {
    const n=Object.keys(r.players).length, name=botName(used,game.random); used.add(name);
    const avatar=randomPick(game.avatarIds.filter(id=>!avatars.has(id)),game.random)||game.avatarIds[0]; avatars.add(avatar);
    r.players['bot_'+n]={name,avatar,isBot:true,isHost:false,connected:true,score:0,frameIndex:n,joinedAt:now};
    ensureBotProfile(game,'bot_'+n);
  }
  r.phase='countdown'; r.countdownRound=1; r.countdownEndsAt=now+COUNTDOWN_MS; r.round=1;
}
function step(game, now) {
  const r=game.room;
  // Deadline is private and absolute: heartbeats, bot control and repeated
  // reconnects never extend it. The grace is budgeted once for the whole game.
  if(r.phase==='waiting'&&!game.expiresAt) game.expiresAt=(r.createdAt||now)+LOBBY_MAX_MS+RECONNECT_MS+CLEANUP_BUFFER_MS;
  if(r.phase!=='waiting'&&!game.expiresAt) {
    game.startedAt ||= r.createdAt || now;
    if(game.questions.every(q=>Number.isFinite(q.animationMs))) game.expiresAt=game.startedAt+matchMaxDuration(game.questions)+CLEANUP_BUFFER_MS+RECONNECT_MS;
  }
  if(game.expiresAt&&now>=game.expiresAt || game.finishedAt&&now-game.finishedAt>=FINAL_KEEP_MS) return false;
  for(const [id,reaction] of Object.entries(r.reactions||{})) if(now-reaction.sentAt>2000) delete r.reactions[id];
  for(const m of humans(game)) if(now-m.seenAt>=LEASE_MS && r.players[m.seat]) {
    if(!m.disconnectedAt) m.disconnectedAt=m.seenAt+LEASE_MS;
    const takeover=!r.players[m.seat].isBot;
    r.players[m.seat].isBot=true;
    if(takeover||!game.botAt[m.seat]) scheduleBotTurn(game,m.seat,r.phase,now);
  }
  if(!humans(game).length) return false;
  if(!active(game,now).length) {
    if(!r.paused) {
      r.paused=true;
      // The grace starts when the LAST human goes away, even if someone else
      // has been absent for much longer while a friend kept playing.
      r.pausedAt=Math.min(now,Math.max(...Object.values(game.members).map(m=>m.left?(m.leftAt||m.seenAt):m.seenAt+LEASE_MS)));
    }
    return now-r.pausedAt<RECONNECT_MS;
  }
  if(r.paused) {
    const delta=now-r.pausedAt;
    if(delta>=RECONNECT_MS) return false;
    if(r.lobbyEndsAt) r.lobbyEndsAt+=delta;
    for(const key of phases) if(r[key]) r[key]+=delta;
    for(const key of Object.keys(game.botAt||{})) game.botAt[key]+=delta;
    if(game.botReaction) game.botReaction.at+=delta;
    if(game.nextBotReactionAt) game.nextBotReactionAt+=delta;
    r.paused=false; r.pausedAt=null;
  }
  emitBotReaction(game,now);
  if(r.phase==='waiting') {
    const present=active(game,now);
    if(present.length && present.every(m=>m.ready) || now>=r.lobbyEndsAt) start(game,now);
    return true;
  }
  if(r.phase==='countdown' && now>=r.countdownEndsAt) beginQuestion(game,now);
  const q=game.questions[r.round-1];
  if(r.phase==='question') {
    for(const [id,p] of Object.entries(r.players)) if(p.isBot && r.guesses[id]===undefined) {
      if(game.botPlans?.[id]?.phase!=='question'||game.botPlans[id].round!==r.round) scheduleBotTurn(game,id,'question',now);
      if(now<Math.min(r.questionEndsAt,r.graceEndsAt||Infinity)&&now>=game.botAt[id]&&game.botPlans?.[id]) r.guesses[id]=game.botPlans[id].guess;
    }
    if(Object.keys(r.guesses).length===5 && !r.graceEndsAt) r.graceEndsAt=Math.min(r.questionEndsAt,now+5000);
    if(now>=Math.min(r.graceEndsAt||Infinity,r.questionEndsAt)) {
      const answers=Object.entries(r.guesses).map(([playerId,value])=>({playerId,value})), truth=Math.round(q.answer*100)/100;
      if(answers.length>=2 && !answers.some(e=>Math.abs(e.value-truth)<.005)) answers.push({playerId:'__truth__',value:truth,truth:true});
      r.answers=answers.sort((a,b)=>a.value-b.value).map((e,slot)=>({...e,slot})); r.phase='answers'; r.answersEndsAt=now+SECOND_CHANCE_MS;
      game.botAt={};game.botPlans={};
      for(const [id,p] of Object.entries(r.players)) if(p.isBot) scheduleBotTurn(game,id,'answers',now);
      planBotReaction(game,'answers',now);
    }
  } else if(r.phase==='answers') {
    for(const [id,p] of Object.entries(r.players)) if(p.isBot && !r.picks[id]) {
      if(game.botPlans?.[id]?.phase!=='answers'||game.botPlans[id].round!==r.round) scheduleBotTurn(game,id,'answers',now);
      if(now<r.answersEndsAt&&now>=game.botAt[id]&&game.botPlans?.[id]?.pick) r.picks[id]=game.botPlans[id].pick;
    }
    if(now>=r.answersEndsAt) {
      Object.assign(r,scoreRound(r,q.answer)); r.currentQuestion.answer=q.answer;
      r.bestGuessRounds ||= {}; const best=[...r.revealOrder].sort((a,b)=>b.accuracyPercent-a.accuracyPercent)[0];
      r.bestGuessRounds['r'+r.round]=best ? r.revealOrder.filter(e=>best.accuracyPercent===100 ? e.accuracyPercent===100 : e===best).map(e=>({id:e.playerId,name:e.name,avatar:r.players[e.playerId].avatar,percent:e.accuracyPercent,guess:e.guess,answer:q.answer,prompt:q.prompt,round:r.round})) : [];
      r.phase='animation'; r.animStartAt=now+ANIMATION_LEAD_MS; r.animEndsAt=r.animStartAt+q.animationMs+ANIMATION_TAIL_MS;
    }
  } else if(r.phase==='animation' && now>=r.animEndsAt) {
    r.phase='reveal';r.revealIndex=Math.min(1,r.revealOrder.length);
    r.revealAdvanceAt=now+(r.revealOrder.length===1?WINNER_HOLD_MS:REVEAL_GAP_MS);
  }
  else if(r.phase==='reveal' && now>=r.revealAdvanceAt) {
    if(r.revealIndex<r.revealOrder.length) { r.revealIndex++; r.revealAdvanceAt=now+(r.revealIndex===r.revealOrder.length ? WINNER_HOLD_MS:REVEAL_GAP_MS); }
    else {
      const sorted=Object.keys(r.players).sort((a,b)=>r.players[b].score-r.players[a].score);
      r.rankDeltas=Object.fromEntries(sorted.map((id,i)=>[id,r.previousRankOrder?.includes(id)?r.previousRankOrder.indexOf(id)-i:0]));
      r.previousRankOrder=sorted; r.phase='summary'; r.summaryAdvanceAt=now+SUMMARY_MS;
      delete game.botReaction;planBotReaction(game,'summary',now);
    }
  } else if(r.phase==='summary' && now>=r.summaryAdvanceAt) {
    if(r.round>=5) { r.phase='final'; game.finishedAt=now; }
    else { r.round++; r.phase='countdown'; r.countdownRound=r.round; r.countdownEndsAt=now+COUNTDOWN_MS; }
  }
  return !game.finishedAt || now-game.finishedAt<FINAL_KEEP_MS;
}
export function reduceParty(input, uid, request, now, deps) {
  const state=copy(input||{games:{},version:0}); state.games ||= {};
  for(const [code,g] of Object.entries(state.games)) {
    hydrate(g,deps);
    if(!step(g,now)) delete state.games[code];
  }
  let game=request.action==='join'&&request.resumeCode
    ? (ownsReturnableSeat(state.games[request.resumeCode],uid)?state.games[request.resumeCode]:null)
    : Object.values(state.games).find(g=>request.action==='join'?ownsReturnableSeat(g,uid):g.members?.[uid]&&!g.members[uid].left), result;
  if(request.action==='join') {
    if(request.resumeCode&&!game) error('That online game has ended. Start a new online game.');
    if(!game) {
      game=Object.values(state.games).find(g=>g.room.phase==='waiting'&&!g.room.paused&&now<g.room.lobbyEndsAt&&humans(g).length<5);
      if(!game) {
        if(Object.keys(state.games).length>=32) error('Online games are busy. Please try again shortly.');
        const code=deps.id();
        if(state.games[code]) error('Please try again.');
        game={code,questions:deps.questions(now),expiresAt:now+LOBBY_MAX_MS+RECONNECT_MS+CLEANUP_BUFFER_MS,members:{},botAt:{},random:deps.random,avatarIds:deps.avatarIds,
          room:{phase:'waiting',gameId:code+'_'+now,createdAt:now,lastActive:now,settings:copy(SETTINGS),lobbyEndsAt:now+WAIT_MS,players:{}}};
        state.games[code]=game;
      }
      const seat='p_'+deps.id(), player=deps.player(request.player);
      game.members[uid]={seat,seenAt:now,ready:false};
      game.room.players[seat]={...player,isHost:false,isBot:false,connected:true,score:0,frameIndex:Object.keys(game.room.players).length,joinedAt:now};
      if(humans(game).length===5) game.room.lobbyEndsAt=Math.min(game.room.lobbyEndsAt,now+3000);
    }
  } else if(!game) error('This online game has closed. Join a new game.');
  const m=game.members[uid], r=game.room;
  if(request.action==='join') { m.left=false; m.canRejoin=false; delete m.leftAt; }
  m.seenAt=now;
  if(r.players[m.seat].isBot && !m.left) m.pendingReturn=true;
  if(r.phase==='waiting') { r.players[m.seat].isBot=false; m.pendingReturn=false; m.disconnectedAt=null; }
  if(request.action==='ready') { if(r.phase!=='waiting') error('The game has already started.'); m.ready=true; }
  if(request.action==='extend') {
    if(r.phase!=='waiting'||humans(game).length!==1) error('You can wait longer while you are the only person here.');
    r.lobbyEndsAt=Math.min(r.createdAt+LOBBY_MAX_MS,Math.max(now,r.lobbyEndsAt)+WAIT_MS); m.ready=false;
  }
  if(['guess','pick'].includes(request.action)) {
    if(r.players[m.seat].isBot) error('Your seat returns to you at the next question.');
    if(request.questionKey!==r.currentQuestion?.powerupKey) error('That question has finished.');
    if(request.action==='guess') {
      if(r.phase!=='question'||r.paused||now>=Math.min(r.graceEndsAt||Infinity,r.questionEndsAt)) error('Guesses are closed.');
      if(!Number.isFinite(request.value)||request.value<0||request.value>1e15) error('Enter a valid guess.');
      if(r.guesses[m.seat]===undefined) r.guesses[m.seat]=request.value;
    } else {
      if(r.phase!=='answers'||r.paused||now>=r.answersEndsAt) error('Second chances are closed.');
      const v=request.value;
      if(v===null) delete r.picks[m.seat];
      else if(v?.type==='doubledown'&&r.guesses[m.seat]!==undefined) r.picks[m.seat]={type:'doubledown',targetPlayerId:m.seat};
      else if(v?.type==='pick'&&v.targetPlayerId!==m.seat&&r.answers.some(a=>a.playerId===v.targetPlayerId)) r.picks[m.seat]={type:'pick',targetPlayerId:v.targetPlayerId};
      else error('Choose one of the available answers.');
    }
  }
  if(request.action==='reaction') {
    const key=request.value?.emoji;
    if(typeof key!=='string'||!deps.reactions.includes(key)) error('Unknown reaction.');
    if(now-(m.reactionAt||0)<1200) error('Please wait a moment.'); m.reactionAt=now;
    r.reactions ||= {}; r.reactions['r_'+now+'_'+m.seat]={emoji:key,sentAt:now,playerId:m.seat,name:r.players[m.seat].name};
  }
  if(request.action==='leave') {
    m.left=true;m.leftAt=now;m.canRejoin=inProgress(game)&&humans(game).length>0;
    r.players[m.seat].isBot=true;scheduleBotTurn(game,m.seat,r.phase,now);
    if(r.phase==='waiting') { delete r.players[m.seat]; delete game.members[uid]; }
  }
  const keep=step(game,now); if(!keep) delete state.games[game.code];
  result={code:game.code,playerId:m.seat,canRejoin:!!(keep&&inProgress(game)&&m.canRejoin)};
  for(const [code,g] of Object.entries(state.games)) { delete g.random; delete g.avatarIds; g.version=(input?.games?.[code]?.version||0)+1; }
  state.version=(state.version||0)+1; return {state,result};
}
export function sweepParty(input,now,deps) {
  const state=copy(input||{games:{},version:0});
  for(const [code,g] of Object.entries(state.games||{})) { hydrate(g,deps); if(!step(g,now)) delete state.games[code]; else { delete g.random; delete g.avatarIds; g.version=(input?.games?.[code]?.version||0)+1; } }
  state.version=(state.version||0)+1; return state;
}
export function publicView(state) {
  const rooms={},access={};
  for(const [code,g] of Object.entries(state?.games||{})) {
    rooms[code]=copy(g.room); access[code]={};
    rooms[code]._serviceVersion=g.version||0;
    for(const [uid,m] of Object.entries(g.members)) if(!m.left) access[code][uid]=true;
    rooms[code].onlineReady=Object.fromEntries(Object.values(g.members).filter(m=>!m.left).map(m=>[m.seat,!!m.ready]));
    rooms[code].humanCount=humans(g).length;
  }
  return {version:state?.version||0,rooms,access};
}
