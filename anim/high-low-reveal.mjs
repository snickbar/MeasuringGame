import {crossedPicks} from './round-moments.mjs';
import {oceanTemplate} from './high-low-reveal-template.mjs';
import {mountHighLowResult,preloadHighLowActors} from './high-low-actors.mjs';

export const HL_REVEAL_STEP_MS = 2070;
export const formatOceanNumber = value => value == null ? '—' : new Intl.NumberFormat('en-US', {maximumFractionDigits: 2}).format(value);
export function highLowRevealModel(data) {
 const last=data.hlLast||{}, entries=data.revealOrder||[];
 const playerFor=role=>{const id=Object.keys(data.hlRoles||{}).find(id=>data.hlRoles[id]===role);return entries.find(e=>e.role===role)||(id?{playerId:id,name:data.players?.[id]?.name||'Player'}:null);};
 return {answer:data.currentQuestion?.answer,hi:last.high??null,lo:last.low??null,limit:last.limit||2.5,passed:!!last.passed,saved:!!last.saved,
  high:playerFor('high'),low:playerFor('low'),prompt:data.currentQuestion?.prompt||''};
}

// Each beat uses screen pixels and degrees relative to the bottle. The pick
// markers stay attached to the outer animal while its artwork reacts inside.
const LOOK_AT_BOTTLE = [[0,0,0],[6,2,9],[4,1,5]];

// One instance per room/game/round. Room updates advance the existing scene;
// they never replace an animation with an unrelated score/presence update.
export function mountHighLowReveal(container, data, options={}) {
 let model=highLowRevealModel(data),answer=model.answer>0?model.answer:1,limit=model.limit;
 const root=document.createElement('li');root.className='hl-ocean-reveal';root.dataset.meter='waterline';root.dataset.numberPlacement='meter';root.dataset.answerObject='bottle';root.innerHTML=oceanTemplate;
 const stage=root.querySelector('.oc-stage'),boat=root.querySelector('.oc-boat'),bird=root.querySelector('.oc-bird'),shark=root.querySelector('.oc-shark'),gap=root.querySelector('.rs-gap'),verdict=root.querySelector('[data-verdict]');
 const column=container.closest('.main-col');
 const toolbar=document.getElementById('bottom-toolbar');
 const actions=document.getElementById('bottom-actions');
 const prompt=document.createElement('span'),exactAnswer=document.createElement('small');exactAnswer.className='hl-exact-answer';exactAnswer.hidden=true;root.querySelector('.rs-question').replaceChildren(prompt,exactAnswer);
 const fmt=formatOceanNumber,reduced=()=>!!options.reducedMotion?.()||matchMedia('(prefers-reduced-motion: reduce)').matches;
 let step=0,busy=true,animations=[],timers=[],raf=0,token=0,p=null,destroyed=false,ready=false,requested=data.revealIndex||0,paused=!!data.paused,previous=-1,settledResult=false;
 const actorsReady=preloadHighLowActors();
 let stopResultActing=()=>{};
 function wait(fn,ms){const job={fn,left:ms,at:performance.now(),id:null};const run=()=>{timers=timers.filter(t=>t!==job);if(!destroyed)fn();};job.run=run;if(!paused&&!document.hidden)job.id=setTimeout(run,ms);timers.push(job);return job;}
 let stopCross;
 function cancel(){stopCross?.();stopCross=null;token++;stopResultActing();for(const t of timers)clearTimeout(t.id);timers=[];cancelAnimationFrame(raf);animations.forEach(a=>a.cancel());animations=[];stage.querySelectorAll('.oc-water-fx').forEach(el=>{el.getAnimations({subtree:true}).forEach(a=>a.cancel());el.remove();});root.querySelectorAll('.splashing,.is-stroking').forEach(el=>el.classList.remove('splashing','is-stroking'));}
 function number(el,value){el.textContent=fmt(value);}
 // Rolls a number up from 0 to what the element already says (keeps commas, decimals and a trailing ×). Stops if the step is cancelled or replaced.
 function roll(el,ms,delay=0){
  if(!el||reduced())return;const m=/^(\D*)(\d[\d,]*(?:\.\d+)?)([\s\S]*)$/.exec(el.textContent.trim());if(!m)return;
  const to=parseFloat(m[2].replace(/,/g,'')),dec=(m[2].split('.')[1]||'').length;if(!(to>0))return;
  const mine=token,t0=performance.now()+delay,text=v=>m[1]+v.toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec})+m[3];
  el.textContent=text(0);
  (function tick(){if(destroyed||mine!==token||!el.isConnected)return;const k=Math.max(0,Math.min(1,(performance.now()-t0)/ms));el.textContent=text(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(tick);})();
 }
// The green bar is the accepted gap (e.g. 2.5x) drawn to the same scale as the picks, always centred between the two guess lines:
// a win overflows both ends equally, a miss is shorter than the stretch between the guesses.
 // Screen distances are divided by this so they stay right when a parent scales the scene (a transform makes rects bigger or smaller than the CSS pixels used for top/height).
 function scaleK(){const h=stage.offsetHeight,r=stage.getBoundingClientRect().height;return h>0&&r>0?r/h:1;}
 function fitStage(){
  if(!column||!root.isConnected)return;
  const bounds=stage.getBoundingClientRect(), bottom=root.getBoundingClientRect().bottom;
  if(!bounds.height)return;
  const bars=[toolbar,actions].filter(el=>el?.getBoundingClientRect().height>0);
  const edge=Math.min(window.innerHeight,...bars.map(el=>el.getBoundingClientRect().top));
  const available=(edge-bounds.top-column.scrollTop-(bottom-bounds.bottom)-6)/scaleK();
  const height=Math.max(150,Math.min(380,Math.floor(available)))+'px';
  if(stage.style.getPropertyValue('--hl-ocean-height')!==height)stage.style.setProperty('--hl-ocean-height',height);
 }
 function placeGreen(){
  const c=model,green=gap.querySelector('.cw-green');if(!p)return;
  if(!(c.hi>0&&c.lo>0)){green.style.height='0px';return;}
  const k=scaleK(),tr=gap.querySelector('.cw-track').getBoundingClientRect(),mid=((r=>r.top+r.height/2)(bird.getBoundingClientRect())/2+(r=>r.top+r.height/2)(shark.getBoundingClientRect())/2-tr.top)/k;
  const g=Math.sqrt(c.hi*c.lo),half=Math.sqrt(limit),u=v=>Math.asinh(Math.log(v/answer)*3)*p.h*.215,height=Math.abs(u(g/half)-u(g*half));
  let top=mid-height/2,bottom=mid+height/2;
  // A survived round never shows red between the two pick lines: whatever the animals are doing, the green reaches both lines.
  if(c.passed){const ys=[bird,shark].map(el=>{const r=el.getBoundingClientRect();return (r.top+r.height/2-tr.top)/k;});top=Math.min(top,...ys);bottom=Math.max(bottom,...ys);}
  green.style.top=top+'px';green.style.height=(bottom-top)+'px';
 }
 function layout(){
  const c=model,w=stage.clientWidth,h=stage.clientHeight,size=bird.offsetWidth,sea=h*.51;
  const y=v=>Math.max(58,Math.min(h-62,sea-Math.asinh(Math.log(Math.max(answer*1e-6,v??answer)/answer)*3)*h*.215));
  const boatCenter=w*.44,boatLeft=boatCenter-boat.offsetWidth/2,boatRight=boatCenter+boat.offsetWidth/2,meterLeft=w-52,birdCenter=(boatRight+meterLeft)/2,sharkCenter=boatLeft/2;
  const sharkSize=shark.offsetWidth;
  p={w,h,size,sea,bx:birdCenter-size/2,sx:sharkCenter-sharkSize/2,by:y(c.hi)-size/2,sy:y(c.lo)-sharkSize/2,birdPoint:y(c.hi),sharkPoint:y(c.lo),birdCenter,sharkCenter,birdSize:size,sharkSize};
  for(const [el,x,top]of [[bird,p.bx,p.by],[shark,p.sx,p.sy]]){el.style.left=x+'px';el.style.top=top+'px';}
  for(const [role,value]of [['high',c.hi],['low',c.lo]]){
   number(root.querySelector('[data-'+role+']'),value);number(root.querySelector('[data-'+role+'-pick]'),value);number(root.querySelector('[data-meter-'+role+']'),value);
   const info=options.offInfo?.(role,value,answer),ok=value!=null&&(role==='high'?value>=answer:value<=answer),mark=root.querySelector('[data-'+role+'-check]');
   mark.textContent=value==null?'×':ok?'✓':'×';mark.classList.toggle('bad',!ok);root.querySelector('[data-'+role+'-off]').textContent=value==null?'No pick':info?.text||'';
  }
  root.querySelector('.bird-splash').style.left=birdCenter+'px';root.querySelector('.shark-splash').style.left=sharkCenter+'px';root.querySelectorAll('.oc-guide').forEach(g=>g.hidden=true);
  p.mid=null;p.gapH=0;placeGreen();
  gap.querySelector('.cw-meter').setAttribute('aria-label','HIGH '+fmt(c.hi)+', LOW '+fmt(c.lo)+'. Correct answer '+fmt(answer)+'. Maximum gap '+fmt(limit)+' times.');
  formatBottleNumbers();
 }
 function resetGap(){gap.dataset.ready='false';gap.classList.remove('bad','crossed');gap.querySelector('.cw-meter').dataset.result='waiting';root.querySelector('[data-ratio]').textContent='—';root.querySelector('[data-gap-status]').textContent='Both picks needed';{const o=root.querySelector('[data-off-combined]');o.hidden=true;o.textContent='';}verdict.toggleAttribute('data-pending',true);verdict.setAttribute('aria-hidden','true');delete boat.dataset.broken;boat.querySelector('.oc-bottle-pieces').classList.remove('hl-bottle-splitting');}
 function prepareVerdict(){
  verdict.className='rs-verdict final'+(model.passed||model.saved?'':' bad');
  if(options.verdictHtml)verdict.innerHTML=options.verdictHtml(data);else verdict.textContent=model.passed?'Survived!':model.saved?'Empty bottle saved you!':'Lost a bottle';
 }
 function revealGap(animateBreak,notify){
  const c=model,missing=c.hi==null||c.lo==null,crossed=!missing&&c.lo>c.hi,ratio=!missing&&c.lo>0?c.hi/c.lo:Infinity,wide=ratio>limit;
  gap.dataset.ready='true';gap.classList.toggle('bad',!c.passed);gap.classList.toggle('crossed',crossed);gap.querySelector('.cw-meter').dataset.result=c.passed?'won':'lost';
  root.querySelector('[data-ratio]').textContent=missing?'No pick':crossed?'Crossed':Number.isFinite(ratio)?fmt(ratio)+'×':'Too wide';
  if(animateBreak&&Number.isFinite(ratio)&&!missing&&!crossed)roll(root.querySelector('[data-ratio]'),700);
  root.querySelector('[data-gap-status]').textContent=missing?'Both picks required':crossed?'Picks crossed':wide?'Gap too wide':'Gap fits';
  {const o=root.querySelector('[data-off-combined]'),show=!missing&&!crossed&&answer>0;o.hidden=!show;o.textContent=show?Math.round((c.hi-c.lo)/answer*100)+'% off combined':'';}
  const meter=gap.querySelector('.cw-meter');meter.setAttribute('aria-valuenow',String(Math.max(1,Math.min(4,ratio))));
  verdict.removeAttribute('data-pending');verdict.removeAttribute('aria-hidden');
  if(!c.passed){
   const crack=()=>{
    boat.dataset.broken='true';
    if(animateBreak)boat.querySelector('.oc-bottle-pieces').classList.add('hl-bottle-splitting');
   };
   if(crossed&&animateBreak)stopCross=crossedPicks(root);
   // Keep the two bottle breaks and the loss cue together, after the X clears.
   if(stopCross){wait(()=>{crack();notify();},1240);return;}
   crack();
  }
  notify();
 }

function syncMeterMarks(){
 const k=scaleK(),bounds=stage.getBoundingClientRect(),off=(gap.getBoundingClientRect().top-bounds.top)/k,positions=[];
 for(const [animal,selector,revealAt]of [[bird,'.cw-high',2],[shark,'.cw-low',3]]){
  const r=animal.getBoundingClientRect(),cy=(r.top+r.height/2-bounds.top)/k,visible=step>=revealAt&&Number.isFinite(animal===bird?model.hi:model.lo)&&r.right>bounds.left&&r.left<bounds.right&&cy>=0&&cy<=stage.offsetHeight;
  const mark=gap.querySelector(selector);mark.style.top=(cy-off)+'px';mark.style.opacity=visible?'1':'0';positions.push({cy:cy-off,visible});
 }
 placeGreen();
 if(root.dataset.numberPlacement!=='meter')return;
 const high=gap.querySelector('.cw-number-high'),low=gap.querySelector('.cw-number-low'),diameter=34,pad=8,separation=6;
 let ht=positions[0].cy-diameter-pad,lt=positions[1].cy+pad;
 if(positions[0].visible&&positions[1].visible&&Math.min(ht+diameter,lt+diameter)>Math.max(ht,lt)-separation){
  if(ht<=lt){const overlap=ht+diameter+separation-lt;ht-=overlap/2;lt+=overlap/2;}
  else{const innerHigh=positions[0].cy-diameter-2,innerLow=positions[1].cy+2;if(innerHigh>=innerLow+diameter+separation){ht=innerHigh;lt=innerLow;}else ht=Math.min(ht,lt-diameter-separation);}
 }
 ht=Math.max(4,Math.min(stage.offsetHeight-diameter-4,ht));lt=Math.max(4,Math.min(stage.offsetHeight-diameter-4,lt));
  for(const [circle,pos,top]of [[high,positions[0],ht],[low,positions[1],lt]]){circle.style.top=top+'px';circle.style.opacity=pos.visible?'1':'0';}
 for(const [selector,cy,top,naturalTop]of [['.cw-link-high',positions[0].cy,ht,positions[0].cy-diameter-pad],['.cw-link-low',positions[1].cy,lt,positions[1].cy+pad]]){
  const link=gap.querySelector(selector),edge=top+diameter/2;link.style.top=Math.min(edge,cy)+'px';link.style.height=Math.max(1,Math.abs(edge-cy))+'px';link.style.opacity=Math.abs(top-naturalTop)>2&&positions[0].visible&&positions[1].visible?'1':'0';
 }
}

function waterEffects(x,cy,surface){
 if(reduced())return;
 const pool=document.createElement('div');pool.className='oc-water-fx';pool.style.left=x+'px';pool.style.top=cy+'px';stage.appendChild(pool);
 const jobs=[];
 if(surface){
  const ring=document.createElement('i');ring.className='fx-ring';pool.appendChild(ring);jobs.push(ring.animate([{opacity:.8,transform:'scale(.2)'},{opacity:0,transform:'scale(1.7)'}],{duration:950,easing:'ease-out'}));
  for(let i=0;i<8;i++){const drop=document.createElement('i');drop.className='fx-drop';pool.appendChild(drop);const dx=(i-3.5)*8,up=25+Math.sin((i+1)*1.6)**2*25;jobs.push(drop.animate([{opacity:0,transform:'translate(0,0) scale(.7)'},{opacity:.9,offset:.15},{opacity:.9,transform:'translate('+dx+'px,'+-up+'px)',offset:.6},{opacity:0,transform:'translate('+(dx*1.2)+'px,18px) scale(.6)'}],{duration:800+i*35,easing:'ease-out'}));}
 }else{
  for(let i=0;i<6;i++){const bubble=document.createElement('i');bubble.className='fx-bubble';pool.appendChild(bubble);const dx=(i%3-1)*12,dy=-Math.min(42+12*i,Math.max(12,cy-p.sea));jobs.push(bubble.animate([{opacity:0,transform:'translate('+dx+'px,12px) scale(.5)'},{opacity:.8,offset:.2},{opacity:0,transform:'translate('+(dx+6)+'px,'+dy+'px) scale(1.15)'}],{duration:1100+i*70,delay:i*55,easing:'ease-out'}));}
 }
 Promise.all(jobs.map(a=>a.finished.catch(()=>{}))).then(()=>pool.remove());
}
// A mascot that lands right at the surface line gets a short glow behind it, once.
function landGlow(el){
 if(reduced()||model.hi==null||model.lo==null)return;
 const near=el===bird?(model.hi>=answer&&model.hi/answer<=1.15):(model.lo<=answer&&model.lo>0&&answer/model.lo<=1.15);
 if(!near)return;
 const glow=document.createElement('i');glow.className='oc-landglow';el.insertBefore(glow,el.firstChild);
 glow.animate([{opacity:0,transform:'scale(.5)'},{opacity:.95,transform:'scale(1.15)',offset:.35},{opacity:0,transform:'scale(1.7)'}],{duration:1100,easing:'ease-out'}).finished.catch(()=>{}).then(()=>glow.remove());
}
function reaction(el,yes){
 const changed=el.classList.contains('is-reacting')!==yes;el.classList.toggle('is-reacting',yes);
 if(changed&&yes&&busy){const splash=root.querySelector(el===bird?'.bird-splash':'.shark-splash');splash.classList.add('splashing');waterEffects(el===bird?p.birdCenter:p.sharkCenter,p.sea,true);}
}
function settleWater(){
 const c=model;if(step===2&&c.hi!=null&&c.hi<answer)waterEffects(p.birdCenter,p.birdPoint,false);
 if(step===3&&c.lo!=null){if(c.lo<=answer)waterEffects(p.sharkCenter,p.sharkPoint,false);else waterEffects(p.sharkCenter,p.sea,true);}
}

function finishPoses(){
 const finished=step===3&&!busy,won=finished&&model.passed;
 const highMiss=model.hi==null||model.hi<answer,lowMiss=model.lo==null||model.lo>answer;
 for(const [el,miss,otherMiss] of [[bird,highMiss,lowMiss],[shark,lowMiss,highMiss]]){
  el.classList.toggle('is-happy',won);
  el.classList.toggle('is-defeated',finished&&!won);
  if(!finished){delete el.dataset.outcome;continue;}
  el.dataset.outcome=won?'win':model.saved?'shield':miss?'miss':otherMiss?'support':'gap';
 }
}
function artBeat(el,poses,duration,delay=0,fill='none'){
 if((el===bird?model.hi:model.lo)==null)return;
 const direction=el===bird?-1:1;
 const frames=poses.map(([x,y,turn])=>({translate:`${x*direction}px ${y}px`,rotate:`${turn*direction}deg`}));
 animations.push(el.querySelector('.oc-art').animate(frames,{duration,delay,fill,easing:'ease-in-out'}));
}
function glowBottle(){
 if(model.passed||model.saved){
  const glow=model.saved?'#c7edff':'#fff1a2';
  animations.push(boat.querySelector('.oc-boat-float').animate([
   {filter:'drop-shadow(0 0 0 transparent)'},{filter:`drop-shadow(0 0 9px ${glow})`,offset:.42},{filter:'drop-shadow(0 0 0 transparent)'},
  ],{duration:800,easing:'ease-in-out'}));
 }
}
function startResultActing(fresh){
 const generation=token;
 actorsReady.then(loaded=>{
  if(!loaded||destroyed||generation!==token||!root.isConnected)return;
  const key=`${data.gameId||''}:${data.round||1}`,scenario=model.passed?'safe':model.saved?'saved':'lost';
  const entries=[[bird,'bird',model.hi],[shark,'shark',model.lo]].filter(([, ,pick])=>pick!=null).map(([el,id])=>{
   const wet=el.classList.contains('is-reacting');
   const mood=wet?'lose':({win:'win',support:'support',shield:'saved'}[el.dataset.outcome]||'lose');
   return {el,id,wet,mood};
  });
  stopResultActing=mountHighLowResult(stage,{key,scenario,fresh,entries,layout:()=>p,reducedMotion:reduced,paused:()=>paused});
 });
}
function fitValue(el,maximum,minimum=11,available=el.parentElement.clientWidth){
 el.style.transform='none';el.style.fontSize=maximum+'px';
 const measure=document.createElement('canvas').getContext('2d');
 let size=maximum;const style=getComputedStyle(el);measure.font=style.fontWeight+' '+maximum+'px '+style.fontFamily;
 const measured=measure.measureText(el.textContent).width;
 if(measured>available)size=Math.max(minimum,Math.floor(maximum*available/measured));
 el.style.fontSize=size+'px';measure.font=style.fontWeight+' '+size+'px '+style.fontFamily;
 const width=measure.measureText(el.textContent).width;
 if(width>available)el.style.transform='scaleX('+Math.max(.8,available/width)+')';
 return width<=available*1.25;
}
function formatBottleNumbers(){
 const c=model;
 const label=root.querySelector('.oc-sail-answer b');label.textContent=fmt(answer);label.setAttribute('aria-label','Correct answer '+fmt(answer));
 const fits=fitValue(label,20);exactAnswer.hidden=fits;exactAnswer.textContent=fits?'':'Exact answer: '+fmt(answer);
 if(!fits){label.textContent=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(answer);fitValue(label,20);}
 for(const role of ['high','low']){
  const value=c[role==='high'?'hi':'lo'],circle=root.querySelector('[data-meter-'+role+']');
  circle.textContent=value==null?'—':value>=10000?new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(value):fmt(value);
  circle.parentElement.setAttribute('aria-label',role.toUpperCase()+' pick '+fmt(value));
  const pick=root.querySelector('[data-'+role+'-pick]');pick.setAttribute('aria-label',fmt(value));
  const available=Math.max(40,pick.parentElement.clientWidth-66);
  if(!fitValue(pick,19,12,available)){pick.textContent=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(value);fitValue(pick,19,12,available);}
 }
}

 function ui(){
  finishPoses();root.dataset.step=String(step);root.dataset.busy=String(busy);root.dataset.reduced=String(reduced());
  stage.setAttribute('aria-label','Correct answer '+fmt(answer)+(step>=2?'. HIGH pick '+fmt(model.hi):'')+(step>=3?'. LOW pick '+fmt(model.lo):''));
  exactAnswer.style.visibility=step>1||!busy?'visible':'hidden';
  root.querySelector('.rs-high').dataset.revealed=String(step>=2);root.querySelector('.rs-low').dataset.revealed=String(step>=3);
  boat.style.visibility=step>=1?'visible':'hidden';bird.style.visibility=step>=2&&model.hi!=null?'visible':'hidden';shark.style.visibility=step>=3&&model.lo!=null?'visible':'hidden';
  options.onBusyChange?.(busy);
 }
 function showStep(n,animate=true){
  cancel();step=n;busy=animate&&!reduced();resetGap();prepareVerdict();fitStage();layout();ui();if(n===1&&animate&&!document.hidden)roll(root.querySelector('.oc-sail-answer b'),900,200);const c=model,el=n===1?boat:n===2?bird:shark,current=token;
  let splashed=false,previousWaterSide=null;
  function crossing(){
   if(n===1||splashed||document.hidden||paused)return;
   const r=el.getBoundingClientRect(),sea=stage.getBoundingClientRect().top+p.sea*scaleK(); // the reveal paper can be scaled, so the waterline is scaled too
   const side=r.top+r.height/2-sea;
   if(previousWaterSide!=null&&((previousWaterSide<0&&side>=0)||(previousWaterSide>0&&side<=0))){splashed=true;options.onCue?.('ocean-splash');}
   previousWaterSide=side;
  }
  reaction(bird,step>2&&c.hi!=null&&c.hi<answer);reaction(shark,false);
  function done(){if(current!==token||destroyed)return;cancelAnimationFrame(raf);animations.forEach(a=>a.cancel());animations=[];el.classList.remove('is-stroking');busy=false;
   if(animate&&!reduced()){crossing();settleWater();landGlow(el);}reaction(bird,step>=2&&c.hi!=null&&c.hi<answer);reaction(shark,step>=3&&c.lo!=null&&c.lo>answer);ui();
   if(step===2&&!reduced()&&c.hi>=answer)bird.classList.add('is-stroking');
   if(step===3){
    const fresh=animate&&!reduced()&&!document.hidden;
    revealGap(fresh,()=>{
     if(settledResult)return;
     settledResult=true;
     options.onResult?.({fresh:animate&&!document.hidden,passed:model.passed,saved:model.saved});
    });
    if(fresh)glowBottle();
    startResultActing(fresh);
   }
   syncMeterMarks();
   options.onSettled?.(n-1);
  }
  if(!busy){done();return;}
  const dx=n===1?p.w+160:n===2?p.w+80-p.bx:-shark.offsetWidth-80-p.sx,dy=n===1?0:n===2?-p.size-100-p.by:p.h+60-p.sy,delay=n===1?100:450,duration=1500;
  const laneY=n===2?28:p.h-shark.offsetHeight-24,top=n===2?p.by:p.sy;
  const frames=n===1?[{transform:'translate('+dx+'px,0)'},{transform:'translate(0,0)'}]:[{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,'+(laneY-top)+'px)',offset:.6},{transform:'translate(0,0)'}];
  const a=el.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.22,.6,.24,1)'});animations.push(a);syncMeterMarks();
  if(n>1)el.classList.add('is-stroking');
  if(n===2)wait(()=>{if(!document.hidden)options.onCue?.('ocean-flutter');},delay);
  if(n===3)wait(()=>{
   shark.classList.remove('is-stroking');
   for(const animal of [bird,shark]){
    if(animal.classList.contains('is-reacting'))continue;
    const vertical=animal===bird?1:-1;
    artBeat(animal,LOOK_AT_BOTTLE.map(([x,y,turn])=>[x,y*vertical,turn*vertical]),430,0,'forwards');
   }
  },delay+duration-310);
  function watch(){if(current!==token||!busy)return;if(!paused&&!document.hidden){syncMeterMarks();const sea=stage.getBoundingClientRect().top+p.sea*scaleK();
   crossing();
   if(n===2&&c.hi!=null&&c.hi<answer&&(r=>r.top+r.height/2)(bird.getBoundingClientRect())>sea+2)reaction(bird,true);
   if(n===3&&c.lo!=null&&c.lo>answer&&(r=>r.top+r.height/2)(shark.getBoundingClientRect())<sea-2)reaction(shark,true);
  }raf=requestAnimationFrame(watch);}
  raf=requestAnimationFrame(watch);wait(done,delay+duration+120);if(paused||document.hidden)a.pause();
 }
 function pause(value){
  const was=paused;paused=!!value;if(was===paused)return;
  for(const job of timers){if(paused){if(job.id!=null){clearTimeout(job.id);job.left=Math.max(0,job.left-(performance.now()-job.at));job.id=null;}}else{job.at=performance.now();job.id=setTimeout(job.run,job.left);}}
  for(const a of root.getAnimations({subtree:true})){if(paused)a.pause();else if(a.playState==='paused')a.play();}
 }
 function update(next,{animate=true}={}){
  if(destroyed)return;data=next;model=highLowRevealModel(data);answer=model.answer>0?model.answer:1;limit=model.limit;
  const index=Math.max(0,Math.min(2,data.revealIndex||0));requested=index;pause(!!data.paused||document.hidden);
  for(const role of ['high','low']){
   const card=root.querySelector('.rs-'+role),entry=model[role],name=card.querySelector('.rs-name'),tag=card.querySelector('.rs-role');
   const html=options.nameHtml?.(entry?.playerId,entry?.name||'Player');
   if(html){name.innerHTML=html;name.appendChild(tag);}else name.replaceChildren(document.createTextNode(entry?.name||'Player'),tag);
   card.querySelector('.rs-avatar').innerHTML=options.avatarHtml?.(entry?.playerId)||'';
   options.renderFrame?.(card,entry?.playerId);
  }
  prompt.textContent=model.prompt;
  if(!ready||index===previous)return;
  const fresh=animate&&(previous===index-1||previous===-1&&index===0);previous=index;showStep(index+1,fresh);
 }
 container.replaceChildren(root);update(data);
 let width=stage.clientWidth,height=stage.clientHeight;
 const resize=new ResizeObserver(()=>{
  fitStage();
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h||(w===width&&h===height))return;
  width=w;height=h;
  if(ready&&step){layout();syncMeterMarks();}
 });resize.observe(stage);
 for(const el of [column,toolbar,actions,prompt.parentElement,root.querySelector('.rs-picks'),verdict]){
  if(el)resize.observe(el);
 }
 const visibility=()=>pause(document.hidden||!!data.paused);document.addEventListener('visibilitychange',visibility);
 Promise.all([...root.querySelectorAll('img')].map(img=>img.decode().catch(()=>{}))).then(()=>{if(destroyed)return;ready=true;update(data,{animate:requested===0});});
 return {root,get busy(){return busy;},update,pause,destroy(){destroyed=true;cancel();resize.disconnect();document.removeEventListener('visibilitychange',visibility);root.remove();}};
}
