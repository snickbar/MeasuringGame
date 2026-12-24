import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {MODE_TUTORIALS} from '../anim/mode-tutorial.mjs';
import {HIGH_LOW_EXAMPLES} from '../anim/high-low-tutorial.mjs';
import {PARTY_TUTORIAL_EXAMPLE,PARTY_TUTORIAL_EXAMPLES,rotatePartyTutorialExample,fillExample,partyTutorialScene} from '../anim/party-tutorial.mjs';
import {MORE_MODE_TUTORIALS,extraTutorialScene} from '../anim/more-tutorials.mjs';
const source=fs.readFileSync('index.html','utf8');
const route=source.match(/  function tourKeyFor\(settings\) \{[\s\S]*?\n  \}/)[0];
const isHl=source.match(/  const isHlSettings = [^\n]+/)[0];
const ctx=vm.createContext({});vm.runInContext(isHl+'\n'+route,ctx);
assert.equal(ctx.tourKeyFor({mode:'teamworlds',variant:'hl'}),'hl');
for(const mode of ['teamworlds','teamvteam','bluff','highstakes'])assert.equal(ctx.tourKeyFor({mode}),mode);
assert.equal(ctx.tourKeyFor({mode:'classic'}),'party');
assert.equal(ctx.tourKeyFor({mode:'party'}),'party');
assert.equal(ctx.tourKeyFor({mode:'party',solo:true}),null);
assert.equal(ctx.tourKeyFor(null),null);
const daily=MODE_TUTORIALS.daily.slides.map(s=>s.text).join(' ');
assert.match(daily,/10 coins/);assert.match(daily,/streak.*milestone bonuses/);
assert.doesNotMatch(daily,/closer.*more coins/);
assert.equal(MODE_TUTORIALS.hl.autoplay,true);
assert.equal(MODE_TUTORIALS.hl.slides.length,7);
for(const [id,picks] of Object.entries(HIGH_LOW_EXAMPLES)){
  const safe=picks.low<=10&&picks.high>=10&&picks.high/picks.low<=2.5;
  assert.equal(picks.passed,safe,id+' verdict');
  assert(MODE_TUTORIALS.hl.slides.some(s=>s.example===id),id+' example is shown');
}
assert.match(source,/slideMs: modeTutorialUI.duration\(key\)/,'Room and local preview use the same pacing');
for(const e of PARTY_TUTORIAL_EXAMPLES)assert.equal(e.targetMm/e.unitMm,e.answer,'Every rotating example has a real answer of exactly 2: '+e.unit);
assert.equal(PARTY_TUTORIAL_EXAMPLES.length,4,'Four rotating examples');
const seenPairs=new Set();for(let k=0;k<PARTY_TUTORIAL_EXAMPLES.length;k++){seenPairs.add(PARTY_TUTORIAL_EXAMPLE.unit);assert(!/hot dog|sneaker/i.test(partyTutorialScene('guess')+fillExample('{question} {units} {the-target}')),'Old example gone');rotatePartyTutorialExample();}
assert.equal(seenPairs.size,4,'Rotation visits every example once per cycle');
assert.match(fillExample('Here, two {units} fit along {a-target}.'),/^Here, two \w[\w ]* fit along an? [\w ]+\.$/);
for(const mode of ['quick','party','teamvteam']){
  assert.equal(MODE_TUTORIALS[mode].autoplay,true);
  assert.equal(MODE_TUTORIALS[mode].slides.length,6);
  for(const slide of MODE_TUTORIALS[mode].slides){
    const html=partyTutorialScene(slide.lesson,{team:mode==='teamvteam',quick:mode==='quick'});
    assert(!/<(?:input|textarea|select|button)\b/.test(html),'Watch-only lesson');
    for(const match of html.matchAll(/src="([^"]+)"/g))assert(fs.existsSync(match[1]),'Art exists: '+match[1]);
  }
}
for(const [mode,def] of Object.entries(MORE_MODE_TUTORIALS)){
  assert(MODE_TUTORIALS[mode]===def);assert(def.autoplay);assert(def.slides.length>=3);
  for(const slide of def.slides){
    const html=extraTutorialScene(slide.lesson,{});
    assert(html.length>100,mode+' lesson content');
    assert(!/<(?:input|textarea|select|button)\b/.test(html),'No gameplay input');
    for(const match of html.matchAll(/src="([^"]+)"/g))assert(fs.existsSync(match[1]),'Art exists: '+match[1]);
  }
}
assert(MODE_TUTORIALS.mayhem,'Maker Mayhem has a tutorial');assert.equal(MODE_TUTORIALS.mayhem.slides.length,6);
assert.match(extraTutorialScene('mayScore'),/\+2 bullseye/);assert.match(extraTutorialScene('mayLaps'),/double points/i);
assert.match(source,/\['mayhem','Maker Mayhem'/,'The How to Play list names Maker Mayhem');
assert.match(source,/MODE_ORDER=\['quick','daily','monthly','worlds','survival','wb','rapidfire','party','teamvteam','teamworlds','hl','highstakes','bluff','mayhem','hattrick'\]/,'The tutorial list follows the menu order');
assert.match(fs.readFileSync('anim/tutorial.css','utf8'),/#tutorial-mode-list\{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat\(7,auto\);grid-auto-flow:column/,'Two columns, Solo on the left and Party on the right');
assert.match(source,/\$\{tourBtn\('mayhem'\)\}/,'The Maker Mayhem menu has Watch how to play');
assert.match(MODE_TUTORIALS.survival.slides.find(s=>s.lesson==='svShield').text,/75%/);
assert.match(MODE_TUTORIALS.worlds.slides.find(s=>s.lesson==='stars').text,/above 60%, 75% and 90%/);
assert.match(MODE_TUTORIALS.highstakes.slides.find(s=>s.lesson==='hsCarry').text,/several players.*nobody correct/);
assert.match(extraTutorialScene('average'),/85%/);
assert.match(extraTutorialScene('hsPayout'),/Pot: 60/);
assert.equal((extraTutorialScene('hsPayout').match(/\+30/g)||[]).length,2);
assert.match(extraTutorialScene('monthlyLevels'),/All 15 questions/);

// The mascots: a hop-in, then an idle bob, never both animating `transform` on one element at once (that keeps the bob on the
// main thread and the page restyles on every frame). mode-tutorial.mjs swaps the hop for the bob when the hop ends.
const mascotCss=fs.readFileSync('anim/mode-tutorial.css','utf8'),mascotJs=fs.readFileSync('anim/mode-tutorial.mjs','utf8');
const mascotAnimation=selector=>{const m=mascotCss.match(new RegExp(selector.replace(/[.#]/g,'\\$&')+'\\{[^}]*?animation:([^;}]*)'));return m&&m[1];};
assert.match(mascotAnimation('#mode-tutorial .mt-mascot')||'',/^mtMcHop /,'A mascot starts with its hop-in');
assert.doesNotMatch(mascotAnimation('#mode-tutorial .mt-mascot')||'',/mtMcBob/,'The hop-in and the bob are never on the mascot together');
assert.match(mascotAnimation('#mode-tutorial .mt-mascot.mt-settled')||'',/^mtMcBob .*infinite$/,'A settled mascot bobs, and only bobs');
assert.match(mascotCss,/@media\s*\(prefers-reduced-motion:reduce\)\{#mode-tutorial \.mt-mascot,#mode-tutorial \.mt-mascot\.mt-settled\{animation:none\}\}/,'Reduce Motion stills settled mascots too');
assert.match(mascotCss,/html\[data-motion=reduce\] #mode-tutorial \.mt-mascot\{animation:none\}/,'The Reduce Motion setting stills the mascots');
assert.match(mascotJs,/addEventListener\('animationend'[^\n]*mtMcHop[^\n]*classList\.add\('mt-settled'\)/,'A mascot settles when its hop ends');
assert.match(mascotJs,/addEventListener\('close'[^\n]*classList\.remove\('mt-settled'\)/,'The next run hops in again');
console.log('Mode tutorials: actual High/Low room routing, other party modes, solo exclusion, fixed Daily reward wording and the mascot hop-then-bob wiring passed.');
