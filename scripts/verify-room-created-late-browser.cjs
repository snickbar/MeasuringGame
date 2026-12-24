// A room must not exist until the host taps Join Lobby. For every game with a lobby (packed app, www/, fake database):
// no room on the avatar page, Back returns to the rules without a question, the rules picked the second time are the ones used,
// exactly one room (with its host in it) after Join Lobby, none left after Back or Home while it is opening, or when the signal drops.
const { boot, helpers, sleep, tick } = require('./verify-all-modes-browser.cjs');
const CASES = [['Classic Party', 'classic'], ['Team vs Team', 'teamvteam'], ['Team Worlds', 'teamworlds'], ['High/Low Survival', 'hl'], ['High Stakes', 'highstakes'], ['Bluff the Room', 'bluff'], ['Maker Mayhem', 'mayhem'], ['Hat Trick', 'hattrick']];
(async () => {
  const { p, problems, close } = await boot(), h = helpers(p); let bad = 0; const check = (ok, text, more = '') => { if (!ok) bad++; console.log((ok ? 'ok    ' : 'FAIL  ') + text + (ok ? '' : '  ' + more)); };
  const rooms = () => p.evaluate(() => { const r = window.__fakeDB.read('rooms') || {}; return Object.entries(r).map(([code, x]) => ({ code, mode: x.settings?.variant || x.settings?.mode || 'classic', rounds: x.settings?.totalRounds, questions: !!x.teamWorldQuestions, anim: x.settings?.animationReveal, secs: x.settings?.timerSeconds, turns: x.settings?.bluffTurns, hosts: Object.values(x.players || {}).filter(y => y.isHost).length })); });
  const at = () => p.evaluate(() => [...document.querySelectorAll('.screen.active')].map(e => e.id).join()), dialog = () => p.evaluate(() => !!document.querySelector('#exit-confirm-overlay.show'));
  const tapOn = sel => p.locator(sel).click({ timeout: 4000 }), status = () => p.evaluate(() => document.getElementById('name-avatar-status').textContent), clear = () => p.evaluate(() => { for (const k of Object.keys(window.__fakeDB.read('rooms') || {})) window.__fakeDB.put('rooms/' + k, null); });
  const home = async () => { for (let i = 0; i < 6 && !/home-screen/.test(await at()); i++) { await tapOn('#toolbar-home-btn').catch(() => {}); await sleep(500); if (await dialog()) await h.clickSel('#exit-confirm-yes-btn'); await sleep(700); } };
  const toRules = async card => { await h.clickSel('#home-create-btn'); await h.waitFor(() => !!document.querySelector('#party-screen.active'), 'party'); await sleep(600); if (!(await h.clickText(card))) throw Error('no card ' + card); await sleep(900);
    if (card === 'Team Worlds') { await h.clickSel('#tw-world-0'); await sleep(900); }
    await h.clickText('Create new room'); await sleep(900); };
  let first = null;
  try {
    await h.waitFor(() => !!document.querySelector('#home-screen.active'), 'Home', 30000); await sleep(2500); for (let i = 0; i < 6; i++) { await tick(p, h); await sleep(300); }
    for (const [card, mode] of CASES) {
      await toRules(card); const rules = await at();
      // Change something first: it must still be set when Back returns here, and in the room that is finally made.
      const sw = '.screen.active .lobby-opt[data-opt="anim"]:not([hidden])', isOff = () => p.evaluate(sel => document.querySelector(sel)?.getAttribute('aria-checked') === 'false', sw), extra = mode === 'hattrick' ? '[data-ht-seconds="60"]' : mode === 'bluff' ? '[data-bluff-turns="1"]' : '';
      await tapOn(sw); if (extra) await tapOn(extra); await sleep(200);
      const t0 = Date.now(); await h.clickText('Pick Avatar', true); await h.waitFor(() => !!document.querySelector('#name-avatar-screen.active'), card + ' avatar page'); const took = Date.now() - t0; await sleep(1400); // longer than the double-tap guard after a screen change
      check((await rooms()).length === 0, `${card}: no room exists on the avatar page`, JSON.stringify(await rooms()));
      const picked = () => p.evaluate(() => document.querySelector('#avatar-grid .avatar-choice.selected')?.getAttribute('aria-label')), usual = await picked();
      check(first === null || usual === first, `${card}: a new game starts from the default avatar`, `${usual} instead of ${first}`); first = first || usual;
      await p.evaluate(() => [...document.querySelectorAll('#avatar-grid .avatar-choice:not(.selected):not(:disabled):not(.locked)')].slice(3)[0].click()); await sleep(300); const mine = await picked();
      await tapOn('#name-avatar-back-btn'); await sleep(700);
      check(!(await dialog()) && await at() === rules, `${card}: Back goes straight to the rules, no question`, `${await at()} instead of ${rules}, dialog ${await dialog()}`);
      check(await isOff() && (!extra || await p.evaluate(s => document.querySelector(s).getAttribute('aria-pressed') === 'true', extra)), `${card}: the rules are as they were left`);
      let want = null; if (mode === 'classic') { await h.stepTo('setting-rounds', 3); want = 3; }
      await sleep(600); await h.clickText('Pick Avatar', true); await h.waitFor(() => !!document.querySelector('#name-avatar-screen.active'), card + ' avatar page again'); await sleep(1300);
      check((await rooms()).length === 0, `${card}: still none the second time`); check(mine !== usual && await picked() === mine, `${card}: the avatar you picked is still picked`, `${await picked()} instead of ${mine}`);
      await p.evaluate(() => { const b = document.getElementById('join-lobby-btn'); b.click(); b.click(); }); await h.waitFor(() => !!document.querySelector('#lobby-screen.active'), card + ' lobby'); await sleep(500);
      const r = await rooms(); check(r.length === 1 && r[0].hosts === 1 && r[0].mode === mode && (mode !== 'teamworlds' || r[0].questions) && (want === null || r[0].rounds === want) && r[0].anim === false && (mode !== 'hattrick' || r[0].secs === 60) && (mode !== 'bluff' || r[0].turns === 1), `${card}: Join Lobby makes exactly one room, right mode and rules, host inside (avatar page opened in ${took} ms)`, JSON.stringify(r));
      check((await p.evaluate(() => document.getElementById('lobby-screen').innerText)).includes(r[0]?.code || '????'), `${card}: the lobby shows its code`);
      if (mode === 'classic') { // the host who steps back out of an open lobby keeps the room, and is still asked before closing it
        await tapOn('#lobby-back-btn'); await sleep(600); if (await dialog()) await h.clickSel('#exit-confirm-yes-btn'); await sleep(1400); check((await rooms()).length === 1 && /name-avatar/.test(await at()), 'Back from an open lobby keeps the room', await at());
        await tapOn('#name-avatar-back-btn'); await sleep(500); check(await dialog(), 'closing an open room still asks first'); await h.clickSel('#exit-confirm-yes-btn'); await sleep(900); check((await rooms()).length === 0, 'and closes it');
      }
      await home(); await clear(); await sleep(300);
    }
    // A slow signal: Back, then Home, while the room is opening.
    for (const [how, sel] of [['Back', '#name-avatar-back-btn'], ['Home', '#toolbar-home-btn']]) {
      await toRules('High Stakes'); await h.clickText('Pick Avatar', true); await sleep(1500); await p.evaluate(() => { window.__txGate = q => /^rooms\//.test(q) ? new Promise(r => setTimeout(r, 1500)) : null; });
      await h.clickSel('#join-lobby-btn'); await sleep(400); check(/Opening/.test(await status()), `${how}: the page says the lobby is opening`, await status()); await tapOn(sel); await sleep(7500);
      check((await rooms()).length === 0 && !/lobby|name-avatar/.test(await at()), `${how} while it is opening leaves no room and no surprise lobby`, `${await at()} ${JSON.stringify(await rooms())}`); await p.evaluate(() => { window.__txGate = null; }); await home(); await clear();
    }
    // No signal: a clear message, no leftover, and the next tap works.
    await toRules('High Stakes'); await h.clickText('Pick Avatar', true); await sleep(1500); await p.evaluate(() => { window.__txGate = q => { if (/^rooms\//.test(q)) throw Error('offline'); }; }); await h.clickSel('#join-lobby-btn'); await sleep(5500); // the fake sign-in takes 4 s
    check(/couldn|signal|connection/i.test(await status()) && await p.evaluate(() => !document.getElementById('join-lobby-btn').disabled), 'No signal: says so and the button can be tapped again', await status());
    await p.evaluate(() => { let k = 0; window.__txGate = q => { if (/^rooms\//.test(q) && ++k === 2) throw Error('offline'); }; }); await h.clickSel('#join-lobby-btn'); await sleep(5500);
    check((await rooms()).length === 0 && /name-avatar/.test(await at()), 'Signal lost between making the room and sitting down: the empty room is taken away', JSON.stringify(await rooms()));
    await p.evaluate(() => { window.__txGate = null; }); await h.clickSel('#join-lobby-btn'); await sleep(6000); check(/lobby/.test(await at()) && (await rooms()).length === 1, 'the next tap opens a lobby', await at());
  } catch (e) { check(false, 'the test ran to the end', e.message + ' on ' + await at()); await p.screenshot({ path: '/tmp/late.png' }); }
  const real = problems.filter(x => !/offline/.test(x)); check(!real.length, 'no page or console errors', real.join(' | ')); await close(); console.log(bad ? bad + ' failed' : 'All room checks passed'); process.exitCode = bad ? 1 : 0;
})();
