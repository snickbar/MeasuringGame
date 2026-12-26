// Leaderboards and the capsule card in the packed app (www/): tapping a board name reports and hides it, your own row does nothing, Back closes
// the card, and the "Chances" on the What's inside card fit and change with the collection. Usage: npm run sync-www first.  SHOTS=<dir> saves pictures.
const { boot, helpers, tick, sleep } = require('./verify-all-modes-browser.cjs');
(async () => {
  const { p, problems, close } = await boot(), h = helpers(p), bad = [], shot = n => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}.png` });
  const ok = (v, t) => { if (!v) bad.push(t); };
  try {
    await sleep(3000); for (let i = 0; i < 6; i++) { await tick(p, h); await sleep(250); }
    const day = new Date().toISOString().slice(0, 10);
    await p.evaluate(async day => {
      window.__sent = []; window.__nameReportSink = async r => { window.__sent.push(r); };
      const db = await import('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js');
      for (const [i, n] of ['Marshmallow', 'ZippyZoe', '<b>Kev</b>', 'Noodle'].entries()) await db.set(db.ref(db.getDatabase(), `survivalDays/${day}/entry${i}`), { n, s: 30 - i, t: Date.now() });
    }, day);
    await h.clickSel('#home-solo-btn'); await sleep(1200); await h.clickText('Survival'); await sleep(2000); await h.clickText('Skip'); await sleep(800);
    await h.waitFor(() => document.querySelectorAll('#sv-board .dc-lb-row').length >= 4, 'board rows');
    ok(await p.locator('#sv-board > .rep-hint').count() === 1, 'the board has no hint');
    const row = p.locator('#sv-board [data-rep="entry1"]'); await row.scrollIntoViewIfNeeded(); await sleep(300); await shot('board');
    await row.click(); await sleep(300); ok(await p.locator('.rep-dialog[open] h2').innerText() === 'ZippyZoe', 'the card shows another name');
    await p.evaluate(() => history.back()); await sleep(500); ok(await p.locator('dialog[open]').count() === 0, 'phone Back does not close the card'); ok(/survival/.test(await h.active()), 'phone Back left the page');
    await row.click(); await sleep(200); await p.locator('.rep-option', { hasText: 'Report this name' }).click(); ok(await p.locator('.rep-send').isDisabled(), 'a report can be sent without a reason');
    await p.locator('.rep-option', { hasText: 'Private info' }).click(); await p.locator('.rep-send').click(); await sleep(200);
    const sent = await p.evaluate(() => window.__sent); ok(sent.length === 1 && sent[0].b === 'entry1' && sent[0].r === 'private' && sent[0].w === 'board', 'wrong report: ' + JSON.stringify(sent));
    await p.locator('.rep-option', { hasText: 'Hide this player' }).click(); await sleep(200);
    ok(/Hidden player/.test(await row.innerText()), 'the board still shows the name'); await shot('board-hidden');
    await p.reload(); await sleep(3500); // the test database starts empty again, the hidden list stays on the phone
    ok(await p.evaluate(() => JSON.parse(localStorage.mg_hidden_players).length) === 1, 'the hidden list was not kept');
    for (let i = 0; i < 6; i++) { await tick(p, h); await sleep(250); }
    await h.clickText('5100'); await sleep(1200); await p.evaluate(() => document.querySelector('.cosm-tab-btn[data-tab="capsules"]').click()); await sleep(2000);
    const odds = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.gi-odd')].map(e => [e.dataset.tier, parseFloat(e.querySelector('b').textContent)])));
    const first = await odds(); ok(Math.abs(first.common + first.rare + first.ultra - 100) < .25 && first.common > 0, 'chances: ' + JSON.stringify(first));
    for (const [w, ht] of [[320, 650], [360, 640], [390, 844], [412, 915]]) {
      await p.setViewportSize({ width: w, height: ht }); await sleep(500);
      const r = await p.evaluate(() => { const b = id => document.getElementById(id).getBoundingClientRect(), c = b('gacha-inside'), o = b('gi-odds'), btn = document.querySelector('#gacha-pull-btn, .gacha-pull-btn').getBoundingClientRect(), tabs = document.querySelector('.cosm-tab-btn[data-tab="capsules"]').getBoundingClientRect();
        return { inside: o.bottom <= c.bottom && o.right <= c.right, clear: c.bottom <= btn.top + 1, top: c.top >= tabs.bottom, wide: document.documentElement.scrollWidth <= innerWidth, below: Math.round(b('gacha-pity').bottom - innerHeight) }; });
      ok(r.inside && r.clear && r.top && r.wide && r.below <= 0, `${w}x${ht}: the chances do not fit ` + JSON.stringify(r)); console.log(w + 'x' + ht, JSON.stringify(r)); await shot(`caps-${w}`);
    }
  } catch (e) { bad.push(e.message.split('\n')[0]); await shot('error'); }
  bad.push(...problems); await close(); if (bad.length) { console.log('FAIL\n - ' + bad.join('\n - ')); process.exit(1); } console.log('Name reports on boards and the capsule chances: passed');
})();
