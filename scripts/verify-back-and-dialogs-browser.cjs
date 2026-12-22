// Android Back on every menu screen and pop-up (and ignored during a round), Escape on the in-page cards, and what a screen reader is told.
// Runs the packed app with the in-memory database (no live reads or writes).
const { boot, helpers, sleep, tick } = require('./verify-all-modes-browser.cjs');
(async () => {
  const { p, problems, close } = await boot(), h = helpers(p); let failed = 0;
  const check = (ok, label, extra = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${ok ? '' : '  ' + extra}`); };
  const top = () => p.evaluate(() => {
    const pop = [...document.querySelectorAll('dialog[open],#exit-confirm-overlay.show,#preset-save-overlay.show,#paused-overlay.active,#avatar-zoom-overlay,#cosm-pv-overlay,.sm-pick-ov,#item-popup,#toolbar-menu:not([hidden]),#fake-purchase-overlay')].map(e => e.id || e.className.split(' ').pop());
    return pop.length ? pop.join('+') : (document.querySelector('.screen.active,#hud.active') || {}).id; });
  const back = async () => { await p.evaluate(() => history.back()); await sleep(900); return top(); };
  const home = async () => { for (let i = 0; i < 8 && await top() !== 'home-screen'; i++) { await back(); if (await top() === 'exit-confirm-overlay') await h.clickSel('#exit-confirm-yes-btn'); await sleep(300); } };
  const open = async (clicks, want) => { for (const c of clicks) { await sleep(900); const hit = c.startsWith('#') || c.startsWith('.') || c.startsWith('[') ? await h.clickSel(c) : await h.clickText(c); if (!hit) throw Error('nothing to tap: ' + c); }
    await h.waitFor(w => { const e = document.querySelector(w); return e && e.getClientRects().length; }, want, 6000, want); await sleep(500); };
  const walk = async (label, clicks, want, expected) => { // expected: what each Back press should leave showing
    try { await open(clicks, want); const seen = []; for (let i = 0; i < expected.length; i++) seen.push(await back());
      check(JSON.stringify(seen) === JSON.stringify(expected), `Back: ${label} -> ${expected.join(' -> ')}`, 'got ' + seen.join(' -> ')); }
    catch (e) { check(false, 'Back: ' + label, e.message); } await home(); };
  try {
    await h.waitFor(() => !!document.querySelector('#home-screen.active'), 'Home', 30000); await sleep(2500); for (let i = 0; i < 6; i++) { await tick(p, h); await sleep(300); }
    const S = '#home-solo-btn', P = '#home-create-btn', H = 'home-screen';
    await walk('Style', ['#toolbar-cosmetics-btn'], '#gacha-screen.active', [H]);
    await walk('Shop', ['#toolbar-coin-box'], '#gacha-screen.active', [H]);
    await walk('Stats', ['#toolbar-awards-btn'], '#career-screen.active', [H]);
    await walk('Settings', ['#toolbar-settings-btn'], '#settings-screen.active', [H]);
    await walk('Menu pop-up', ['#toolbar-menu-btn'], '#toolbar-menu:not([hidden])', [H]);
    await walk('Avatar card in Style', ['#toolbar-cosmetics-btn', '.collection-tile'], '#avatar-zoom-overlay', ['gacha-screen', H]);
    await walk('Mode picker in Stats', ['#toolbar-awards-btn', '[data-stats-pick]'], '.sm-pick-ov', ['career-screen', H]);
    await walk('Avatar picker in Settings', ['#toolbar-settings-btn', '#settings-avatar-big'], '#settings-avatar-picker[open]', ['settings-screen', H]);
    await walk('Solo menu', [S], '#solo-screen.active', [H]);
    await walk('Party menu', [P], '#party-screen.active', [H]);
    for (const m of ['Classic Party', 'Bluff the Room', 'High/Low Survival']) await walk(m + ' page', [P, m], '#teamvteam-screen.active', ['party-screen', H]);
    await walk('Worlds with its slideshow', [S, 'Worlds'], '#mode-tutorial[open]', ['worlds-screen', 'solo-screen', H]);
    await walk('Survival with its slideshow', [S, 'Survival'], '#mode-tutorial[open]', ['survival-screen', 'solo-screen', H]);
    await walk('Join', ['#home-join-btn'], '#join-screen.active', [H]);

    // The three in-page cards: named dialogs, focus inside, Escape = Back.
    const dlg = sel => p.evaluate(sel => { const o = document.querySelector(sel), d = o.matches('[role=dialog]') ? o : o.querySelector('[role=dialog]'), l = d && document.getElementById(d.getAttribute('aria-labelledby'));
      return { modal: d && d.getAttribute('aria-modal'), name: l && l.textContent.trim(), focus: !!d && d.contains(document.activeElement) }; }, sel);
    const card = async (label, sel) => { const d = await dlg(sel); check(d.modal === 'true' && !!d.name && d.focus, `${label} is a named modal dialog with focus inside`, JSON.stringify(d)); };
    await open([P, 'Classic Party', 'Create new room', '#create-room-btn'], '#name-avatar-screen.active');
    const names = await p.evaluate(() => [...document.querySelectorAll('#avatar-grid .avatar-choice')].map(b => b.getAttribute('aria-label')));
    check(names.length > 20 && names.every(n => n && n !== 'Avatar') && new Set(names).size === names.length, 'Every avatar button has its own name', names.slice(0, 5).join(', '));
    await open(['#join-lobby-btn'], '#lobby-screen.active'); await h.clickText('+ Add bot'); await sleep(600);
    await open(['#lobby-back-btn'], '#exit-confirm-overlay.show'); await card('Leave the lobby', '#exit-confirm-overlay');
    await p.keyboard.press('Escape'); await sleep(500); check(await top() === 'lobby-screen', 'Escape closes the leave question and stays in the lobby', await top());
    await h.clickText('Start Game'); await sleep(900); if (await top() === 'exit-confirm-overlay') await h.clickSel('#exit-confirm-yes-btn');
    for (let i = 0; i < 30 && !(await p.evaluate(() => [...document.querySelectorAll('.num-btn')].some(b => b.getClientRects().length))); i++) { await h.clickText('Skip'); await sleep(500); }
    await open(['#pause-btn'], '#paused-overlay.active'); await card('Pause', '#paused-overlay');
    await back(); check(await top() === 'paused-overlay', 'Back is ignored on the pause card', await top());
    await h.clickSel('#paused-resume-btn'); await sleep(900);
    await back(); check(await top() === 'hud', 'Back is ignored during a round', await top());
    await h.clickSel('#exit-btn'); await sleep(700); check(await top() === 'exit-confirm-overlay', 'Exit still asks about leaving', await top());
    await back(); check(await top() === 'hud', 'Back closes that question and stays in the game', await top());
    await h.clickSel('#exit-btn'); await sleep(700); await h.clickSel('#exit-confirm-yes-btn'); await sleep(2500); await h.clickText('Back to home'); await home();

    // Preset save card (Settings > presets), opened through its own screen, on a freshly opened app (leaving a game is still settling for a moment).
    await p.reload({ waitUntil: 'domcontentloaded' }); await h.waitFor(() => !!document.querySelector('#home-screen.active'), 'Home again', 30000); await sleep(2500); for (let i = 0; i < 6; i++) { await tick(p, h); await sleep(300); }
    await p.evaluate(() => { document.querySelectorAll('.screen.active').forEach(e => e.classList.remove('active')); document.getElementById('preset-settings-screen').classList.add('active'); });
    await sleep(300); const saved = await p.evaluate(() => { const b = document.querySelector('.preset-slot-action-btn[data-action=save]'); if (b) b.click(); return !!b; });
    if (saved) { await sleep(400); await card('Save preset', '#preset-save-overlay'); await p.keyboard.press('Escape'); await sleep(500); check(await top() === 'preset-settings-screen', 'Escape closes the save-preset card only', await top()); }
    else check(false, 'Save preset button found');
    const num = await p.evaluate(() => ['setting-rounds', 'setting-timer', 'setting-bot-count'].map(i => document.getElementById(i).getAttribute('aria-label')));
    check(num.every(Boolean), 'Rounds, Timer and Bots boxes are labelled', String(num));
    const java = require('fs').readFileSync(require('path').join(__dirname, '..', 'android/app/src/main/java/com/vazostudios/sizeemup/MainActivity.java'), 'utf8');
    check(!/OnBackPressedCallback/.test(java), 'The Android app does not swallow Back before the game sees it');
    check(!problems.length, 'No page or console errors', problems.join(' | '));
    // Inside the Android app Back arrives as the App plugin's "backButton" event: reopen with a stand-in plugin and fire it.
    await p.addInitScript(() => { window.__native = {}; const none = () => Promise.resolve({});
      const App = { addListener: (n, f) => { window.__native[n] = f; return Promise.resolve({ remove: none }); }, getLaunchUrl: () => Promise.resolve(null), getInfo: none, getState: none };
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { App } }; });
    await p.reload({ waitUntil: 'domcontentloaded' }); await h.waitFor(() => !!document.querySelector('#home-screen.active') && !!window.__native.backButton, 'the backButton listener', 30000); await sleep(5000);
    for (let i = 0; i < 3 && await top() === 'account-choice'; i++) { await h.clickSel('#ac-guest-btn'); await sleep(500); } for (let i = 0; i < 6; i++) { await tick(p, h); await sleep(300); }
    await open(['#home-create-btn', 'Classic Party'], '#teamvteam-screen.active'); const seen = [];
    for (let i = 0; i < 3; i++) { await p.evaluate(() => window.__native.backButton({ canGoBack: true })); await sleep(900); seen.push(await top()); }
    check(seen.join() === 'party-screen,home-screen,home-screen', 'The Android app\'s Back message goes back one screen at a time and stops at Home', seen.join());
  } catch (e) { failed++; console.log('FAIL stopped: ' + e.message + ' at ' + await top()); } finally { await close(); }
  console.log(failed ? failed + ' failed' : 'Back, Escape and dialog checks passed.'); process.exitCode = failed ? 1 : 0;
})();
