// Short windows (split screen on a phone, tablet or foldable, small desktop windows): in every solo mode with a keypad, the question,
// all 12 keys, the power-ups and Lock it in must be on screen and tappable. Party modes: SMOKE_SIZE=411x400 node scripts/verify-all-modes-browser.cjs
const { boot, helpers, sleep, tick, untappable } = require('./verify-all-modes-browser.cjs');
const SIZES = (process.env.SIZES || '411x400,800x360,360x380,673x560').split(',').map(s => s.split('x').map(Number));
const solo = card => async (p, h) => {
  await h.clickSel('#home-solo-btn'); await sleep(1500);
  for (let i = 0; i < 4 && await p.evaluate(() => !!document.querySelector('#solo-screen.active')); i++) { await h.clickText(card); await h.waitFor(() => !document.querySelector('#solo-screen.active'), card, 4000).catch(() => {}); }
};
const MODES = {
  quick: solo('Quick Game'), worlds: solo('Worlds'), daily: solo('Daily Challenge'), monthly: solo('Monthly Challenge'), survival: solo('Survival'),
};
(async () => {
  let failed = 0;
  for (const name of (process.env.MODES || Object.keys(MODES).join(',')).split(',')) {
    const { p, problems, close } = await boot(), h = helpers(p); await p.setViewportSize({ width: 390, height: 800 });
    try {
      await h.waitFor(() => !!document.querySelector('#home-screen.active'), 'Home', 30000); await sleep(2500); for (let i = 0; i < 5; i++) { await tick(p, h); await sleep(300); }
      await MODES[name](p, h); if (name === 'quick') await h.stepTo('setting-timer', 120);
      for (let i = 0; i < 40 && await untappable(p) === null; i++) { // through the slideshow and menus to the first question
        let hit = false; for (const t of ['Skip', 'Got it', 'Start Game', 'Start', 'Continue', 'Resume', 'Play', 'Level 1', 'Tiny Things']) if (!hit) hit = await h.clickText(t, ['Play', 'Start'].includes(t));
        if (!hit) await p.evaluate(() => { const e = [...document.querySelectorAll('[data-mo-level],[id^="wl-level-"]')].find(e => e.offsetParent); e && e.click(); });
        await sleep(900);
      }
      for (const [w, hh] of SIZES) {
        await p.setViewportSize({ width: w, height: hh }); await sleep(1600);
        const bad = await untappable(p), q = await p.evaluate(() => { // the question itself: on screen and not covered by the keypad
          const e = document.getElementById('question-prompt'), r = e && e.getBoundingClientRect(); return !!r && r.width > 60 && r.height > 40 && r.top >= 0 && r.bottom <= innerHeight && !!document.getElementById('question-prompt-text').textContent.trim(); });
        const pu = await p.evaluate(() => [...document.querySelectorAll('.pu-button')].filter(e => e.getClientRects().length).filter(e => { const r = e.getBoundingClientRect(); return ![.2, .8].every(f => { const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * f); return t && (e.contains(t) || t.closest('#reactions-panel,.reaction-bubble')); }); }).map(e => e.dataset.powerup).join(' '));
        const ok = bad === '' && q && !pu; if (!ok) failed++;
        await p.screenshot({ path: require('path').join(__dirname, '..', 'output', `short-${name}-${w}x${hh}.png`) });
        console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${w}x${hh}${bad === null ? ' no keypad on screen' : bad ? ' out of reach: ' + bad : ''}${q ? '' : ' question not fully visible'}${pu ? ' power-ups covered: ' + pu : ''}`);
      }
      if (problems.length) { failed++; console.log('FAIL ' + name + ' errors: ' + problems.join(' | ')); }
    } catch (e) { failed++; console.log('FAIL ' + name + ' ' + e.message); } finally { await close(); }
  }
  console.log(failed ? failed + ' failed' : 'Short windows passed: question, all 12 keys and Lock it in stay reachable.'); process.exitCode = failed ? 1 : 0;
})();
