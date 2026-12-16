const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const {runFixture}=require('./browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/\r\n/g,'\n');
const existing=fs.readFileSync(path.join(root,'scripts/verify-game-polish-browser.cjs'),'utf8');
const sandbox={};vm.runInNewContext(existing.slice(existing.indexOf('const dbStub='),existing.indexOf('let checks='))+';globalThis.parts={dbStub,authStub,injected};',sandbox);
const {dbStub,authStub,injected}=sandbox.parts;
const extra=String.raw`
window.__launch={
 stats:()=>window.__polish.stats(),objects:()=>window.__polish.objects(),
 reaction:async(phase,stage,paused=false)=>{
  await window.__polish.lobby();
  for(const d of document.querySelectorAll('dialog[open]'))d.close();
  roomState.phase=phase;roomState.paused=paused;roomState.hs={stage,animEndsAt:nowMs()+2000};roomState.bluff={stage};
  OVERLAY_SCREENS.forEach(e=>e.classList.remove('active'));
  hudEl.classList.toggle('active',!['hs','bluff','final'].includes(phase));
  hsScreenEl.classList.toggle('active',phase==='hs');bluffScreenEl.classList.toggle('active',phase==='bluff');finalScreenEl.classList.toggle('active',phase==='final');
  bottomToolbarEl.classList.add('active');updateReactionAvailability();
  const state=reactionState();
  return {allowed:state.allowed,disabled:[...reactionStripEl.querySelectorAll('[data-emoji]')].every(b=>b.disabled),locked:reactionStripEl.classList.contains('anim-locked')};
 },
 reactionVisible:()=>{
  clearReactionBubbles();scoreColEl.style.display='none';
  renderReactionBubble({playerId:currentPlayerId,name:'You',avatar:'av07',emoji:START_EMOJIS[0]});
  const stage=document.querySelector('.rx-stage'),r=stage?.getBoundingClientRect();
  scoreColEl.style.display='';
  return r?{left:r.left,right:r.right,top:r.top,bottom:r.bottom}:null;
 },
 cooldown:()=>{
  const b=reactionStripEl.querySelector('[data-emoji]');b.click();
  return {disabled:[...reactionStripEl.querySelectorAll('[data-emoji]')].every(b=>b.disabled),cooling:reactionStripEl.classList.contains('cooling'),incomingAllowed:reactionState().allowed};
 },
 world:()=>{
  clearReactionBubbles();modeTutorialUI.close();modeTutorialUI.mark('worlds');openWorlds();wl.wi=0;wl.phase='world';
  myProfile.worlds||={};myProfile.worlds.tiny={l1:2};myProfile.worldRecords||={};myProfile.worldRecords.tiny={l1:{bestAccuracy:85,attempts:1}};
  worldProgressPolish.record({world:'tiny',level:1,from:0,to:2,best:true,run:'launch-test'});renderWorlds();
 },
 tutorial:async()=>{
  const {extraTutorialScene}=await import('./anim/more-tutorials.mjs');
  const {partyTutorialScene}=await import('./anim/party-tutorial.mjs');
  modeTutorialUI.close();const dialog=document.getElementById('mode-tutorial');
  dialog.innerHTML='<div class="mt-scene">'+partyTutorialScene('guess')+'</div><div class="mt-scene">'+extraTutorialScene('hsActions')+'</div><div class="mt-scene">'+extraTutorialScene('bluffVote')+'</div>';
  dialog.showModal();
 },
 survival:(kind, accuracy=kind==='safe'?92.3:34.6)=>{
  modeTutorialUI.close();for(const d of document.querySelectorAll('dialog[open]'))d.close();
  ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));survivalScreenEl.classList.add('active');
  bottomToolbarEl.classList.remove('active');
  const q=dailyQuestionFor({unitId:'ant',targetId:'door'});
  sv={runId:'sv-result-test',phase:kind==='record'?'over':'result',lives:kind==='miss'?2:3,prevShield:kind==='saved',
    lossPending:kind==='miss',shield:false,survived:21,asked:23,accs:[{r:accuracy/100}],gain:63,
    prevBest:19,newBest:kind==='record',q,g:kind==='safe'?8:3,
    res:{ok:kind==='safe',saved:kind==='saved',acc:accuracy,ans:'8.67'}};
  renderSurvival();
 },
 survivalSound:enabled=>{localSoundEnabled=enabled;audioLifecycle.sync()},
 survivalPose:async(kind,time)=>{
  window.__launch.survival(kind);const scene=document.querySelector('.sv-battle');
  await Promise.all([...scene.querySelectorAll('img')].map(img=>img.decode()));
  survivalContentEl.querySelectorAll('.sv-battle,.sv-meter').forEach(node=>node.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=time}));
  const css=selector=>{const node=survivalContentEl.querySelector(selector);return node?getComputedStyle(node):null};
  return {head:css('.d-head').transform,flame:Number(css('.pz-flame')?.opacity),burn:Number(css('.pz-burn')?.opacity),
    burst:Number(css('.pz-burst')?.opacity),
    ring:Number(css('.sv-meter-ring')?.opacity),flash:Number(css('.sv-flag-flash')?.opacity),fill:css('.sv-meter-fill')?.clipPath};
 },
 survivalQuestion:()=>{
  modeTutorialUI.mark('survival');modeTutorialUI.close();
  ALL_SCREEN_ELS.forEach(e=>e.classList.remove('active'));survivalScreenEl.classList.add('active');bottomToolbarEl.classList.remove('active');
  sv={runId:'ui-test',phase:'question',lives:3,shield:true,chain:0,survived:123,asked:124,bonusWins:1,accs:[{r:.98}],input:'',recent:[],q:dailyQuestionFor({unitId:'ant',targetId:'door'})};
  renderSurvival();
 }
};
`;
let html=source.replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js','/__fake/app.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js','/__fake/db.mjs').replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js','/__fake/auth.mjs');
html=html.replace('<head>',`<head><script>
window.__playedSounds=[];
window.Audio=class extends EventTarget {
 constructor(file){super();this.file=file;this.paused=true}
 play(){this.paused=false;window.__playedSounds.push(this);return Promise.resolve()}
 pause(){this.paused=true}
};
</script>`);
html=html.replace('\n</script>\n</body>',injected+extra+'\n</script>\n</body>');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
runFixture({html,modules:{'/__fake/app.mjs':'export const initializeApp=()=>({});','/__fake/db.mjs':dbStub,'/__fake/auth.mjs':authStub},check:async({width,evaluate,screenshot})=>{
 let ready=false;for(let i=0;i<300;i++){if(await evaluate('!!window.__launch&&!!window.__polish.profile()?.stats?.gamesPlayed')){ready=true;break}await wait(20)}assert(ready,'app bootstrap');
 await evaluate('window.__launch.stats()');await wait(300);
 const stats=await evaluate(`[...document.querySelectorAll('.stats-mode-bar > button')].map(b=>({height:b.getBoundingClientRect().height,left:b.getBoundingClientRect().left,right:b.getBoundingClientRect().right}))`);
 assert.equal(stats.length,3);assert(stats.every(b=>b.height>=44&&b.left>=0&&b.right<=width),'Arrows and the mode name fit');
 assert(await evaluate(`document.querySelector('.stats-mode-bar .sm-name').textContent==='All modes'`));
 await evaluate("document.getElementById('ach-toast')?.remove()");await screenshot('stats-'+width+'.png');
 await evaluate('window.__launch.objects()');await wait(100);
 const collection=await evaluate(`({mysteries:document.querySelectorAll('.items-row.locked[aria-label="Undiscovered object"]').length,old:[...document.querySelectorAll('#items-content .items-row.locked .items-name')].some(n=>n.textContent.trim()==='????'),overflow:document.documentElement.scrollWidth>innerWidth})`);
 assert(collection.mysteries>0&&!collection.old&&!collection.overflow);await screenshot('collection-'+width+'.png');
 for(const [phase,stage,paused,allowed]of [['question',null,false,true],['question',null,true,false],['animation',null,false,false],['countdown',null,false,false],['bluff','animation',false,false],['bluff','vote',false,true],['hs','dealing',false,false],['hs','reveal',false,false],['hs','bet',false,true],['summary',null,false,true],['final',null,false,true]]){
  const r=await evaluate('window.__launch.reaction('+JSON.stringify(phase)+','+JSON.stringify(stage)+','+paused+')');assert.equal(r.allowed,allowed,phase+':'+stage);assert.equal(r.disabled,!allowed);assert.equal(r.locked,!allowed);
 }
 await evaluate("window.__launch.reaction('question',null,false)");
 const bubble=await evaluate('window.__launch.reactionVisible()');assert(bubble&&bubble.left>=0&&bubble.top>=0&&bubble.bottom<=840,'missing player card gets visible fallback');
 const cooldown=await evaluate('window.__launch.cooldown()');assert(cooldown.disabled&&cooldown.cooling&&cooldown.incomingAllowed,'cooldown disables taps, not incoming reactions');
 await wait(1300);assert(await evaluate("!document.querySelector('#reaction-strip [data-emoji]')?.disabled"),'cooldown recovers');
 await evaluate('clearReactionBubbles?.()').catch(()=>{});
 await evaluate('window.__launch.world()');await wait(100);
 const world=await evaluate(`({stars:document.querySelectorAll('#wl-level-1 .world-star-land').length,next:document.getElementById('wl-level-2').classList.contains('world-level-open'),best:!!document.querySelector('#wl-level-1 .world-best-updated')})`);
 assert.equal(world.stars,2);assert(world.next&&world.best);await screenshot('world-progress-'+width+'.png');
 await evaluate('window.__launch.tutorial()');await wait(100);
 const tutorial=await evaluate(`({backs:document.querySelectorAll('.pt-key-back').length,objects:document.querySelectorAll('.pt-object-card').length,actions:document.querySelectorAll('[data-hs-action]').length,choices:document.querySelectorAll('.xb-votes > span').length,inputs:document.querySelectorAll('#mode-tutorial input').length})`);
 assert.deepEqual(tutorial,{backs:1,objects:2,actions:4,choices:3,inputs:0});await screenshot('tutorial-controls-'+width+'.png');
 for(const [kind,time] of [['safe',1550],['miss',3000],['saved',1560],['record',1700]]){
  await evaluate(`window.__launch.survivalPose('${kind}',${time})`);
  if(kind==='record') await wait(750);
  const survival=await evaluate(`(()=>{const scene=document.querySelector('.sv-battle'),r=scene.getBoundingClientRect(),meter=document.querySelector('.sv-meter');return {fits:r.left>=0&&r.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth,rigs:scene.querySelectorAll('.pz-char').length,accuracy:meter?.getAttribute('aria-valuenow')??null,answer:document.querySelector('.sv-answer strong')?.textContent??null}})()`);
  assert.deepEqual(survival,{fits:true,rigs:2,accuracy:kind==='record'?null:kind==='safe'?'92.3':'34.6',answer:kind==='record'?null:'8.67'});
  await screenshot('survival-'+kind+'-'+width+'.png');
 }
 const windup=await evaluate("window.__launch.survivalPose('miss',1100)"),fire=await evaluate("window.__launch.survivalPose('miss',2250)"),burn=await evaluate("window.__launch.survivalPose('miss',3000)");
 assert.equal(windup.flame,0);assert(fire.flame>.8&&windup.head!==fire.head);assert(burn.burn>.8&&burn.flame===0);
 const hoist=await evaluate("window.__launch.survivalPose('safe',1140)");assert(hoist.flash>.35);
 const strike=await evaluate("window.__launch.survivalPose('safe',1900)");assert(strike.fill.includes('7.7%'));assert((await evaluate("window.__launch.survivalPose('safe',1550)")).burst>.8);
 const block=await evaluate("window.__launch.survivalPose('saved',1560)");assert(block.burst>.8&&block.ring>.45&&block.flash===0);
  const rest=await evaluate(`(async()=>{await window.__launch.survivalPose('safe',1900);const battle=document.querySelector('.sv-battle'),meter=document.querySelector('.sv-meter-fill').getAnimations()[0],lead=()=>battle.getAnimations({subtree:true}).find(a=>a.animationName==='pzSarm'),first=lead();battle.click();const busy=lead()!==first;battle.getAnimations({subtree:true}).forEach(a=>a.currentTime=5000);battle.click();return {busy,replays:lead()!==first,sameMeter:meter===document.querySelector('.sv-meter-fill').getAnimations()[0]}})()`);
 assert.deepEqual(rest,{busy:false,replays:true,sameMeter:true});
 if(width===390){
  await evaluate("window.__launch.survival('miss')");
  await wait(120);
  await evaluate(`window.survivalLoop=(()=>{
    const battle=document.querySelector('.sv-battle'),meter=document.querySelector('.sv-meter-fill').getAnimations()[0];
    const first=battle.getAnimations({subtree:true}).find(a=>a.animationName==='pzMDHead');
    const state={battle,meter,first,cracks:0};
    const watch=new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.classList?.contains('sv-crack'))state.cracks++;});
    watch.observe(document.body,{childList:true});state.watch=watch;return state;
  })();true`);
  let looped=false;
  for(let i=0;i<105;i++){
   looped=await evaluate(`(()=>{const {battle,first}=window.survivalLoop;return !battle.getAnimations({subtree:true}).includes(first)})()`);
   if(looped)break;
   await wait(100);
  }
  const loop=await evaluate(`(()=>{const {meter,cracks,watch}=window.survivalLoop;watch.disconnect();return {cracks,meter:document.querySelector('.sv-meter-fill').getAnimations()[0]===meter}})()`);
  assert.equal(looped,true,'the battle scene plays again on its own after it finishes');
  assert.deepEqual(loop,{cracks:1,meter:true});
 }
 for(const [kind,accuracy,label] of [['miss',59.98,'<60%'],['safe',60,'60%']]){
  await evaluate(`window.__launch.survival('${kind}',${accuracy})`);
  const meter=await evaluate(`(()=>{
   const meter=document.querySelector('.sv-meter');
   meter.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=3000});
   const box=selector=>meter.querySelector(selector).getBoundingClientRect();
   const center=selector=>{const r=box(selector);return r.left+r.width/2};
   const cutoff=box('.sv-meter-wall i:nth-child(5)').left;
   const safeStones=[...meter.querySelectorAll('.sv-meter-fill i:nth-child(n+5)')];
   return {label:document.querySelector('.sv-answer-accuracy').textContent,
    aligned:Math.abs(center('.sv-pole-staff')-cutoff)<1&&Math.abs(center('.sv-meter-zones span:last-child')-cutoff)<1,
    green:safeStones.length===3&&safeStones.every(stone=>getComputedStyle(stone).backgroundColor==='rgb(103, 189, 110)'),
    distance:Math.round(box('.sv-meter-marker').left-cutoff),
    raised:getComputedStyle(meter.querySelector('.sv-cloth')).filter==='none',
    widthScale:new DOMMatrix(getComputedStyle(meter.querySelector('.sv-cloth')).transform).a};
  })()`);
  assert.deepEqual(meter,{label,aligned:true,green:true,distance:kind==='safe'?0:-3,raised:kind==='safe',widthScale:1});
 }
 if(width===390){
  const files={
   hoist:'sfx/ui/entry-hit-creak.flac',flag:'sfx/flair/sparkle.flac',
   stone:'sfx/ui/entry-hit-clack.flac',fire:'sfx/flair/fire.flac',shield:'sfx/shield-block.flac'
  };
  const clear=()=>evaluate('window.__playedSounds.length=0');
  const played=()=>evaluate('window.__playedSounds.map(n=>n.file)');
  await clear();
  await evaluate("window.__launch.survival('safe',60)");
  await wait(2400);
  assert.deepEqual((await played()).filter(file=>file===files.hoist||file===files.flag),[files.hoist,files.flag]);
  await evaluate('window.__launch.survivalQuestion()');
  assert(await evaluate(`window.__playedSounds.filter(n=>${JSON.stringify([files.hoist,files.flag])}.includes(n.file)).every(n=>n.paused)`));
  await clear();
  await evaluate("window.__launch.survival('saved')");
  await wait(1700);
  assert.deepEqual((await played()).filter(file=>Object.values(files).includes(file)),[files.fire,files.shield]);
  await clear();
  await evaluate("window.__launch.survival('miss')");
  await wait(2340);
  assert.deepEqual((await played()).filter(file=>Object.values(files).includes(file)),[files.stone,files.fire]);
  await clear();
  await evaluate("window.__launch.survival('saved');window.__launch.survivalQuestion()");
  await wait(1000);
  assert(!(await played()).includes(files.fire),'Leaving the result cancels its queued fire sound');
  await clear();
  await evaluate("window.__launch.survivalSound(false);window.__launch.survival('safe')");
  await wait(1350);
  assert(!(await played()).some(file=>Object.values(files).includes(file)),'Sound Off silences the result');
  await evaluate('window.__launch.survivalSound(true)');
 }
 await evaluate("localStorage.setItem('mg_motion','reduce');document.documentElement.dataset.motion='reduce'");
 await evaluate("window.__launch.survivalPose('miss',1000)");
 assert.equal(await evaluate("document.querySelector('.sv-battle').getAnimations({subtree:true}).length+document.querySelector('.sv-meter').getAnimations({subtree:true}).length"),0);
 await evaluate("localStorage.setItem('mg_motion','full');document.documentElement.dataset.motion='full'");
 await evaluate('window.__launch.survivalQuestion()');await wait(150);
 const header=await evaluate(`(()=>{const h=document.querySelector('#survival-content .sv-top'),r=h.getBoundingClientRect();return {coins:document.getElementById('sv-coins').textContent,overflow:h.scrollWidth>h.clientWidth+1,children:[...h.children].every(e=>e.getBoundingClientRect().right<=r.right-35),page:document.documentElement.scrollWidth>innerWidth}})()`);
 assert.equal(header.coins,'371');assert(!header.overflow&&!header.page&&header.children,'merged four-status Survival header fits with a larger round/coin count');await screenshot('survival-header-'+width+'.png');
 console.log({pass:true,width,checks:'actual app Stats, collection, consistent reaction states/fallback, earned Worlds progress, watch-only tutorial controls and Survival rigs'});
}}).catch(e=>{console.error(e);process.exitCode=1});
