// Plays whole Hat Trick games in the packed app (www/) with bots and an in-memory database, on several phone sizes and room sizes.
// Checks every stage: nothing under the top or bottom bar, no page scroll, no overlapping cards, readable numbers, the star sums, the podium, no errors.
// Usage: node scripts/verify-hat-trick-browser.cjs            (the standard set)
//        CASE=390x780:2:anim SHOTS=/tmp/s node scripts/verify-hat-trick-browser.cjs   (one case: size:bots:anim|plain; SHOTS saves pictures)
const { spawnSync } = require('child_process');
const CASES = ['390x780:1:anim', '360x640:3:plain', '320x650:9:plain', '412x915:7:plain'];
if (!process.env.CASE) {
  let bad = 0;
  for (const c of CASES) { const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, CASE: c, SMOKE_SIZE: c.split(':')[0] }, stdio: 'inherit' }); if (r.status) bad++; }
  console.log(bad ? `${bad} of ${CASES.length} Hat Trick games failed` : `All ${CASES.length} Hat Trick games passed`); process.exit(bad ? 1 : 0);
}
const [size, botsText, look] = process.env.CASE.split(':'), bots = +botsText; process.env.SMOKE_SIZE = size;
const { boot, helpers, sleep, tick } = require('./verify-all-modes-browser.cjs');
const out = process.env.SHOTS;
(async () => {
  const { p, problems, close } = await boot(), h = helpers(p), fails = new Set(), seen = new Set(); let n = 0, encore = false, summary = null;
  const shot = async label => { if (out) await p.screenshot({ path: `${out}/${size}-${bots}-${String(n++).padStart(3, '0')}-${label}.png` }); };
  const check = label => p.evaluate(label => {
    const bad = [], q = s => [...document.querySelectorAll('#hattrick-screen ' + s)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'), box = e => e.getBoundingClientRect();
    const top = box(document.getElementById('hud-sub-toolbar')).bottom, low = box(document.getElementById('bottom-toolbar')).top || innerHeight;
    for (const e of q('.ht-q,.ht-res,.ht-pl,.ht-op,.ht-row,.ht-go,.ht-say,.ht-anim,.ht-mini,.ht-clock')) { const r = box(e), name = e.className.split(' ')[0]; if (r.height < 2) continue; if (r.top < top - 3) bad.push(`${name} under the top bar by ${Math.round(top - r.top)}`); if (r.bottom > low + 1) bad.push(`${name} under the bottom bar by ${Math.round(r.bottom - low)}`); if ((r.left < -2 || r.right > innerWidth + 2) && !e.getAnimations().some(a => a.playState === 'running')) bad.push(`${name} off the side`); }
    if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('page is wider than the phone');
    if (scrollY > 1 || document.documentElement.scrollHeight > innerHeight + 2) bad.push('page scrolls by ' + (document.documentElement.scrollHeight - innerHeight));
    const cards = q('.ht-pl'); cards.forEach((a, i) => cards.slice(i + 1).forEach(b => { const x = box(a), y = box(b); if (x.left < y.right - 2 && y.left < x.right - 2 && x.top < y.bottom - 2 && y.top < x.bottom - 2) bad.push('player cards overlap'); }));
    for (const b of q('.ht-op>b')) if (parseFloat(getComputedStyle(b).fontSize) < 16) bad.push('answer number too small: ' + getComputedStyle(b).fontSize);
    for (const b of q('.ht-go')) if (box(b).height < 44) bad.push('button shorter than 44');
    for (const b of q('.ht-op')) if (b.offsetHeight < 34) bad.push('answer shorter than 34');
    return bad.map(t => label + ': ' + t);
  }, label);
  try {
    await h.waitFor(() => !!document.querySelector('#home-screen.active'), 'Home', 30000); await sleep(2500); for (let i = 0; i < 6; i++) { await tick(p, h); await sleep(300); }
    await h.clickSel('#home-create-btn'); await h.waitFor(() => !!document.querySelector('#party-screen.active'), 'party'); await sleep(700);
    await h.clickText('Hat Trick'); await sleep(900); await h.clickText('Create new room'); await sleep(900);
    for (const o of ['tour', ...(look === 'plain' ? ['anim'] : [])]) { const b = await p.$(`#teamvteam-content [data-opt="${o}"][aria-checked=true], #teamvteam-content [data-opt="${o}"][aria-pressed=true]`); if (b) await b.click(); else fails.add('no switch for ' + o); }
    await sleep(1200); await h.clickText('Pick Avatar', true); await sleep(1500);
    for (let i = 0; i < 8 && !(await p.evaluate(() => !!document.querySelector('#lobby-screen.active'))); i++) { await h.clickSel('#join-lobby-btn'); await sleep(1500); }
    for (let i = 0; i < bots; i++) { await h.clickText('+ Add bot'); await sleep(450); }
    await h.clickText('All High'); await sleep(400);
    for (let i = 0; i < 5 && !(await p.evaluate(() => !!document.querySelector('#hattrick-screen.active'))); i++) { await h.clickText('Start Game'); await sleep(900); await h.clickText('Start game', true); await sleep(900); }
    // Flicker guard: the buttons and the board may only be rebuilt when something changes, and the full-window curtain must not ride on a moving screen.
    await p.evaluate(() => { window.__rebuilt = 0; new MutationObserver(l => l.forEach(m => { if (m.addedNodes.length && m.target.classList?.contains('ht-acts')) window.__rebuilt++; })).observe(document.getElementById('hattrick-content'), { subtree: true, childList: true }); });
    if (await p.evaluate(() => getComputedStyle(document.getElementById('hattrick-screen')).animationName) !== 'none') fails.add('the screen has an entrance animation again: its fixed curtain and stage will jump');
    const t0 = Date.now(), limit = +(process.env.LIMIT || 560) * 1000; let last = '', done = '';
    while (Date.now() - t0 < limit) {
      const s = await p.evaluate(() => { const e = document.querySelector('#hattrick-screen'), on = e?.classList.contains('active'); return { stage: on ? e.dataset.htStage : '', round: document.querySelector('#hud-round-label .round-text')?.textContent || '', final: !!document.querySelector('#final-screen.active'), tight: e?.querySelector('.ht')?.dataset.tight, error: e?.querySelector('.ht-error')?.textContent }; });
      if (s.final) break;
      if (s.error) fails.add('message on screen: ' + s.error);
      const k = s.stage + s.round;
      if (k !== last) { last = k; done = ''; seen.add(s.stage); if (/Encore/.test(s.round)) encore = true; await sleep(s.stage === 'question' ? (/Encore/.test(s.round) ? 2600 : 1100) : s.stage === 'reveal' ? 3000 : 1500); await shot(k.replace(/\W+/g, '_')); (await check(s.stage + ' (tight ' + s.tight + ')')).forEach(x => fails.add(x)); continue; }
      if (s.stage === 'animation' && done !== k) { done = k; await sleep(+(process.env.WATCH || 2500)); await shot('measuring'); await h.clickText('Skip', true); }
      if (s.stage === 'question') { if (await h.clickSel('.ht-opts:not(:has([aria-pressed=true])) .ht-op:not(:disabled)')) { await sleep(150); (await check('picked')).forEach(x => fails.add(x)); } await h.clickText('Lock it in', true); }
      if (s.stage === 'choose' && await p.$('[data-ht-choose]')) { if (done !== k) { done = k; await sleep(500); await shot('choose'); } await h.clickSel(Math.random() < .65 ? '[data-ht-choose=keep]' : '[data-ht-choose=tuck]'); await sleep(1700); await shot('chosen'); }
      if (s.stage === 'settled') { await sleep(2200); await shot('settled'); (await check('settled')).forEach(x => fails.add(x)); summary = await p.evaluate(() => [...document.querySelectorAll('.ht-row')].map(r => [r.querySelector('.ht-rn b').textContent, +r.querySelector('.ht-s').textContent])); await h.clickSel('[data-ht-next]:not(:disabled)'); }
      await sleep(180);
    }
    if (!(await p.evaluate(() => !!document.querySelector('#final-screen.active')))) fails.add('never reached the podium, last stage: ' + last);
    else { await sleep(6500); await shot('podium'); const text = await p.evaluate(() => document.querySelector('#final-screen').innerText + (document.querySelector('#final-screen [data-unit=stars]') ? ' stars' : '')); if (!/star/i.test(text)) fails.add('podium does not count stars'); const best = Math.max(...(summary || [[0, 0]]).map(r => r[1])); if (!new RegExp(`\\b${best}\\b`).test(text)) fails.add(`podium is missing the winning ${best} stars`); if (bots > 1 && !(await p.$('.pd-m-hatpig canvas'))) fails.add('no magician pig on the podium'); }
    const rebuilt = await p.evaluate(() => window.__rebuilt); if (rebuilt > 110) fails.add(`buttons rebuilt ${rebuilt} times in one game (flicker, and lost taps)`);
    if (!encore) fails.add('no Encore'); if (look === 'anim' && !seen.has('animation')) fails.add('no measuring animation'); if (look === 'plain' && seen.has('animation')) fails.add('measuring animation played although it was off');
  } catch (e) { fails.add(e.message); await shot('error'); }
  problems.forEach(x => fails.add(x)); await close();
  console.log(`${fails.size ? 'FAIL' : 'PASS'} Hat Trick ${size}, ${bots + 1} players, animation ${look === 'anim' ? 'on' : 'off'}`); for (const f of fails) console.log('   - ' + f);
  process.exitCode = fails.size ? 1 : 0;
})();
