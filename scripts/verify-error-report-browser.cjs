// Guard: an error thrown inside the page is reported to errors/<day> (only with ?errlog on a dev machine), without profile ids, and an unhandled promise rejection too.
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
  await p.goto(origin + '/?noframe&errlog', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(4000);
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
  const { p, srv } = await openPage(browser, false);
  const errs = () => p.evaluate(() => { const db = window.__fakeDB, day = new Date().toISOString().slice(0, 10); return Object.values(db.read('errors/' + day) || {}); });
  const before = (await errs()).length;
  // the page's own error handler must run, but our own harness treats page errors as failures, so ignore this one
  p.removeAllListeners('pageerror');
  await p.evaluate(() => setTimeout(() => { throw new Error('test boom for profiles/' + 'a'.repeat(32)); }, 0));
  await p.evaluate(() => { Promise.reject(new Error('test late failure')); });
  await p.waitForTimeout(1200);
  const list = await errs();
  const boom = list.find((r) => /test boom/.test(r.m)), late = list.find((r) => /test late failure/.test(r.m));
  list.length - before >= 2 ? ok('an error and an unhandled rejection were both reported') : fail('reports: ' + JSON.stringify(list));
  boom && boom.k === 'error' && boom.t > 0 && boom.p === 'web' && typeof boom.a === 'string' ? ok('the report has the kind, time, platform and screen') : fail('boom: ' + JSON.stringify(boom));
  late && late.k === 'promise' ? ok('the rejection is marked as a promise error') : fail('late: ' + JSON.stringify(late));
  !JSON.stringify(list).includes('a'.repeat(32)) ? ok('the 32-character profile id was stripped') : fail('an id was sent');
  await srv.close(); await browser.close();
  if (failed) { console.error(failed + ' check(s) failed'); process.exit(1); }
  console.log('Error report browser checks passed');
})();
