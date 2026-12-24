// All-modes smoke test: boots the packed app (www/) with an in-memory database (no live reads or writes,
// every outside request blocked) and plays one game of each main mode from Home and back:
// Classic Party (bots), Quick Game, High/Low Survival, High Stakes, Hat Trick, Bluff the Room and Maker Mayhem.
// Fails on any page error, console error, failed or 404 local request, a stuck phase, or not landing on Home.
// Usage: node scripts/verify-all-modes-browser.cjs            (all modes)
//        MODES=quick,bluff node scripts/verify-all-modes-browser.cjs
//        SMOKE_VERBOSE=1 ...                                  (log every step)
//        SMOKE_SIZE=411x400 ...                               (another window size; also checks that every keypad key and Lock it in can be tapped)
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), www = path.join(root, 'www');
const VERBOSE = process.env.SMOKE_VERBOSE === '1';
const SIZE = (process.env.SMOKE_SIZE || '390x844').split('x').map(Number);

// Reuse the in-memory Firebase stand-ins from the game-polish test (seeded veteran profile: every mode unlocked).
const polish = fs.readFileSync(path.join(__dirname, 'verify-game-polish-browser.cjs'), 'utf8');
const sb = {}; vm.runInNewContext(polish.slice(polish.indexOf('const dbStub='), polish.indexOf('const injected=')) + ';globalThis.parts={dbStub,authStub};', sb);
const { dbStub, authStub } = sb.parts;

const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webm': 'video/webm', '.mp4': 'video/mp4' };

async function boot() {
  if (!fs.existsSync(path.join(www, 'index.html'))) throw Error('www/ is missing: run npm run sync-www first');
  const srv = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html';
    const f = path.resolve(www, '.' + u);
    if (!f.startsWith(www)) { r.statusCode = 403; return r.end(); }
    fs.readFile(f, (err, data) => { if (err) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream'); r.end(data); });
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: SIZE[0], height: SIZE[1] }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app\.js/, r => r.fulfill({ contentType: 'text/javascript', body: 'export const initializeApp=()=>({});' }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-database\.js/, r => r.fulfill({ contentType: 'text/javascript', body: dbStub }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-auth\.js/, r => r.fulfill({ contentType: 'text/javascript', body: authStub }));
  const blocked = [];
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)(?!www\.gstatic\.com\/firebasejs)/, r => { blocked.push(r.request().url()); r.abort(); });
  // A returning player: a saved name, so the name step is a tap, not typing.
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('mg_name')) localStorage.setItem('mg_name', 'Tester'); } catch (e) {} });
  const p = await ctx.newPage();
  const problems = [];
  p.on('pageerror', e => problems.push('page error: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') problems.push('console error: ' + m.text().slice(0, 300)); });
  p.on('response', r => { if (r.url().startsWith(origin) && r.status() >= 400) problems.push(r.status() + ' ' + r.url().slice(origin.length)); });
  p.on('requestfailed', r => { const u = r.url(); if (u.startsWith(origin) && !/ERR_ABORTED/.test(r.failure()?.errorText || '')) problems.push('request failed: ' + u.slice(origin.length) + ' ' + r.failure()?.errorText); });
  await p.goto(origin + '/?noframe', { waitUntil: 'domcontentloaded' });
  return { p, problems, blocked, close: async () => { await browser.close(); srv.close(); } };
}

// ---- small page helpers ----
const sleep = ms => new Promise(r => setTimeout(r, ms));
function helpers(p) {
  const active = () => p.evaluate(() => [...document.querySelectorAll('[id$="-screen"].active, [id$="-overlay"].active')].map(e => e.id).join(','));
  const buttons = () => p.evaluate(() => [...document.querySelectorAll('button,[role=button]')]
    .filter(b => b.offsetParent && b.getBoundingClientRect().width > 0 && !b.disabled)
    .map(b => (b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ')).filter(t => t.length > 1));
  // Real taps (pointer events), like a player: several buttons act on pointer-down, not on a synthetic click().
  const tap = async handle => { const el = handle.asElement(); if (!el) return false; await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 1500 }).catch(async () => { await el.evaluate(b => b.click()); }); return true; };
  const clickText = async (t, exact = false) => tap(await p.evaluateHandle(([t, exact]) => [...document.querySelectorAll('button,[role=button]')].find(b => {
    if (!b.offsetParent || b.disabled || !b.getBoundingClientRect().width) return false;
    for (let a = b; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (+cs.opacity === 0 || cs.visibility === 'hidden' || cs.pointerEvents === 'none') return false; }
    const r = b.getBoundingClientRect(), my = r.top + r.height / 2; if (my > 0 && my < innerHeight) { // (off screen: the tap scrolls to it first)
      const top = document.elementFromPoint(Math.max(0, Math.min(innerWidth - 1, r.left + r.width / 2)), r.top + r.height / 2); if (!top || !(top === b || b.contains(top))) return false; }
    const s = (b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' '); return exact ? s === t : s.startsWith(t);
  }) || null, [t, exact]));
  const clickSel = async sel => tap(await p.evaluateHandle(sel => [...document.querySelectorAll(sel)].find(b => b.offsetParent && !b.disabled) || null, sel));
  const waitFor = async (fn, label, ms = 20000, arg) => { const end = Date.now() + ms; while (Date.now() < end) { if (await p.evaluate(fn, arg).catch(() => false)) return; await sleep(150); } throw Error('Timed out: ' + label); };
  // Tap a setup stepper (- / +) until its number reads `target` (or it stops moving).
  const stepTo = async (id, target) => {
    for (let i = 0; i < 40; i++) {
      const v = await p.evaluate(id => { const e = document.getElementById(id); return e && e.offsetParent ? +e.value : null; }, id);
      if (v === null || v === target) return v;
      if (!(await p.evaluate(sel => { const b = document.querySelector(sel); if (!b || b.disabled) return false; b.click(); return true; }, `.stepper-btn.${v > target ? 'minus' : 'plus'}[data-for="${id}"]`))) return v;
      const after = await p.evaluate(id => +document.getElementById(id).value, id); if (after === v) return v;
    }
  };
  return { active, buttons, clickText, clickSel, waitFor, tap, stepTo };
}

// ---- auto-player ----
// One tick: look at what a player sees and press what they would. Returns a short label of what it did, or ''.
const SKIP = /^(Home|Stats|Style|Settings|Menu|Yes|No, go back|CAPS|Clear|space|Save|Cancel|\d+|[A-Z])$/;
async function tick(p, h, prefer = []) {
  const s = await p.evaluate(() => {
    const vis = e => { if (!e || !e.offsetParent || e.disabled) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
      const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
      for (let a = e; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (+cs.opacity === 0 || cs.visibility === 'hidden' || cs.pointerEvents === 'none') return false; }
      if (r.top + r.height / 2 < 0 || r.top + r.height / 2 > innerHeight) return true; // off screen: scrolling reaches it
      const top = document.elementFromPoint(x, y); return !!top && (top === e || e.contains(top)); };
    const label = b => (b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
    const keys = [...document.querySelectorAll('.num-btn[data-val], .dc-key[data-k], #team-keypad button')].filter(vis);
    return { keys: keys.length, buttons: [...document.querySelectorAll('button,[role=button]')].filter(vis).map(label).filter(t => t.length > 1) };
  });
  const btn = s.buttons.filter(b => !SKIP.test(b));
  // 1. A typed answer: enter a number and lock it in.
  const lock = btn.find(b => /^(Lock it in|Lock in|Submit)$/i.test(b));
  if (s.keys && lock) {
    for (const k of ['1', '2']) await h.clickSel(`.num-btn[data-val="${k}"], .dc-key[data-k="${k}"]`);
    await h.clickText(lock); return 'typed 12 + ' + lock;
  }
  // 2. Mode-specific choices, in the order the caller prefers.
  // A choice stays pressable after picking it (players may change their mind), so one pick per few seconds is enough.
  tick.picked = tick.picked || new Map();
  for (const want of prefer) { if (Date.now() - (tick.picked.get(String(want)) || 0) < 4000) continue;
    const b = btn.find(x => want instanceof RegExp ? want.test(x) : x.startsWith(want)); if (b) { await h.clickText(b, true); tick.picked.set(String(want), Date.now()); return 'pick: ' + b; } }
  // 3. Moving on.
  const go = btn.find(b => /^(Skip|Got it|Next round|Next|Continue|See results|Start Game|Join Lobby|Start|Collect|Done|OK|Let's go|Not now|Skip celebration|Finish & collect|Reveal all|Reveal next|Reveal HIGH|Reveal LOW|Skip for everyone|Show summary|Game progress|Deal round|Show standings|Finish game|Final results|Show results|See finalBack to Home|Go home|Home screen|Play)\b/i.test(b) && !/Watch how to play|Play Online|Play again|Play with/i.test(b));
  if (go) { await h.clickText(go, true); return go; }
  return '';
}


// ---- modes ----
// Each mode starts from Home through the real menus, plays one short game, and leaves back to Home.
const onScreen = (h, id, ms = 15000) => h.waitFor(id => !!document.querySelector('#' + id + '.active'), id, ms, id);
async function partyStart(p, h, card, { bots = 2, rounds = 1 } = {}) {
  await h.clickSel('#home-create-btn'); await onScreen(h, 'party-screen');
  if (!(await h.clickText(card))) throw Error('No Party Mode card: ' + card);
  await sleep(800); if (!(await h.clickText('Create new room'))) throw Error(card + ': no Create new room');
  // Some modes open the full setup screen, others show their few options on the mode page itself.
  await h.waitFor(() => [...document.querySelectorAll('button')].some(b => b.offsetParent && /^Pick Avatar$/.test(b.innerText.trim())), card + ': Pick Avatar'); await sleep(400);
  await h.stepTo('setting-rounds', rounds); await h.stepTo('setting-timer', 10);
  await h.clickText('Pick Avatar', true); await onScreen(h, 'name-avatar-screen');
  await h.clickSel('#join-lobby-btn'); await onScreen(h, 'lobby-screen'); await sleep(800);
  for (let i = 0; i < bots; i++) { await h.clickText('+ Add bot'); await sleep(500); }
}
const MODES = {
  classic: { name: 'Classic Party (bots)', start: (p, h) => partyStart(p, h, 'Classic Party') },
  quick: { name: 'Quick Game', start: async (p, h) => {
    await h.clickSel('#home-solo-btn'); await onScreen(h, 'solo-screen'); await sleep(800);
    if (!(await h.clickText('Quick Game'))) throw Error('No Quick Game card');
    await onScreen(h, 'create-screen'); await sleep(400); await h.stepTo('setting-rounds', 1); await h.stepTo('setting-timer', 10);
  } },
  hilo: { name: 'High/Low Survival', start: (p, h) => partyStart(p, h, 'High/Low Survival'), prefer: [/^Higher/, /^Lower/] },
  stakes: { name: 'High Stakes', start: (p, h) => partyStart(p, h, 'High Stakes'), prefer: [/^Check$/, /^Call\b/, /^[\d.,]+$/] },
  // Hat Trick: ten questions and the Encore. Pick the first answer, lock it in, then keep juggling (or tuck) when asked.
  hattrick: { name: 'Hat Trick', limitS: 600, start: (p, h) => partyStart(p, h, 'Hat Trick'), prefer: [/^Lock it in$/, /^Keep juggling/, /^Tuck/, /^On to the Encore/, /^See who won/], act: async (p, h) => await h.clickSel('.ht-opts:not(:has([aria-pressed=true])) .ht-op:not(:disabled)') ? 'pick an answer' : '' },
  bluff: { name: 'Bluff the Room', start: (p, h) => partyStart(p, h, 'Bluff the Room', { bots: 3 }), prefer: [/^Set as answer$/, /^[\d.,]+ Too High$/, /^(Correct|Too High)$/] },
  // Mayhem needs 3 players; with 2 bots it is 3 + 3 + 1 turns on fixed timers, the longest mode here. As the Maker, pick two object cards and confirm.
  mayhem: { name: 'Maker Mayhem', limitS: 660, start: (p, h) => partyStart(p, h, 'Maker Mayhem', { bots: 2 }), prefer: [], act: async (p, h) => {
    const n = await p.evaluate(() => [...document.querySelectorAll('[data-mm-select]')].filter(b => b.offsetParent && !b.disabled && b.getAttribute('aria-pressed') !== 'true').length + '/' + document.querySelectorAll('[data-mm-select][aria-pressed="true"]').length);
    const [free, picked] = n.split('/').map(Number);
    if (free && picked < 2) { await h.clickSel('[data-mm-select]:not([aria-pressed="true"])'); return 'pick object card'; }
    if (picked >= 2 && await h.clickSel('.mm-confirm')) return 'confirm Maker picks';
    return '';
  } },
};
const LEAVE = [/^Finish$/, /^Leave party$/, /^Leave room$/, /^Leave game$/, /^Leave$/, /^Back to Home/, /^Go home/, /^Yes, leave/];

async function playMode(p, h, problems, key, log) {
  const m = MODES[key], t0 = Date.now(), firstProblem = problems.length, trail = [], issues = [];
  const note = x => { if (trail[trail.length - 1] !== x) trail.push(x); };
  await m.start(p, h); note('start');
  let seenFinal = false, lastSig = '', lastChange = Date.now(), home = false;
  while (Date.now() - t0 < (+process.env.MODE_LIMIT_S || m.limitS || 420) * 1000) {
    const scr = await h.active(); if (scr) note(scr);
    if (/final-screen/.test(scr) || (await h.buttons()).some(b => /^Play again$/.test(b))) seenFinal = true; // some modes show results inside their own screen
    if (seenFinal && /home-screen/.test(scr)) { home = true; break; }
    if (seenFinal && !trail.includes('results') && !trail.includes('final-screen')) note('results');
    if (process.env.SMOKE_SIZE) { // twice, so a pop-up or an animation passing over the keypad is not a failure
      let bad = await untappable(p); if (bad) { await sleep(700); bad = await untappable(p); }
      if (bad && !issues.some(x => x.startsWith('keypad'))) { issues.push('keypad out of reach: ' + bad); await p.screenshot({ path: path.join(root, 'output', 'all-modes-keypad-' + key + '.png') }); }
    }
    let did = (m.act && await m.act(p, h)) || await tick(p, h, m.prefer || []);
    if (!did && seenFinal) { for (const re of LEAVE) { const b = (await h.buttons()).find(x => re.test(x)); if (b) { await h.clickText(b, true); did = 'leave: ' + b; break; } } }
    const btns = (await h.buttons()).filter(b => !SKIP.test(b)).join('|'), sig = scr + '#' + btns;
    if (did || sig !== lastSig) { lastSig = sig; lastChange = Date.now(); }
    if (did) log(`  ${((Date.now() - t0) / 1000).toFixed(1)}s ${scr || '(game)'} -> ${did}`);
    if (process.env.SHOT_EVERY && Date.now() - (playMode.lastShot || 0) > +process.env.SHOT_EVERY * 1000) { playMode.lastShot = Date.now(); await p.screenshot({ path: path.join(root, 'output', `all-modes-${key}-${Math.round((Date.now() - t0) / 1000)}s.png`) }); }
    else if (VERBOSE && Date.now() - (playMode.idleLog || 0) > 8000) { playMode.idleLog = Date.now(); log(`  ${((Date.now() - t0) / 1000).toFixed(1)}s ${scr || '(game)'} .. waiting [${btns.slice(0, 160)}]`); }
    // Note: host buttons (Show summary, Next round, Finish game) ignore taps for 1.1s after each screen change
    // (NAV_GUARD_MS, stops double taps skipping screens), so the auto-player may press one twice. That is by design.
    if (Date.now() - lastChange > (+process.env.STALL_S || 45) * 1000) { issues.push(`stuck for ${process.env.STALL_S || 45}s on ${scr || 'game view'} with [${btns.slice(0, 200)}]`); break; }
    await sleep(350);
  }
  if (!home && !issues.some(x => !x.startsWith('keypad'))) issues.push(seenFinal ? 'reached the final screen but never got back to Home' : 'did not finish within the time limit');
  if (home) { // settle: pop-ups on arrival (level-ups, prompts) may show; Home must still be the screen underneath
    for (let i = 0; i < 12; i++) { await tick(p, h); await sleep(400); }
    const scr = await h.active(); if (!/home-screen/.test(scr)) issues.push('left Home after arriving: ' + scr);
  }
  return { key, name: m.name, ok: !issues.length && problems.length === firstProblem, issues, problems: problems.slice(firstProblem), trail, seconds: Math.round((Date.now() - t0) / 1000) };
}

async function runAll() {
  const keys = (process.env.MODES || 'classic,quick,hilo,stakes,hattrick,bluff,mayhem').split(',').map(s => s.trim()).filter(Boolean);
  const { p, problems, blocked, close } = await boot(); const h = helpers(p), log = VERBOSE ? console.log : () => {};
  const results = [];
  try {
    await h.waitFor(() => !!document.querySelector('#home-screen.active'), 'Home after boot', 30000);
    await sleep(2500); for (let i = 0; i < 6; i++) { await tick(p, h); await sleep(300); } // first-run pop-ups
    const bootProblems = problems.splice(0); if (bootProblems.length) results.push({ key: 'boot', name: 'Boot', ok: false, issues: [], problems: bootProblems, trail: [] });
    for (const key of keys) {
      if (!MODES[key]) throw Error('Unknown mode ' + key);
      log(`== ${MODES[key].name}`);
      let r; try { r = await playMode(p, h, problems, key, log); } catch (e) { r = { key, name: MODES[key].name, ok: false, issues: ['error: ' + e.message], problems: [], trail: [] }; }
      results.push(r);
      console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.seconds ? ' (' + r.seconds + 's)' : ''}${r.trail.length ? '  ' + r.trail.join(' > ') : ''}`);
      for (const x of [...r.issues, ...r.problems]) console.log('     - ' + x);
      if (!r.ok) { await p.screenshot({ path: path.join(root, 'output', 'all-modes-' + key + '.png') }).catch(() => {});
        // get back to Home for the next mode: reload, like reopening the app
        await p.reload({ waitUntil: 'domcontentloaded' }); await h.waitFor(() => !!document.querySelector('#home-screen.active'), 'Home after reload', 30000).catch(() => {}); await sleep(2500); problems.splice(0); }
    }
  } finally { await close(); }
  const failed = results.filter(r => !r.ok);
  console.log(failed.length ? `\n${failed.length} of ${results.length} failed` : `\nAll ${results.length} modes passed: no page or console errors, no failed requests, no stuck phases, back on Home each time.`);
  if (VERBOSE && blocked.length) console.log('Blocked outside requests (expected, offline test):', [...new Set(blocked.map(u => u.split('?')[0]))].slice(0, 10).join(', '));
  process.exitCode = failed.length ? 1 : 0;
}

// Keypad keys / lock button a player could not tap right now ('' = all fine, null = no keypad on screen).
const untappable = p => p.evaluate(() => {
  const shown = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]');
  const keys = [...document.querySelectorAll('#numpad button, .dc-keys button, #mayhem-content .dc-key')].filter(shown); if (keys.length < 12) return null;
  const lock = [...document.querySelectorAll('#submit-guess-btn, #wl-submit, #dc-submit, #mo-submit, #sv-submit, #mm-submit')].filter(shown);
  const bad = [...keys, ...lock].filter(e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2;
    return ![.25, .75].every(f => { const y = r.top + r.height * f, t = x > 0 && y > 0 && x < innerWidth && y < innerHeight && document.elementFromPoint(x, y); return t && (t === e || e.contains(t) || t.closest('#reactions-panel,.reaction-bubble')); }); });
  return bad.map(e => e.innerText.trim() || e.id || e.dataset.k).join(' ');
});

module.exports = { boot, helpers, sleep, tick, untappable, MODES };

if (require.main === module && process.argv[2]) (async () => {
  const { p, problems, close } = await boot(); const h = helpers(p);
  await sleep(3500); await p.keyboard.press('Escape');
  const steps = JSON.parse(process.argv[2] || '[]'), T0 = Date.now();
  for (const st of steps) {
    if (st.startsWith('#')) await h.clickSel(st) || console.log('missing', st);
    else if (st.startsWith('wait:')) await sleep(+st.slice(5));
    else if (st.startsWith('step:')) { const [id, v] = st.slice(5).split('='); console.log('  ', id, '->', await h.stepTo(id, +v)); continue; }
    else if (st.startsWith('auto:')) { for (let i = 0; i < +st.slice(5); i++) { const did = await tick(p, h); console.log('  auto', i, ((Date.now() - T0) / 1000).toFixed(1) + 's', await h.active(), '->', did || '(nothing)', did || i % 6 ? '' : JSON.stringify((await h.buttons()).filter(b => !SKIP.test(b) && !/reaction|^(Heart|Fire|Clap|Laughing|Thumbs up)$/.test(b)))); await sleep(400); } continue; }
    else if (st.startsWith('eval:')) console.log('EVAL', await p.evaluate(st.slice(5)));
    else if (st.startsWith('shot:')) await p.screenshot({ path: path.join(root, 'output', st.slice(5) + '.png') });
    else (await h.clickText(st.replace(/^=/, ''), st.startsWith('='))) || console.log('NOT FOUND', st);
    await sleep(+(process.env.STEP_MS || 1500));
    console.log('[' + st + ']', await h.active(), '|', JSON.stringify((await h.buttons()).filter(b => !/^(Home|\d+|Stats|Style|Settings|Menu|Yes|No, go back|[A-Z0-9])$/.test(b)).slice(0, 40)));
  }
  console.log('problems', JSON.stringify(problems));
  await close();
})();

else if (require.main === module) runAll().catch(e => { console.error(e); process.exitCode = 1; });
