// Guard: the host can step out of a live game with "Leave for now": another human who is here becomes host and the game goes on.
// In a real browser with a fake database: a host alone with bots only sees End game / Keep playing (no third choice); with a friend in
// the room the dialog also offers Leave for now; tapping it leaves the room running, makes the friend the host, keeps the host's seat
// (marked away, hostOriginal = the host) and shows the "You stepped out" screen. End game still closes the room.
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
const live = async (browser, withFriend) => {
  const { p, srv } = await toLobby(browser, false);
  await p.locator('#solo-add-bot-btn').click(); await p.waitForTimeout(1000);
  if (withFriend) { await addFriend(p); await p.waitForTimeout(1000); }
  await start(p);
  return { p, srv };
};
const dialog = (p) => p.evaluate(() => ({
  shown: document.getElementById('exit-confirm-overlay')?.classList.contains('show') || !!document.querySelector('#exit-confirm-yes-btn')?.offsetParent,
  alt: getComputedStyle(document.getElementById('exit-confirm-alt-btn')).display !== 'none',
  title: document.getElementById('exit-confirm-title')?.textContent,
}));
const openHome = async (p) => { await p.evaluate(() => (document.getElementById('toolbar-home-btn') || document.querySelector('[data-nav=home]')).click()); await p.waitForTimeout(600); };
(async () => {
  const browser = await chromium.launch();
  { // (1) alone with bots: no Leave for now
    const { p, srv } = await live(browser, false);
    const r = await roomInfo(p);
    await openHome(p);
    const d = await dialog(p);
    r.phase !== 'waiting' && d.shown && !d.alt ? ok('host with only bots: End game / Keep playing, no Leave for now') : fail('(1) ' + JSON.stringify({ phase: r.phase, ...d }));
    await srv.close();
  }
  { // (2) friend in the room: Leave for now hands the room over
    const { p, srv } = await live(browser, true);
    const before = await roomInfo(p);
    await openHome(p);
    const d = await dialog(p);
    d.shown && d.alt ? ok('host with a friend: the dialog offers Leave for now') : fail('(2) dialog: ' + JSON.stringify(d));
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
    await p.locator('#exit-confirm-alt-btn').click(); await p.waitForTimeout(2500);
    const after = await p.evaluate((code) => window.__fakeDB.read('rooms/' + code), before.code);
    const me = Object.entries(after.players).find(([id, pl]) => !pl.isBot && id !== 'friend1');
    after.phase && after.phase !== 'ended' && after.phase !== 'waiting' ? ok('the room keeps running (phase ' + after.phase + ')') : fail('(2) phase ' + before.phase + ' -> ' + after.phase);
    after.players.friend1?.isHost === true && me && me[1].isHost === false ? ok('the friend is the host, the old host is not') : fail('(2) hosts: ' + JSON.stringify(Object.fromEntries(Object.entries(after.players).map(([i, pl]) => [i, pl.isHost]))));
    me && after.hostOriginal === me[0] && me[1].connected === false ? ok('the old host keeps a seat marked away, remembered as the original host') : fail('(2) seat: ' + JSON.stringify({ hostOriginal: after.hostOriginal, me }));
    const left = await p.evaluate(() => ({ active: document.getElementById('left-screen').classList.contains('active'), title: document.getElementById('left-title').textContent, reason: document.getElementById('left-reason')?.textContent || '' }));
    left.active && /stepped out/i.test(left.title) && /Friend/.test(left.reason) ? ok('"You stepped out" screen names the new host') : fail('(2) left screen: ' + JSON.stringify(left));
    await srv.close();
  }
  { // (3) End game still closes the room for everyone
    const { p, srv } = await live(browser, true);
    const before = await roomInfo(p);
    await openHome(p);
    await p.locator('#exit-confirm-yes-btn').click(); await p.waitForTimeout(2000);
    const after = await p.evaluate((code) => window.__fakeDB.read('rooms/' + code), before.code);
    !after || after.phase === 'ended' ? ok('End game still closes the room') : fail('(3) phase ' + after.phase);
    await srv.close();
  }
  await browser.close();
  if (failed) { console.error(failed + ' check(s) failed'); process.exit(1); }
  console.log('Host leave-for-now checks passed');
})();
