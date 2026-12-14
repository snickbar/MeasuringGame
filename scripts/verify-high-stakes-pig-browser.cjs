const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { runFixture } = require('./browser-fixture.cjs');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const fixture = fs.readFileSync(path.join(__dirname, 'verify-game-polish-browser.cjs'), 'utf8');
const stubs = {};
vm.runInNewContext(fixture.slice(fixture.indexOf('const dbStub='), fixture.indexOf('let checks=')) +
  ';globalThis.parts={dbStub,authStub};', stubs);

const setup = String.raw`
window.showPigRound = (scenario, stage = 'reveal') => {
  ALL_SCREEN_ELS.forEach(el => el.classList.remove('active'));
  currentRoomCode = 'PIG'; currentPlayerId = 'me'; isHost = true;
  const ids = ['me', ...Array.from({length: 9}, (_, i) => 'p' + (i + 1))];
  currentPlayers = Object.fromEntries(ids.map((id, i) => [id, {
    name: i ? 'Player ' + i : 'My player', avatar: ['av07','av19','av06','av20'][i % 4],
    isHost: !i, isBot: !!i, connected: true,
  }]));
  const now = nowMs(), q = dailyQuestionFor({unitId: 'ant', targetId: 'door'});
  const game = HS.hsNewGame(ids);
  if (scenario === 'slip') game.chips.me = HS.hsAnteFor(1);
  let hs = stage === 'ready' ? game : HS.hsStartRound(game, { options: [12, 18, q.answer, 81], realIdx: 2, now });
  const picks = Object.fromEntries(ids.map((id, i) => [id, (scenario === 'salute' ? i < 3 : scenario !== 'shrug' && i === 1) ? 2 : 0]));
  if (scenario === 'incoming-picks') { delete picks.p1; delete picks.p2; }
  if (stage !== 'pick' && stage !== 'ready') hs = HS.hsBeginBetting(hs, picks, now);
  if (stage === 'reveal' || stage === 'standings') {
    hs = HS.hsResolve(hs);
    hs.animEndsAt = now - 1;
    if (stage === 'standings') hs.showStand = true;
  }
  if (scenario === 'large-pot') hs.pot = 1000;
  roomState = {phase: 'hs', gameId: 'pig-' + scenario, settings: {mode: 'highstakes'}, players: currentPlayers, hs, hsQ: q,
    hsPicks: picks, hsPickAt: stage === 'pick' ? {me: now - (scenario === 'locked' ? HS_CHANGE_MS + 5 : HS_CHANGE_MS - 2500)} : null};
  applyPhase(roomState);
  hsEnsureTicker(false);
  renderHighStakes(roomState);
  window.scrollTo(0, 0);
};
window.redrawPigRound = () => renderHighStakes(roomState);
window.showHighStakesFinal = (outcome, host = true) => {
  showPigRound('final-seed', 'pick');
  const hs = roomState.hs;
  const totals = {
    win:[274,126,64,36], tie:[202,202,96], out:[0,312,143,45],
    empty:[], many:Array(10).fill(100), other:[126,274,64,36]
  }[outcome];
  hs.chips = Object.fromEntries(hs.seatsAll.map((id,i) => [id,totals[i] || 0]));
  hs.round = HS.HS_MAX_ROUNDS;
  hs.ghost = outcome === 'out' ? {me:4} : null;
  currentPlayers.me.avatar = 'av337';
  currentPlayers.p1.avatar = 'av31';
  isHost = host;
  roomState = {...roomState, gameId:'final-' + outcome, hs:HS.hsFinishRound(hs)};
  renderHighStakes(roomState);
};
window.receivePigRoundPick = id => {
  roomState = {...roomState, hsPicks: {...roomState.hsPicks, [id]: 0}};
  renderHighStakes(roomState);
};
window.refreshPigTimers = () => hsRefreshTimers();
window.pigFrame = sprite => Math.round(-4 * new DOMMatrix(getComputedStyle(sprite).transform).m41 / sprite.getBoundingClientRect().width);
window.pigSequence = (sprite, times = [100, 700, 850, 1050, 1450, 1630, 1900, 6150, 7450]) => {
  const animation = sprite.getAnimations().find(a => a.animationName === getComputedStyle(sprite).animationName);
  animation.pause();
  return times.map(time => {
    animation.currentTime = time;
    return window.pigFrame(sprite);
  });
};
`;
const html = source.replaceAll(/https:\/\/www\.gstatic\.com\/firebasejs\/10\.13\.0\/firebase-(app|database|auth)\.js/g,
  '/__fake/$1.mjs').replace('\n</script>\n</body>', setup + '\n</script>\n</body>');

runFixture({html, widths: [320, 390], out: 'output/high-stakes-pig', modules: {
  '/__fake/app.mjs': 'export const initializeApp=()=>({});',
  '/__fake/database.mjs': stubs.parts.dbStub,
  '/__fake/auth.mjs': stubs.parts.authStub,
}, check: async ({width, evaluate, screenshot, call, sessionId}) => {
  await evaluate(`(async()=>{
    while (!window.showPigRound || !document.getElementById('home-screen').classList.contains('active')) {
      await new Promise(r => setTimeout(r, 30));
    }
    document.getElementById('install-dismiss-btn').click();
  })()`);
  // The pig is a drawn rig now (anim/pig-rig.mjs; its poses are checked by verify-rig-v25 / pig-personality-v26 / pig-finale-v27).
  // This test keeps the High Stakes table checks around him: dealing, pot, timer and pot layout, incoming picks, result and finale screens.
  const deal = await evaluate(`(async()=>{
    localStorage.setItem('mg_motion', 'full');
    document.documentElement.dataset.motion = 'full';
    showPigRound('deal', 'ready');
    const heading = document.querySelector('.hs-dealer-heading');
    const button = document.getElementById('hs-deal');
    for (let i = 0; i < 250 && !heading.classList.contains('hs-dealer-loaded'); i++) await new Promise(r => setTimeout(r, 20));
    const loaded = heading.classList.contains('hs-dealer-loaded');
    const available = !button.disabled;
    redrawPigRound();
    const keptHeading = heading.isConnected;
    const potLabel = document.querySelector('.hs-pot-num');
    for (let i = 0; i < 180 && potLabel.textContent.trim() !== '0'; i++) await new Promise(r => setTimeout(r, 40));
    const pot = potLabel.textContent.trim();
    const playerStacks = [...document.querySelectorAll('.hs-pl-coins')].map(el => el.textContent.trim());
    const dealer = heading.querySelector('.hs-dealer');
    const sprite = dealer.querySelector('.mp-sprite').getBoundingClientRect();
    const canvas = dealer.querySelector('canvas')?.getBoundingClientRect();
    const square = !!canvas && Math.abs(sprite.width-sprite.height)<.5 && Math.abs(canvas.width-canvas.height)<.5;
    const onlyDealerVisible = getComputedStyle(dealer).visibility === 'visible' && dealer.getBoundingClientRect().width > 0 &&
      (!heading.querySelector('.polish-banner-mascot') || getComputedStyle(heading.querySelector('.polish-banner-mascot')).visibility === 'hidden');
    return {loaded, available, keptHeading, onlyDealerVisible, square, pot, funded: playerStacks.every(s => s === '100')};
  })()`);
  assert.deepEqual(deal, {loaded: true, available: true, keptHeading: true, onlyDealerVisible: true, square: true, pot: '0', funded: true});
  await screenshot(`dealer-${width}.png`);
  const reducedDeal = await evaluate(`(async()=>{
    localStorage.setItem('mg_motion', 'reduce');
    document.documentElement.dataset.motion = 'reduce';
    showPigRound('reduced-deal', 'ready');
    await new Promise(r => setTimeout(r, 100));
    return {dealer: !!document.querySelector('.hs-dealer'), pot: document.querySelector('.hs-pot-num').textContent.trim()};
  })()`);
  assert.deepEqual(reducedDeal, {dealer: true, pot: '0'});
  if (width === 320) await call('Emulation.setDeviceMetricsOverride', {width, height: 650, deviceScaleFactor: 1, mobile: true}, sessionId);
  const pick = await evaluate(`(async()=>{
    document.documentElement.dataset.motion = 'full';
    showPigRound('large-pot', 'pick');
    await document.fonts.ready;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    refreshPigTimers();
    const box = selector => document.querySelector(selector).getBoundingClientRect();
    const timer = box('.hs-mid .hs-pick-status'), pot = box('.hs-table-foot #hs-pot');
    const left = box('.hs-col.l'), right = box('.hs-col.r'), bottom = box('#bottom-toolbar');
    const number = box('.hs-pot-total .hs-pot-num'), label = box('.hs-table-foot .hs-pot-lab');
    const stack = box('.hs-pot-total img'), pig = box('.hs-table-pig');
    const bar = document.querySelector('.hs-pick-status .lock-bar');
    return {mood: document.querySelector('.hs-table-pig').dataset.mood, timerFits: timer.left >= left.right - 1 && timer.right <= right.left + 1 && timer.bottom <= bottom.top, // 1 px slack for fractional layout
      timerBeforePot: timer.bottom <= pot.top, tallPot: pot.height >= 62,
      largePig: pig.width > innerWidth * .15, number: document.querySelector('.hs-pot-num').textContent,
      potFits: label.bottom <= stack.top && stack.right <= number.left && number.right <= pot.right,
      countdownActive: bar.classList.contains('low') && parseFloat(bar.firstElementChild.style.transform.slice(7)) < 0.3};
  })()`);
  assert.deepEqual(pick, {mood: 'idle', timerFits: true, timerBeforePot: width === 320, tallPot: true, largePig: true,
    number: '1,000', potFits: true, countdownActive: true});
  await screenshot(`pick-pot-countdown-${width}.png`);
  const incomingPicks = await evaluate(`(async()=>{
    showPigRound('incoming-picks', 'pick');
    return ['p1', 'p2'].map(id => {
      const before = document.querySelector('[data-hs-pl="' + id + '"] .hs-tag').textContent;
      receivePigRoundPick(id);
      const after = document.querySelector('[data-hs-pl="' + id + '"] .hs-tag').textContent;
      const pig = document.querySelector('.hs-table-pig');
      return {updatedCard: before === 'Thinking...' && after === 'Picked', pigShown: !!pig && getComputedStyle(pig).visibility === 'visible'};
    });
  })()`);
  assert.deepEqual(incomingPicks, Array.from({length: 2}, () => ({updatedCard: true, pigShown: true})));
  assert.equal(await evaluate(`showPigRound('locked', 'pick'); document.querySelector('.hs-mid .hs-pick-status').textContent.includes('Locked in!') && !document.querySelector('[data-hs-bar]')`), true);
  if (width === 320) await call('Emulation.setDeviceMetricsOverride', {width, height: 840, deviceScaleFactor: 1, mobile: true}, sessionId);
  await evaluate("localStorage.setItem('mg_motion', 'full')");
  // Round results with different pick spreads: the pig keeps one of his result moods, sits clear of the pot, and Show standings is offered.
  for (const scenario of ['salute', 'tip', 'slip', 'shrug']) {
    const state = await evaluate(`(async()=>{
      document.documentElement.dataset.motion = 'full';
      showPigRound('${scenario}');
      await new Promise(r => setTimeout(r, 100));
      redrawPigRound();
      const pig = document.querySelector('.hs-table-pig'), pigBox = pig.getBoundingClientRect(), potBox = document.getElementById('hs-pot').getBoundingClientRect();
      const overlap = !(pigBox.right <= potBox.left || potBox.right <= pigBox.left || pigBox.bottom <= potBox.top || potBox.bottom <= pigBox.top);
      const sprite=pig.querySelector('[data-mascot-id=pigresult]');
      return {mood: pig.dataset.mood, drawn: sprite?.style.backgroundImage.includes('highstakes-pig-round-reactions.webp'),
        next: document.getElementById('hs-skip').textContent,
        fits: pigBox.width > 0 && pigBox.left >= -1 && pigBox.right <= innerWidth + 1 && !overlap && potBox.right <= innerWidth};
    })()`);
    assert.equal(state.mood,{salute:'win',tip:'lose',slip:'lose',shrug:'soso'}[scenario],scenario);
    assert.equal(state.drawn,true,'Round result uses the drawn pig');
    assert.deepEqual({next: state.next, fits: state.fits}, {next: 'Show standings', fits: true}, scenario + ' ' + JSON.stringify(state));
    await screenshot(`${scenario}-${width}.png`);
  }
  assert.equal(await evaluate(`showPigRound('salute', 'standings'); !!document.querySelector('.hs-stand') && !document.querySelector('.hs-table-pig')`), true);
  assert.equal(await evaluate(`showPigRound('salute', 'pick'); document.querySelector('.hs-table-pig')?.dataset.mood`), 'idle');
  assert.equal(await evaluate(`showPigRound('salute', 'bet'); !document.querySelector('.hs-table-pig, .hs-pot-total, .hs-pick-status')`), true);
  const finale = await evaluate(`(async()=>{
    document.documentElement.dataset.motion = 'full';
    window.confetti?.reset?.();
    window.confetti = () => {};
    const hideFixtureOverlays = document.createElement('style');
    hideFixtureOverlays.textContent = '.flair-layer, #ach-toast { visibility:hidden!important; }';
    document.head.append(hideFixtureOverlays);
    showHighStakesFinal('win');
    const hero = document.querySelector('.hs-end-hero');
    const pig = hero.querySelector('.hs-finale-pig');
    const stack = hero.querySelector('.hs-finale-stack');
    const chipDrops = [...stack.children].every(chip=>{
      const animations = chip.getAnimations();
      return animations.length === 1 && animations[0].effect.getTiming().iterations === 1;
    });
    const readyButtons = ['hs-exit','hs-again'].every(id => !document.getElementById(id).disabled);
    redrawPigRound();
    const keptHero = document.querySelector('.hs-end-hero') === hero && hero.contains(pig);
    await new Promise(r=>setTimeout(r,1020));
    return {pig: !!pig && pig.getBoundingClientRect().width > 0, chipDrops, readyButtons, keptHero, count: hero.querySelector('.hs-finale-amount span').textContent};
  })()`);
  assert.deepEqual(finale, {pig: true, chipDrops: true, readyButtons: true, keptHero: true, count: '274'});
  await screenshot('final-win-'+width+'.png');
  const tie = await evaluate(`(async()=>{
    showHighStakesFinal('tie');
    const widths = [...document.querySelectorAll('.hs-finale-winner')].map(el=>el.getBoundingClientRect().width);
    return {pig: !!document.querySelector('.hs-finale-pig'), equal: widths.length===2 && Math.abs(widths[0]-widths[1])<1};
  })()`);
  assert.deepEqual(tie, {pig: true, equal: true});
  await new Promise(r=>setTimeout(r,970));
  await screenshot('final-tie-'+width+'.png');
  const cases = await evaluate(`(async()=>{
    localStorage.setItem('mg_motion','reduce');
    document.documentElement.dataset.motion='reduce';
    const results = [];
    for(const outcome of ['out','empty','many','other']) {
      showHighStakesFinal(outcome,false);
      const standings = document.querySelector('.hs-finale-standings');
      const players = [...document.querySelectorAll('.hs-finale-winner')];
      const visible = [...document.querySelectorAll('.hs-finale-winner, .hs-finale-amount, .hs-final-row, .hs-finale-wallet, .hs-finale-actions')].every(node=>{
        const {left,right}=node.getBoundingClientRect(); return left>=-1 && right<=innerWidth+1;
      });
      results.push({pig:!!document.querySelector('.hs-finale-pig'),winners:players.length,rows:standings.querySelectorAll('.hs-final-row').length,
        payout:document.querySelector('.hs-finale-wallet > b').textContent,
        guest:!document.getElementById('hs-again') && !!document.getElementById('hs-exit') && !!document.getElementById('hs-rematch-note'),visible});
    }
    return results;
  })()`);
  assert.deepEqual(cases,[[1,'+6'],[0,'+2'],[10,'+15'],[1,'+8']].map(([winners,payout])=>({pig:true,winners,rows:10,payout,guest:true,visible:true})));
  console.log(`High Stakes at ${width}px: dealing, pot, pick countdown, incoming picks, round results and finale passed.`);
}}).catch(error => { console.error(error); process.exitCode = 1; });
