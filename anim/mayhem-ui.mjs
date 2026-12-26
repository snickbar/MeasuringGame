import {presentStage,ruleHint,showPicks,factTurn,seatIn} from './mayhem-effects.mjs';
import {createMayhemChameleon} from './mayhem-chameleon.mjs';
import {mayhemRevealTimes,mayhemPyramidRows,MAYHEM_RULES,MAYHEM_SPIN_MS,MAYHEM_SPIN_PERIOD_MS,mayhemLap,mayhemRequired,mayhemEligible,validMayhemSelection,automaticMayhemSelection,mayhemAdvance,mayhemCanContinue,mayhemStandings,mayhemAnswerOrder} from './mayhem.mjs';
import {createMayhemFeedback,MAYHEM_LAND_MS} from './mayhem-feedback.mjs';
import {loadObjectFacts,encounterFact} from './object-facts.mjs';
import {setText} from './set-text.mjs';
import {personalityFor,botActionDelay,effectiveSpread} from './bot-personalities.mjs';
import {nameHtml} from './name-look.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
// Every player has a colour (1-10, the same one as their lobby card); cards are lightly shaded in it.
export const mayhemColorAttr=p=>p?.frameIndex?` data-pc="${((Number(p.frameIndex)||1)-1+10)%10+1}"`:'';
export function mayhemPlayerCard(p,label,{avatar,frame,flair},cls=''){
  return `<div class="mm-player ${cls}${p?.playerFrame?' player-frame-host':''}"${mayhemColorAttr(p)}>${frame(p?.playerFrame,p?.frameIndex)}<span class="mm-portrait"><span class="avatar">${avatar(p?.avatar)}</span>${flair?flair(p):''}</span><span class="mm-player-copy"><b>${nameHtml(p,'Player')}</b><span>${esc(label)}</span></span></div>`;
}
// A chunky cartoon plus sign that sits between two rules.
const PLUS='<svg viewBox="0 0 48 48" focusable="false"><path d="M16.5 5H31.5V16.5H43V31.5H31.5V43H16.5V31.5H5V16.5H16.5Z" fill="#ffcf4a" stroke="#5b3a26" stroke-width="4.5" stroke-linejoin="round"/><path d="M20.5 11V20.5M11 20.5H20.5" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export function createMayhemUI({element,context,now,transact,act,pool,families,describe,object,avatar,frame,flair,winnerFlair,keypad,applyKey,profile,onEncounter,sound,vibrate,reduced,visible,canHost,isAway,revealAnimation}){
  let signature='',selected=[],input='',busy=false,busySince=0,factsLoading=false,facts=null,factIndex=0,factAt=0,timer=null,lastTick=-1,lastRound='',lastEncounter='',lastWait='',lastStage='',arrivedRound='',arrivedStage='',seatRound='',seatsIn=new Set();
  const paintChameleon=createMayhemChameleon();
  const feedback=createMayhemFeedback(sound);
  let flairKey='',flairTimer=0;
  let stopAnimation=null,retryAt=0,retries=0,errorText='',preloaded='';
  const card=(p,label,cls)=>mayhemPlayerCard(p,label,{avatar,frame,flair},cls);
  const encounterKey=(room,round)=>`${room.gameId}_mayhem_facts_${round}`.replace(/[.#$\[\]/]/g,'_');
  const spinLanded=(age,twins)=>Number(age>=MAYHEM_SPIN_MS)+Number(twins&&age>=MAYHEM_SPIN_PERIOD_MS+MAYHEM_SPIN_MS);
  const img=(id,cls='',hide=false)=>{const o=object(id);return `<img class="${cls}${hide?' mm-silhouette':''}" src="${esc(o?.image||'')}" alt="${esc(hide?'Mystery object':o?.name)}" draggable="false">`;};
    // The wheel's answer card. A double spin (finale) shows both in one row instead: the first slides left and the second hops in beside a plus sign.
    const wheelResult=(s,id,j,ids)=>{const index=MAYHEM_RULES.findIndex(r=>r.id===id),r=MAYHEM_RULES[index];return r?`<div class="mm-wheel-result" style="--rule-color:${r.color}"><img src="icons/mayhem/rule-${index}.webp" alt=""><span><small>${ids.length===2?(j===0?'First twist':'Second twist'):'The wheel landed on'}</small><b>${esc(r.name)}</b></span></div>`:'';};
    const wheel=(s,large=false)=>{if(mayhemLap(s)===1)return '';const ids=s.rules?.length===2?s.rules:[s.rules?.[0]||'family'],age=Math.max(0,now()-s.startedAt),twist=ids.length===2&&s.stage==='spin';return `<div class="mm-wheel-scene${large?' large':''}${s.stage==='spin'?' spinning':''}${ids.length===2?' mm-double-wheel':''}" data-wheel-index="${Math.min(ids.length-1,Math.floor(age/MAYHEM_SPIN_PERIOD_MS))}" data-mm-landed="${s.stage==='spin'?spinLanded(age,twist):0}">${ids.map((id,j)=>{const index=MAYHEM_RULES.findIndex(r=>r.id===id);return `<div class="mm-wheel-box" style="--wheel-turn:${s.stage==='intro'?-s.round*45:-s.round*1440-index*40-20}deg;--spin-delay:${j*MAYHEM_SPIN_PERIOD_MS-age}ms;--result-delay:${j*MAYHEM_SPIN_PERIOD_MS+MAYHEM_SPIN_MS-age}ms"><div class="mm-wheel">${MAYHEM_RULES.map((r,i)=>`<img src="icons/mayhem/rule-${i}.webp" alt="" style="--angle:${20+i*40}deg">`).join('')}</div><span class="mm-wheel-center">?</span><span class="mm-pointer"></span><i class="mm-wheel-glint" aria-hidden="true"></i>${s.stage==='spin'&&!twist?wheelResult(s,id,j,ids):''}</div>`;}).join('')}${twist?`<div class="mm-twists" style="--slide-delay:${MAYHEM_SPIN_PERIOD_MS-age}ms;--first-delay:${MAYHEM_SPIN_MS-age}ms;--second-delay:${MAYHEM_SPIN_PERIOD_MS+MAYHEM_SPIN_MS-age}ms"><div class="mm-twist mm-twist-a">${wheelResult(s,ids[0],0,ids)}</div><div class="mm-twist-rest"><i class="mm-plus" aria-hidden="true">${PLUS}</i><div class="mm-twist mm-twist-b">${wheelResult(s,ids[1],1,ids)}</div></div></div>`:''}</div>`;};
  const player=(s,room,id)=>room.players[id]||{name:s.names?.[id]||'Player',avatar:s.avatars?.[id]};
  // One object: picture, name and (for a resized target) its size note. A stack question keeps the small unit in its own box and shares one box between the stacking objects.
  // The size change (½, ¼, 2×, 4×) is a big round sticker on the object, never small print, and it stays on small phones too.
  // Size Ray: the small unit shrinks (only the bottom part stays lit) or the bigger target grows (it pulses once for 2×, twice for 4×).
  const rayOf=(s,id)=>{const r=s.q.ray;return r&&((r.kind==='shrink')===(id===s.q.unitId))?r:null;};
  const sizeBadge=r=>r?`<em class="mm-size-badge" data-shrink="${r.kind==='shrink'}"><i>${r.kind==='shrink'?(r.factor===2?'½':'¼'):r.factor+'×'}</i><small>size</small></em>`:'';
  const rayPic=(s,id)=>{const r=rayOf(s,id),hide=s.q.hiddenId===id;if(!r||hide)return img(id,'',hide);return r.kind==='shrink'?`<span class="mm-ray-pic" data-ray="shrink" data-n="${r.factor}">${img(id,'mm-ray-dim')}${img(id,'mm-ray-lit')}</span>`:`<span class="mm-ray-pic" data-ray="grow" data-n="${r.factor}">${img(id)}</span>`;};
  // One object: picture, name (or the big category clue for a mystery object) and, for a resized target, its size sticker. A stack question keeps the small unit in its own box and shares one box between the stacking objects (which get a single sticker).
  const objectCell=(s,id,note=true)=>`<div${s.q.targetIds.length===1&&!s.q.hiddenId&&!s.q.ray?' class="mm-measured"':''} data-mm-mystery="${s.q.hiddenId===id}">${rayPic(s,id)}${s.q.hiddenId===id?`<b class="mm-clue"><small>Mystery object</small>${esc(s.q.clue)}</b>`:`<b>${esc(object(id)?.name)}</b>`}${note?sizeBadge(rayOf(s,id)):''}</div>`;
  const objects=s=>s.q.targetIds.length>1?`<div class="mm-question-objects mm-stack-question"><div class="mm-obj-box mm-unit-box">${objectCell(s,s.q.unitId)}</div><div class="mm-obj-box mm-stack-box">${sizeBadge(rayOf(s,s.q.targetIds[0]))}<div class="mm-stack-pieces" style="--mm-n:${s.q.targetIds.length}">${s.q.targetIds.map(id=>objectCell(s,id,false)).join('')}</div></div></div>`:`<div class="mm-question-objects">${s.q.ids.map(id=>objectCell(s,id)).join('')}</div>`;
  // The next Maker, big: their avatar with everything they have equipped (border, flair).
  const showcase=p=>`<div class="mm-showcase"><span class="avatar">${avatar(p?.avatar)}</span>${flair?flair(p):''}</div>`;
  // Round answer board: the losing guesses pop in together as a pyramid, then the winner drops in big, then the points stamp lands.
  function revealBoard(s,room){
    const entries=mayhemAnswerOrder(s),winners=entries.filter(e=>e.closest),losers=entries.filter(e=>!e.closest),times=mayhemRevealTimes(s),age=Math.max(0,now()-s.startedAt);
    const delay=at=>reduced()||at===null?-9999:at-age,rows=mayhemPyramidRows(losers.length);let at=0;
    const mini=(e,i)=>{const p=player(s,room,e.id);return `<div class="mm-mini player-frame-host"${mayhemColorAttr(p)} data-mm-answer="${esc(e.id)}" style="--tilt:${[-2,1.5,-1,2.5,-1.5][i%5]}deg">${frame(p?.playerFrame,p?.frameIndex)}<span class="avatar">${avatar(p?.avatar)}</span><b>${nameHtml(p,'Player')}</b><strong>${fmt(e.guess)}</strong>${e.out?`<em class="mm-mini-out">${s.q.hl==='high'?'Too low':'Too high'}</em>`:''}${e.points>0?`<em class="mm-mini-pts" style="--points-delay:${delay(times.points)}ms">+${e.points}</em>`:''}</div>`;};
    const pyramid=rows.length?`<div class="mm-pyramid" style="--pop-delay:${delay(times.losers)}ms">${rows.map(n=>`<div class="mm-pyramid-row">${losers.slice(at,at+=n).map((e,i)=>mini(e,at-n+i)).join('')}</div>`).join('')}</div>`:'';
    const top=winners.length?`<div class="mm-winners${winners.length>1?' tie':''}" style="--win-delay:${delay(times.winner)}ms">${winners.map(e=>`<div class="mm-result-reveal mm-winning-answer" data-mm-answer="${esc(e.id)}">${card(player(s,room,e.id),`${winners.length>1?'Tied · ':''}${fmt(e.guess)} · ${Math.round(e.accuracy)}% close`,'mm-answer closest mm-winner-card')}</div>`).join('')}<div class="mm-points-notice" style="--points-delay:${delay(times.points)}ms">${winners.map(e=>'+'+e.points).filter((v,i,a)=>a.indexOf(v)===i).join(' / ')} point${winners[0].points===1&&winners.length===1?'':'s'}${mayhemLap(s)===3?' · double!':'!'}</div></div>`:'';
    return `<div class="mm-prompt">${esc(s.q.prompt)}</div><div class="mm-real-answer"><span>Correct answer</span><b>${fmt(s.q.answer)}</b></div><div class="mm-podium${winners.length?'':' mm-no-winner'}">${top}${pyramid}${entries.length?(winners.length?'':'<p class="mm-centered">Nobody stayed on the right side!</p>'):'<p class="mm-centered">No guesses submitted.</p>'}</div>`;
  }
  function announcement(s){return `<div class="mm-rule-announcement"><span class="mm-stamp">${mayhemLap(s)===3?'GRAND FINALE COMBO!':'THE WHEEL HAS SPOKEN!'}</span><div class="mm-rule-posters">${s.rules.map(id=>{const i=MAYHEM_RULES.findIndex(r=>r.id===id),r=MAYHEM_RULES[i];return `<div class="mm-rule-poster" style="--rule-color:${r.color}"><img src="icons/mayhem/rule-large-${i}.webp" alt="${esc(r.name)}"><h3>${esc(r.name)}</h3><p>${esc(r.text)}</p></div>`;}).join(`<i class="mm-plus" aria-hidden="true">${PLUS}</i>`)}</div></div>`;}
  function interlude(s,room){
    if(s.stage==='rule')return announcement(s);
    if(s.stage==='intro'){const mp=s.maker?player(s,room,s.maker):null;return `<div class="mm-paper mm-opening${mp?.playerFrame?' player-frame-host':''}">${mp?frame(mp.playerFrame,mp.frameIndex):''}<strong class="mm-stamp">${mayhemLap(s)===3?'GRAND FINALE!':'MAKE SOME MAYHEM!'}</strong><h3>${s.maker?nameHtml(player(s,room,s.maker),'Player')+' is up next':'Everyone plays · double points'}</h3>${s.maker?showcase(player(s,room,s.maker)):''}<p>${s.round===1?'Two objects. One wonderfully weird question.':'Take a breath. A new question is on its way.'}</p></div>`;}
    return `<div class="mm-prompt${s.q.hl?' mm-has-rules':''}">${esc(s.q.prompt)}${s.q.hl?ruleChips({...s,rules:['highlow']}):''}</div>${objects(s)}<div class="mm-paper mm-opening mm-short"><h3>${s.stage==='locked'?'Guesses locked!':'Get ready…'}</h3><p>${s.stage==='locked'?'Let’s see how they measure up.':'Read the question. Your keypad is next.'}</p></div>`;
  }

  function heading(s,room,me){const lap=mayhemLap(s),maker=s.maker?(room.players[s.maker]||{name:s.names?.[s.maker]||'Maker',avatar:s.avatars?.[s.maker]}):null;return `<div class="mm-laps">${['1 · Pick','2 · Mayhem','3 · Finale'].map((l,i)=>`<span class="${lap===i+1?'current':''}">${l}</span>`).join('')}</div><div class="mm-time-row"><button type="button" class="mm-time-mascot" data-mm-mascot aria-label="Play with the chameleon"><canvas class="mm-chameleon" width="350" height="410" aria-hidden="true"></canvas></button><div class="mm-time-track" role="progressbar" aria-label="Time remaining" aria-valuemin="0" aria-valuemax="100"><i></i></div><span class="mm-clock" role="timer"></span></div>${s.stage==='intro'?'':maker?card(maker,me===s.maker?'You’re the Maker!':s.stage==='intro'?'is up next':['make','spin','rule'].includes(s.stage)?'is choosing…':'made this question'):card({name:'Grand finale',avatar:room.players[me]?.avatar,playerFrame:room.players[me]?.playerFrame,frameIndex:room.players[me]?.frameIndex},'Everyone answers · double points!')}`;}
  function waiting(s,room){
    if(!s.previous)return `<div class="mm-paper mm-opening mm-first-wait"><div class="mm-mystery-pair" aria-hidden="true"><i>?</i><b>+</b><i>?</i></div><h3>What will they pair up?</h3></div>`;
    const index=MAYHEM_RULES.findIndex(r=>r.id===s.rules?.[0]),rule=MAYHEM_RULES[index];
    const reminder=rule?`<div class="mm-fun-twist"><img src="icons/mayhem/rule-${index}.webp" alt=""><span><b>${esc(rule.name)}</b>${esc(ruleHint(s,rule.id))}</span></div>`:'';
    return `${reminder}<div class="mm-history-label"><span>From the last question</span><span data-mm-position></span></div><div class="mm-paper mm-fact" aria-live="polite"></div>`;
  }
  function make(s,room,me){
    if(s.stage==='spin')return `<div class="mm-paper mm-opening mm-spinning-paper">${wheel(s,true)}</div>`;
    if(me!==s.maker)return waiting(s,room);
    const r=(s.rules||[]).map(id=>MAYHEM_RULES.find(r=>r.id===id));
    // The category (and any twist) hangs over the bottom edge of the Maker's card; the plain family rule needs no sentence of its own.
    const twists=r.filter(x=>x.id!=='family'),tag=`${s.family?`<b class="mm-family">${esc(s.family)}</b>`:''}${ruleChips({rules:twists.map(x=>x.id),hl:s.hl})}`;
    return `${tag?`<div class="mm-pick-tag">${tag}</div>`:''}${twists.length?`<p class="mm-rule-line">${esc(twists.map(x=>x.id==='highlow'&&s.hl?hlLine(s.hl):x.text).join(' '))}</p>`:''}<div class="mm-deal">${s.cards.map((id,i)=>`<button type="button" class="mm-object-box" data-mm-select="${esc(id)}" aria-pressed="false" style="--mm-deal-index:${i}">${s.groups?`<small>${(s.rules||[]).includes('odd')?(s.groups[0].includes(id)?'Small':'Big'):(s.groups[0].includes(id)?'Group A':'Group B')}</small>`:''}${img(id)}<b>${esc(object(id)?.name)}</b><span class="mm-check">✓</span></button>`).join('')}</div><p class="mm-pick-summary" aria-live="polite"></p><div class="mm-fun-picks" aria-hidden="true">${'<span class="mm-fun-pick">?</span>'.repeat(mayhemRequired(s))}</div><button class="mm-confirm" type="button" data-mm-confirm disabled></button>`;
  }
  // The "waiting" board for the Maker (sitting out) and for guessers who already locked in: a sticker title, one seat per guesser that pops (with a check) when their guess lands, and a progress pill.
  function waitBoard(s,room,me,maker){
    const eligible=mayhemEligible(s),done=s.guesses||{};
    const seats=eligible.map(id=>{const p=player(s,room,id);return `<div class="mm-seat" role="listitem" data-mm-seat="${esc(id)}" data-in="${done[id]!==undefined}"><span class="mm-seat-face"><span class="avatar">${avatar(p.avatar)}</span><i class="mm-seat-check" aria-hidden="true">✓</i><i class="mm-seat-dots" aria-hidden="true"><b></b><b></b><b></b></i></span><small>${id===me?'You':nameHtml(p,'Player')}</small></div>`;}).join('');
    return `<div class="mm-submitted mm-wait ${maker?'mm-wait-maker':'mm-wait-locked'}${eligible.length>6?' mm-wait-many':''}"><div class="mm-wait-title"><span>${maker?'Your pair is in play!':'Locked in!'}</span>${maker?'':`<strong aria-label="Your guess">${fmt(done[me])}</strong>`}</div><p>${maker?'You sit this question out. Enjoy the guesses!':'Waiting for the other guesses…'}</p><div class="mm-seats" role="list" aria-label="Guesses">${seats}</div><div class="mm-ready-count"></div></div>`;
  }
  // The rule pill(s) sit on the bottom edge of the question box, so the rule is always in view while guessing or waiting.
  const hlLine=hl=>hl==='low'?'Everyone is LOW: get close without going over.':'Everyone is HIGH: get close without going under.';
  const ruleChips=s=>{const chips=(s.rules||[]).map(id=>{const i=MAYHEM_RULES.findIndex(r=>r.id===id),r=MAYHEM_RULES[i];return r?`<span class="mm-rule-chip" style="--rule-color:${r.color}"><img src="icons/mayhem/rule-${i}.webp" alt=""><b>${esc(id==='highlow'&&s.q?.hl?(s.q.hl==='low'?'LOW · Don’t go over':'HIGH · Don’t go under'):r.name)}</b></span>`:'';}).filter(Boolean).join(`<i class="mm-plus" aria-hidden="true">${PLUS}</i>`);return chips?`<div class="mm-rule-chips">${chips}</div>`:'';};
  function question(s,room,me){
    const maker=me===s.maker,submitted=s.guesses?.[me]!==undefined;
    return `<div class="mm-prompt${(s.rules||[]).length?' mm-has-rules':''}">${esc(s.q.prompt)}${ruleChips(s)}</div>${objects(s)}${maker||submitted?waitBoard(s,room,me,maker):`<div class="mm-input-pad"><div class="dc-display mm-display" aria-live="polite">${esc(input||'0')}</div>${keypad()}<button type="button" class="mm-confirm" id="mm-submit">Lock it in</button></div>`}`;
  }
  function results(s,room,me){
    if(s.stage==='reveal')return revealBoard(s,room);
    const active=s.order.filter(id=>room.players[id]),ranks=mayhemStandings(s,false,active),before=mayhemStandings(s,true,active),winners=(s.result.entries||[]).filter(e=>e.closest&&e.points>0);
    const headline=winners.length===1?nameHtml(player(s,room,winners[0].id),'Player')+(winners[0].bullseye?' hits the bullseye!':' wins the round!'):winners.length?winners.length+' tied!':'No points this time';
    return `<div class="mm-round-celebration"><span class="mm-stamp">${mayhemLap(s)===3?'FINAL SCORES':'ROUND '+s.round}</span><h3>${headline}</h3></div><div class="mm-standings" aria-label="Leaderboard">${ranks.map((r,i)=>{const id=r.id,delta=s.result.points[id]||0,was=before.find(x=>x.id===id)?.rank||r.rank,mv=was-r.rank;return `<div class="mm-rank-entry" style="--rank-shift:${Math.max(-4,Math.min(4,mv))*18}px;--reveal-delay:${reduced()?0:i*90}ms"><span class="mm-rank-medal">${r.rank}</span>${card(player(s,room,id),id===s.maker?'Maker · sat this one out':Math.round(r.accuracy)+'% average',`mm-answer mm-summary-player${delta?' closest':''}`)}<span class="mm-score"><b data-mm-score="${r.score}" data-mm-before="${s.result.before?.scores?.[id]||0}">${s.result.before?.scores?.[id]||0}</b><small>points</small>${delta?`<em>+${delta}</em>`:''}<i class="mm-move ${mv>0?'up':mv<0?'down':'same'}" role="img" aria-label="${mv>0?'Moved up':mv<0?'Moved down':'Same place'}">${mv>0?'▲':mv<0?'▼':'–'}</i></span></div>`;}).join('')}</div><p class="mm-centered">${s.round===s.total?'The final podium is next!':'A new Maker is up next.'}</p>`;
  }
  function refresh(){
    const {room,me,host,leaving}=context(),s=room?.mayhem;
    const inRoom=room?.phase==='mayhem'&&!leaving,active=inRoom&&visible();
    if(!inRoom){stopTimer();stopAnimation?.();stopAnimation=null;paintChameleon.stop();signature='';errorText='';retries=0;retryAt=0;return;}
    // The clock keeps running while Settings, Stats or another overlay covers this screen, so a host who opens one never freezes the room (same as the other modes' host watchdog).
    if(!timer)timer=setInterval(tick,200);
    if(!active){stopAnimation?.();stopAnimation=null;paintChameleon.stop();tintedCanvas=null;signature='';return;}
    if(!s||s.stage==='over')return;
    if(!factsLoading){factsLoading=true;void loadObjectFacts().then(v=>{facts=v;renderFact();});}
    const roundKey=room.gameId+':'+s.round;if(roundKey!==lastRound){lastRound=roundKey;selected=[];input='';lastTick=-1;}
    if(s.q&&['preview','question','locked','animation','reveal','summary'].includes(s.stage)){
      const ids=s.q.ids.filter(id=>id!==s.q.hiddenId||['animation','reveal','summary'].includes(s.stage)),key=encounterKey(room,s.round),receipt=key+':'+ids.join(',');if(lastEncounter!==receipt){lastEncounter=receipt;onEncounter(key,ids);}
      const preloadKey=JSON.stringify(s.q);if(preloaded!==preloadKey){preloaded=preloadKey;revealAnimation?.preload(s.q);}
    }
    const sig=JSON.stringify([room.gameId,s.round,s.stage,s.startedAt,s.guesses?.[me],s.rules,room.paused,s.stage==='animation'?null:room.players,host,me,reduced()]);
    if(sig!==signature){
      stopAnimation?.();stopAnimation=null;signature=sig;
      const body=['make','spin'].includes(s.stage)?make(s,room,me):s.stage==='question'?question(s,room,me):s.stage==='chance'?interlude({...s,stage:'locked'},room):['intro','rule','preview','locked'].includes(s.stage)?interlude(s,room):s.stage==='animation'?`<div class="mm-prompt">${esc(s.q.prompt)}</div><div id="mm-animation-stage" aria-label="Animated measurement reveal"></div>`:results(s,room,me);
      // The question box flies in once, the first time a question shows (Get ready, or the keypad if that was skipped), in step with the shared clock.
      const arriveKey=room.gameId+':'+s.round,stageKey0=arriveKey+':'+s.stage,age0=now()-s.startedAt;
      // A redraw inside the first moments keeps the flag; the negative delay in the CSS resumes the flight exactly where the shared clock says.
      const arriving=!reduced()&&age0<1500&&(s.stage==='preview'||s.stage==='question')&&(arrivedStage===stageKey0||arrivedRound!==arriveKey),firstTime=arriving&&arrivedStage!==stageKey0;
      if(arriving){arrivedRound=arriveKey;arrivedStage=stageKey0;}
      const colors=(s.rules||[]).map(id=>MAYHEM_RULES.find(r=>r.id===id)?.color).filter(Boolean),accent=`--mm-accent:${colors[0]||'#a37bd8'};--mm-accent2:${colors[1]||colors[0]||'#ffcf4a'};`;
      if(firstTime)setTimeout(()=>{if(visible())vibrate(24);},Math.max(0,MAYHEM_LAND_MS-age0));
      element.innerHTML=`<div class="mm-content${reduced()?' mm-reduced':''}" style="${accent}${arriving?`--mm-land-ms:${MAYHEM_LAND_MS}ms;--mm-arrive-age:${Math.max(0,age0)}ms`:''}"${arriving?' data-mm-arrive':''} data-mm-stage="${s.stage}" data-mm-waiting="${mayhemLap(s)===1&&(s.stage==='intro'||s.stage==='make'&&me!==s.maker)}" data-mm-watching="${s.stage==='make'&&me!==s.maker}">${heading(s,room,me)}${body}${host&&['reveal','summary'].includes(s.stage)?'<button type="button" class="mm-confirm" data-mm-next disabled>Continue in 5…</button>':''}${room.paused?'<div class="mm-pause-note">Paused</div>':''}<p class="mm-error" role="alert">${esc(errorText)}</p></div>`;
      element.querySelectorAll('.mm-twists').forEach(row=>row.style.setProperty('--slide',(row.querySelector('.mm-twist-rest').offsetWidth+6)/2+'px'));
      updateSelection();presentStage(element,s,room,me,paintChameleon,age0);renderFact();const stageKey=room.gameId+':'+s.round+':'+s.stage;
      if(lastStage!==stageKey){lastStage=stageKey;window.scrollTo({top:0,behavior:'instant'});if(s.stage==='rule'||s.stage==='summary')vibrate(18);}
      if(s.stage==='animation')stopAnimation=revealAnimation?.mount(element.querySelector('#mm-animation-stage'),s.q,s);
      requestAnimationFrame(fitQuestion);
    }
    feedback.update(room.gameId,s,now(),!room.paused&&visible());
    animateScores(s,room);
    scheduleWinnerFlair(s,room);
    updateTimer(s,room);const count=element.querySelector('.mm-ready-count');if(count){const total=mayhemEligible(s).length,got=Math.min(total,Object.keys(s.guesses||{}).length);setText(count,got+' / '+total+' guesses in');count.style.setProperty('--mm-fill',(total?got/total*100:0)+'%');count.dataset.full=String(total>0&&got>=total);}
    const seats=[...element.querySelectorAll('[data-mm-seat]')];
    if(seats.length){const roundKey=room.gameId+':'+s.round;if(seatRound!==roundKey){seatRound=roundKey;seatsIn=new Set(seats.filter(e=>e.dataset.in==='true').map(e=>e.dataset.mmSeat));}
      for(const e of seats){const id=e.dataset.mmSeat,isIn=s.guesses?.[id]!==undefined;if(e.dataset.in!==String(isIn))e.dataset.in=String(isIn);if(isIn&&!seatsIn.has(id)){seatsIn.add(id);if(id!==me&&visible()&&!room.paused){seatIn(e,paintChameleon);sound('flair-pop');vibrate(8);}}}}
  }
  function fitQuestion(){element.removeAttribute('data-mm-compact');const confirm=element.querySelector('[data-mm-confirm]'),tiles=[...element.querySelectorAll('[data-mm-select]')],edge=document.getElementById('bottom-toolbar')?.getBoundingClientRect().top||innerHeight;if(confirm&&tiles.length){element.style.removeProperty('--mm-tile-height');element.style.removeProperty('--mm-tile-image');const over=confirm.getBoundingClientRect().bottom-edge+22;if(over>0){const size=Math.max(55,tiles[0].offsetHeight-Math.ceil(over/3));element.style.setProperty('--mm-tile-height',size+'px');element.style.setProperty('--mm-tile-image',Math.max(20,size-40)+'px');}}// The waiting board (seats and progress pill) sits under the pair: shrink the pictures until the whole board is above the bottom bar.
    // The answer board must fit above the bottom bar: step down through tighter layouts (no timer row, smaller cards, no lap tabs) until it does.
    const podium=element.querySelector('.mm-podium'),next=element.querySelector('[data-mm-next]');element.removeAttribute('data-mm-tight');
    if(podium){for(let level=1;level<=3&&podium.getBoundingClientRect().bottom>edge-(next?next.offsetHeight+20:8);level++)element.setAttribute('data-mm-tight',String(level));}
    const waitBoard=element.querySelector('.mm-wait'),waitObjects=element.querySelector('.mm-question-objects');
    if(waitBoard&&waitObjects){const size=element.querySelector('.mm-stack-question')?150:120;element.style.setProperty('--mm-obj-h',size+'px');const over=waitBoard.getBoundingClientRect().bottom-edge+12;if(over>0)element.style.setProperty('--mm-obj-h',Math.max(56,size-Math.ceil(over))+'px');}
    const submit=element.querySelector('#mm-submit'),keys=[...element.querySelectorAll('.dc-key')];if(!submit||!keys.length)return;element.style.removeProperty('--mm-key-height');const bottom=document.getElementById('bottom-toolbar')?.getBoundingClientRect().top||innerHeight;
    // Pictures get as big as the screen allows. If the board is too tall, drop the repeated names first (compact), then the picture height, then the key height.
    const room=()=>submit.getBoundingClientRect().bottom-bottom+18,big=element.querySelector('.mm-stack-question')?150:110,hasObjects=!!element.querySelector('.mm-question-objects');
    const bigCompact=big+40,fitObjects=min=>{let size=element.dataset.mmCompact==='true'?bigCompact:big;element.style.setProperty('--mm-obj-h',size+'px');let over=room();if(over>0&&hasObjects){size=Math.max(min,size-Math.ceil(over));element.style.setProperty('--mm-obj-h',size+'px');over=room();}return over;};
    let over=fitObjects(70);
    if(over>0){element.dataset.mmCompact='true';over=fitObjects(40);}
    if(over>0){const height=Math.max(36,keys[0].getBoundingClientRect().height-Math.ceil(over/4));element.style.setProperty('--mm-key-height',height+'px');if(room()>0)fitObjects(34);if(room()>0)element.style.setProperty('--mm-key-height',Math.max(28,keys[0].offsetHeight-Math.ceil(room()/4))+'px');}
  }
  window.addEventListener('resize',fitQuestion);
  function updateTimer(s,room){const remaining=Math.min(Math.ceil((s.endsAt-s.startedAt)/1000),Math.max(0,Math.ceil((s.endsAt-(room.paused?room.pausedAt:now()))/1000))),clock=element.querySelector('.mm-clock'),track=element.querySelector('.mm-time-track');if(clock){setText(clock,remaining);clock.parentElement.classList.toggle('mm-urgent',remaining<=5&&['make','question'].includes(s.stage));}if(track){const pct=Math.max(0,Math.min(100,100*(s.endsAt-(room.paused?room.pausedAt:now()))/Math.max(1,s.endsAt-s.startedAt)));track.firstElementChild.style.width=pct+'%';track.setAttribute('aria-valuenow',String(Math.round(pct)));}if(!room.paused&&lastTick!==remaining){lastTick=remaining;if(remaining>0&&remaining<=3&&!['reveal','summary'].includes(s.stage))sound('tick');}}
  function updateSelection(tapped){const s=context().room?.mayhem;if(!s)return;element.querySelectorAll('[data-mm-select]').forEach(b=>b.setAttribute('aria-pressed',String(selected.includes(b.dataset.mmSelect))));const summary=element.querySelector('.mm-pick-summary'),button=element.querySelector('[data-mm-confirm]');if(summary)setText(summary,selected.length+' of '+mayhemRequired(s)+' selected');if(button){button.disabled=busy||!validMayhemSelection(s,selected);setText(button,selected.length<mayhemRequired(s)?'Pick '+(mayhemRequired(s)-selected.length)+' more':s.groups&&!validMayhemSelection(s,selected)?'Pick from both groups':'Use these objects');showPicks(element,selected,tapped);}}
  // A network call that never answers (the app was minimized and the connection stalled) must not leave the screen "busy" forever, or Continue stays disabled and the host never advances.
  const limit=(promise,ms=9000)=>new Promise((resolve,reject)=>{const id=setTimeout(()=>reject(Error('timeout')),ms);Promise.resolve(promise).then(v=>{clearTimeout(id);resolve(v);},e=>{clearTimeout(id);reject(e);});});
  async function send(action,value,actor=context().me){const {room}=context(),s=room?.mayhem;if(busy||!s||room.paused||now()>=s.endsAt)return;busy=true;busySince=now();updateSelection();try{const r=await limit(act({gameId:room.gameId,round:s.round,stage:s.stage,actor,action,value}));if(r?.committed===false&&context().room?.mayhem?.stage===s.stage){const error=element.querySelector('.mm-error');if(error)setText(error,'That turn has moved on.');}}catch{if(context().room?.phase==='mayhem'){const error=element.querySelector('.mm-error');if(error)setText(error,'Could not send. Try again.');}}finally{busy=false;updateSelection();}}
  element.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const {room,me}=context(),s=room?.mayhem;if(!s||room.paused)return;
    if(b.hasAttribute('data-mm-mascot')){paintChameleon.react();sound('flair-boing');vibrate(10);}
    else if(b.dataset.mmSelect){const id=b.dataset.mmSelect;if(selected.includes(id))selected=selected.filter(x=>x!==id);else if(selected.length<mayhemRequired(s))selected.push(id);else return;sound('tap');vibrate(8);updateSelection(b);if(!reduced())paintChameleon.react(validMayhemSelection(s,selected)?'land':'tap');}
    else if(b.hasAttribute('data-mm-confirm')){sound('submit');void send('select',[...selected]);}
    else if(b.classList.contains('dc-key')){if(s.stage!=='question'||me===s.maker||s.guesses?.[me]!==undefined)return;input=applyKey(input,b.dataset.k);setText(element.querySelector('.mm-display'),input||'0');}
    else if(b.id==='mm-submit'){if(input!==''&&Number.isFinite(Number(input))){sound('submit');vibrate(14);void send('guess',Number(input));}}
        else if(b.hasAttribute('data-mm-next'))void advance(true);
  });
  function renderFact(){const {room}=context(),s=room?.mayhem,node=element.querySelector('.mm-fact');if(!node||!s?.previous)return;const key=room.gameId+':'+s.round;if(lastWait!==key){lastWait=key;factIndex=0;factAt=now();}const ids=s.previous.ids,id=ids[factIndex%ids.length],index=encounterFact(profile(),encounterKey(room,s.round-1),id)??0;node.innerHTML=img(id)+'<h3>'+esc(object(id)?.name)+'</h3><p>'+esc(facts?.[id]?.[index]||'Every great question starts with a curious pair.')+'</p>';if(node.dataset.fact!==id){node.dataset.fact=id;factTurn(node,paintChameleon);}setText(element.querySelector('[data-mm-position]'),(factIndex%ids.length+1)+' / '+ids.length);}
  function animateScores(s,room){
    const age=(room.paused?room.pausedAt:now())-s.startedAt;
    element.querySelectorAll('[data-mm-score]').forEach(n=>{const to=Number(n.dataset.mmScore),from=Number(n.dataset.mmBefore),p=reduced()?1:Math.min(1,Math.max(0,age/1100));setText(n,Math.round(from+(to-from)*(1-(1-p)**3)));});
    const next=element.querySelector('[data-mm-next]');if(next){next.disabled=busy||room.paused||!mayhemCanContinue(s,now());setText(next,next.disabled?'Continue in '+Math.max(0,Math.ceil((s.startedAt+5000-now())/1000))+'…':'Continue');}
    const scene=element.querySelector('.mm-wheel-scene');
    if(scene&&s.stage==='spin'){
      scene.dataset.wheelIndex=String(Math.min((s.rules?.length||1)-1,Math.floor(Math.max(0,age)/MAYHEM_SPIN_PERIOD_MS)));
      scene.dataset.mmLanded=String(spinLanded(age,s.rules?.length===2));
    }
    tint(s,room,age);
  }
  async function advance(force=false){
    const {room,host,me,leaving}=context(),s=room?.mayhem;
    if(!host||leaving||room?.phase!=='mayhem'||room.paused||busy||!s||s.stage==='over'||now()<retryAt)return;
    force=force&&mayhemCanContinue(s,now());
    busy=true;busySince=now();
    try{
      const animationMs=s.stage==='locked'&&now()>=s.endsAt?await limit(revealAnimation?.duration(s.q),6000).catch(()=>undefined):undefined;
      const current=context();if(current.leaving||!current.host||current.room?.phase!=='mayhem'||current.room.gameId!==room.gameId||current.room.mayhem.startedAt!==s.startedAt)return;
      const away=isAway?s.order.filter(id=>isAway(room.players?.[id])):[],next=mayhemAdvance(s,pool(),families(),now(),{force,describe,animationMs,away});if(!next)return;
      await limit(transact(room,next,me));retries=0;retryAt=0;errorText='';const error=element.querySelector('.mm-error');if(error)setText(error,'');
    }catch{
      const current=context();if(!current.leaving&&current.room?.phase==='mayhem'&&current.room.gameId===room.gameId){retryAt=now()+Math.min(15000,2000*2**Math.min(3,retries++));errorText='Connection interrupted. Retrying shortly…';const error=element.querySelector('.mm-error');if(error)setText(error,errorText);}
    }finally{busy=false;}
  }
  function tick(){const shown=visible();refresh();const {room,host}=context(),s=room?.mayhem;if(room?.phase!=='mayhem'||!s||room.paused||s.stage==='over')return;if(shown&&element.querySelector('.mm-fact')&&now()-factAt>=7000){factIndex++;factAt=now();renderFact();}if(host&&(canHost?canHost():shown)){// Once the clock has run out the bots must stay quiet: a late pick or guess is refused, and the refused send would hold the busy flag so the timeout advance below never ran (stuck after the app was minimized past the deadline).
    const bots=now()<s.endsAt?s.order.filter(id=>room.players[id]?.isBot):[];for(const id of bots){// The plain wait (maker 8-13 s, guesser 4-16 s) scaled by the bot's personality speed, kept at least 3 s / 1.5 s and always 5 s before the stage clock ends.
      const persona=personalityFor(room.players[id].avatar),stageMs=Math.max(0,(s.endsAt||0)-(s.startedAt||0));
      const delay=botActionDelay((s.stage==='make'?8000:4000)+(hash(id+room.gameId+s.round)%(s.stage==='make'?5000:12000)),persona,s.stage==='make'?3000:1500,Math.max(s.stage==='make'?3000:1500,stageMs-5000));if(now()<s.startedAt+delay)continue;if(s.stage==='make'&&s.maker===id){void send('select',automaticMayhemSelection(s),id);break;}if(s.stage==='question'&&id!==s.maker&&s.guesses?.[id]===undefined){const noise=(room.players[id].botDifficulty==='hard'?.18:room.players[id].botDifficulty==='easy'?1.1:.5)*effectiveSpread(persona);let drift=(Math.random()-.5)*2*noise;if(s.q.hl){const wrongSide=room.players[id].botDifficulty==='easy'&&Math.random()<.25;drift=Math.abs(drift)*((s.q.hl==='high')!==wrongSide?1:-1);}const value=Math.max(0,Math.min(99999999,Number((s.q.answer*Math.exp(drift)).toFixed(2))));void send('guess',value,id);break;}}void advance();}}
  // The winner's equipped flair pops beside their card once it has landed (once per round, never for a screen that is already old).
  function scheduleWinnerFlair(s,room){
    if(!winnerFlair)return;
    const key=room.gameId+':'+s.round+':'+s.stage;
    if(s.stage!=='reveal')return;
    if(flairKey===key)return;flairKey=key;clearTimeout(flairTimer);
    const times=mayhemRevealTimes(s);if(times.winner===null||reduced())return;
    const delay=times.winner+450-Math.max(0,now()-s.startedAt);if(delay<-2500)return;
    flairTimer=setTimeout(()=>{if(!visible()||context().room?.paused)return;for(const e of s.result.entries.filter(x=>x.closest)){const el=element.querySelector(`.mm-winning-answer[data-mm-answer="${CSS.escape(e.id)}"] .mm-player`);if(el?.isConnected)winnerFlair(el,room.players[e.id]);}},Math.max(0,delay));
  }
  function stopTimer(){clearInterval(timer);timer=null;}
  // The chameleon only takes on the wheel's colour once the wheel has landed (the first colour after the first spin, both after the second) Before the spin (the intro) he keeps whatever he was wearing.
  function tintColors(s,age){
    if(s.stage==='intro'&&s.rules?.length)return null;   // the intro comes before the spin: keep the old colour so the new one is not given away
    const all=(s.rules?.length?s.rules:['family']).map(id=>MAYHEM_RULES.find(r=>r.id===id).color);
    if(s.stage!=='spin'||!s.rules?.length)return all;
    const landed=spinLanded(age,s.rules.length===2);
    return landed?all.slice(0,landed):null;
  }
  let tintedCanvas,tintKey;
  function tint(s,room,age){
    const canvas=element.querySelector('canvas.mm-chameleon');
    if(!canvas||s.stage==='animation')return;
    const twins=s.rules?.length===2;
    const landed=s.stage==='spin'?spinLanded(age,twins):s.rules?.length||0;
    const watching=s.stage==='spin'&&landed<(twins&&age>=MAYHEM_SPIN_PERIOD_MS?2:1);
    const cueKey=room.gameId+':'+s.round;
    const scene=watching?'watch':['intro','make'].includes(s.stage)?'think':'idle';
    const key=cueKey+':'+s.stage+':'+scene+':'+landed+':'+!!room.paused+':'+reduced();
    if(tintedCanvas===canvas&&tintKey===key)return;
    const newCanvas=tintedCanvas!==canvas;
    tintedCanvas=canvas;tintKey=key;
    if(newCanvas&&s.stage==='intro'&&s.round===1)paintChameleon.reset();
    paintChameleon.scene(scene);
    if(!room.paused){
      if(s.stage==='rule'||(s.stage==='spin'&&!watching&&landed))paintChameleon.react('land',cueKey+':land:'+landed);
      if(s.stage==='summary'){
        const mine=s.result?.entries?.find(e=>e.id===context().me);
        paintChameleon.react(!mine?'land':mine.closest||mine.points>0?'win':'lose',cueKey+':summary:'+context().me);
      }
    }
    const colors=tintColors(s,age);
    if(newCanvas)void paintChameleon(canvas,colors,reduced(),()=>visible()&&!context().room?.paused&&canvas.getBoundingClientRect().width>0);
    else paintChameleon.colors(colors,reduced());
  }
  function hash(str){let h=0;for(const c of str)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;return h;}
  // A phone can silently kill a running setInterval, or leave a network call hanging, while the app is minimized. Coming back restarts the clock, forgets any retry back-off and frees a stuck busy flag (as Bluff does).
  function wake(){stopTimer();if(busy&&now()-busySince>8000)busy=false;retryAt=0;retries=0;signature='';refresh();}
  return {refresh,advance,wake,stop:()=>{clearTimeout(flairTimer);flairKey='';stopTimer();stopAnimation?.();stopAnimation=null;paintChameleon.stop();signature='';},encounterKey};
}
