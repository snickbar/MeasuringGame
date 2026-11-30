// Guard: free hosts play party modes against bots as often as they like; only a game with ANOTHER HUMAN in it uses the day's free
// game for that mode (an ad buys one more, the purchase removes the limit). In a real browser with a fake database it checks:
// (1) with the free friend game available the room code shows and a bots-only start costs nothing,
// (2) with it spent the lobby hides the room code behind the "Invite friends" card, but a bots-only game still starts, no prompt,
// (3) once a friend is in the room the code shows again and starting asks for the extra game (ad / purchase) when it is spent,
// (4) with the free game available a start with a friend spends it.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..'); let failed = 0;
const fail = (m) => { failed++; console.error('FAIL', m); }, ok = (m) => console.log('ok  ', m);
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const polish = fs.readFileSync(path.join(__dirname, 'verify-game-polish-browser.cjs'), 'utf8');
const sandbox = {}; vm.runInNewContext(polish.slice(polish.indexOf('const dbStub='), polish.indexOf('let checks=')) + ';globalThis.parts={dbStub,authStub};', sandbox);
const { authStub } = sandbox.parts; let dbStub = sandbox.parts.dbStub;
const d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const serve = () => new Promise((res) => {
  const s = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.resolve(root, '.' + u);
    try { r.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); } catch { r.writeHead(404); r.end(); }
  });
  s.listen(0, () => res(s));
});
// A free player (not unlocked); usedToday = the day's free Classic game is already spent.
const stubFor = (usedToday, unlocked = false) => unlocked ? dbStub : dbStub.replace('hostUnlocked:true', 'hostUnlocked:false' + (usedToday ? `,hostFreeDates:{classic:'${today}'}` : ''));
async function openPage(browser, usedToday, unlocked = false) {
  const srv = await serve(), origin = 'http://127.0.0.1:' + srv.address().port;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const initializeApp=()=>({});' }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-database\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: stubFor(usedToday, unlocked) }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-auth\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: authStub }));
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)(?!www\.gstatic\.com\/firebasejs)/, (r) => r.abort());
  const p = await ctx.newPage();
  await p.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
  p.on('pageerror', (e) => fail('page error: ' + e.message));
  await p.goto(origin + '/?noframe', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(4000);
  const kill = () => p.evaluate(() => { document.querySelectorAll('dialog[open]').forEach((x) => { const s = x.querySelector('[data-skip]'); if (s) s.click(); else x.close(); }); });
  return { p, srv, kill };
}
async function toLobby(browser, usedToday) {
  const { p, srv, kill } = await openPage(browser, usedToday);
  await kill(); await p.locator('#home-create-btn').click(); await p.waitForTimeout(1200);
  await p.getByText('Classic Party').first().click(); await p.waitForTimeout(1500); await kill();
  // Creating a room must never be blocked, even with the day's free game spent.
  await p.locator('#classic-start').click(); await p.waitForTimeout(1500); await kill();
  if (await p.locator('#fake-purchase-overlay').count()) fail('creating a room showed a purchase prompt (usedToday=' + usedToday + ')');
  await p.locator('#create-room-btn').click(); await p.waitForTimeout(1500); await kill();
  await p.locator('#name-edit-btn').click(); await p.waitForTimeout(600); await p.keyboard.type('Tester'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  await p.locator('#join-lobby-btn').click(); await p.waitForTimeout(3000); await kill();
  return { p, srv };
}
const lobby = (p) => p.evaluate(() => ({
  lobby: document.getElementById('lobby-screen').classList.contains('active'),
  locked: document.getElementById('room-code-display').classList.contains('code-locked'),
  banner: document.getElementById('host-unlock-banner').classList.contains('active'),
  share: getComputedStyle(document.getElementById('share-room-btn')).display !== 'none',
  startDisabled: document.getElementById('host-start-btn').disabled,
}));
const roomInfo = (p) => p.evaluate(() => {
  const db = window.__fakeDB, code = document.getElementById('room-code-display').textContent.trim(), room = db.read('rooms/' + code) || {};
  const pid = Object.keys(db.read('profiles') || {})[0];
  return { code, phase: room.phase, free: (db.read('profiles/' + pid) || {}).hostFreeDates || {}, players: room.players || {} };
});
// The first game of a mode plays a tutorial slideshow first; switch it off for the room so Start goes straight to the game.
const noTour = (p) => p.evaluate(async () => {
  const code = document.getElementById('room-code-display').textContent.trim(), url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /firebase-database\.js/.test(n));
  const m = await import(url); await m.update(m.ref(null, 'rooms/' + code + '/settings'), { showTutorial: false });
});
const start = async (p) => { await noTour(p); await p.waitForTimeout(300); await p.locator('#host-start-btn').click(); await p.waitForTimeout(400); await p.locator('#exit-confirm-yes-btn').click(); await p.waitForTimeout(2500); };
const addFriend = (p) => p.evaluate(async () => {
  const db = window.__fakeDB, code = document.getElementById('room-code-display').textContent.trim(), players = db.read('rooms/' + code + '/players') || {};
  const me = Object.values(players)[0], url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /firebase-database\.js/.test(n));
  const m = await import(url);
  await m.update(m.ref(null, 'rooms/' + code + '/players/friend1'), { ...me, name: 'Friend', isHost: false, isBot: false, avatar: 'fox', connected: true, score: 0 });
});
(async () => {
  const browser = await chromium.launch();
  { // (1) free friend game available
    const { p, srv } = await toLobby(browser, false);
    let s = await lobby(p);
    s.lobby && !s.locked && !s.banner && s.share ? ok('free game available: room code and Share are shown') : fail('(1) lobby: ' + JSON.stringify(s));
    await p.locator('#solo-add-bot-btn').click(); await p.waitForTimeout(1200);
    await start(p);
    const r = await roomInfo(p);
    r.phase && r.phase !== 'waiting' && !r.free.classic ? ok('bots-only start works and spends nothing') : fail('(1) bots-only start: ' + JSON.stringify({ phase: r.phase, free: r.free }));
    await srv.close();
  }
  { // (2) free game spent, bots only
    const { p, srv } = await toLobby(browser, true);
    const s = await lobby(p);
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
    s.lobby && s.locked && s.banner && !s.share ? ok('free game spent: room code hidden behind the Invite friends card, no Share') : fail('(2) lobby: ' + JSON.stringify(s));
    await p.locator('#solo-add-bot-btn').click(); await p.waitForTimeout(1200);
    await start(p);
    const r = await roomInfo(p), prompt = await p.locator('#fake-purchase-overlay').count();
    r.phase && r.phase !== 'waiting' && !prompt ? ok('free game spent: a bots-only game still starts with no prompt') : fail('(2) bots-only start: ' + JSON.stringify({ phase: r.phase, prompt }));
    await srv.close();
  }
  { // (3) free game spent, a friend is in the room
    const { p, srv } = await toLobby(browser, true);
    await addFriend(p); await p.waitForTimeout(1200);
    const s = await lobby(p);
    !s.locked && !s.banner ? ok('a friend already in the room: code shown again') : fail('(3) lobby with friend: ' + JSON.stringify(s));
    await noTour(p); await p.waitForTimeout(300); await p.locator('#host-start-btn').click(); await p.waitForTimeout(400); await p.locator('#exit-confirm-yes-btn').click(); await p.waitForTimeout(2000);
    const prompt = await p.locator('#fake-purchase-overlay').count(), r = await roomInfo(p);
    prompt && r.phase === 'waiting' ? ok('free game spent: starting with a friend asks for the extra game') : fail('(3) start with friend: ' + JSON.stringify({ prompt, phase: r.phase }));
    await srv.close();
  }
  { // (4) free game available, a friend is in the room
    const { p, srv } = await toLobby(browser, false);
    await addFriend(p); await p.waitForTimeout(1200);
    await start(p);
    const r = await roomInfo(p);
    r.phase && r.phase !== 'waiting' && r.free.classic === today ? ok('starting with a friend spends the free game for the day') : fail('(4) start with friend: ' + JSON.stringify({ phase: r.phase, free: r.free }));
    await srv.close();
  }
  { // (5) a free host can't pick 2 turns each in Bluff (20 rounds with 10 players); an unlocked host can
    for (const unlocked of [false, true]) {
      const { p, srv, kill } = await openPage(browser, false, unlocked);
      await kill(); await p.locator('#home-create-btn').click(); await p.waitForTimeout(1200); await kill();
      await p.locator('#pm-bluff').click(); await p.waitForTimeout(1500); await kill();
      await p.locator('#bluff-start').click(); await p.waitForTimeout(1200);
      const opts = (await p.evaluate(() => [...document.querySelectorAll('[data-bluff-turns]')].map((b) => b.dataset.bluffTurns))).join();
      const want = unlocked ? 'auto,1,2' : 'auto,1';
      opts === want ? ok((unlocked ? 'unlocked' : 'free') + ' host: Bluff turn options ' + want) : fail('(5) ' + (unlocked ? 'unlocked' : 'free') + ' options: ' + opts);
      await srv.close();
    }
  }
  await browser.close();
  if (failed) { console.error(failed + ' check(s) failed'); process.exit(1); }
  console.log('Friend limit checks passed');
})();
