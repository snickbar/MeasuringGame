// Guard: Settings > Delete profile. Cancelling removes nothing, being offline removes nothing and says so, and confirming removes the profile and the owner claim,
// clears this phone and restarts as a new guest. (Run against the fake database; the Google reconfirm step only exists in the Android app.)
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
// account: { uid } opens the page as the Android app with that Google account signed in.
const accountAuth = (uid) => `const u={uid:'${uid}',displayName:'Sam Lee',email:'sam@example.com',isAnonymous:false,providerData:[{providerId:'google.com'}]};const auth={currentUser:u,authStateReady:async()=>{}};
export const initializeAuth=()=>auth,indexedDBLocalPersistence={},browserLocalPersistence={},inMemoryPersistence={},GoogleAuthProvider={credential:()=>({})},signInWithCredential=async()=>({user:u}),signInAnonymously=async()=>({user:u}),
reauthenticateWithCredential=async()=>({user:u}),deleteUser=async()=>{window.__userDeleted=true;auth.currentUser=null},onAuthStateChanged=(_,fn)=>{queueMicrotask(()=>fn(auth.currentUser));return ()=>{}},signOut=async()=>{auth.currentUser=null};`;
async function openPage(browser, usedToday, unlocked = false, account = null) {
  const srv = await serve(), origin = 'http://127.0.0.1:' + srv.address().port;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const initializeApp=()=>({});' }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-database\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: stubFor(usedToday, unlocked) }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-auth\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: account ? accountAuth(account.uid) : authStub }));
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)(?!www\.gstatic\.com\/firebasejs)/, (r) => r.abort());
  const p = await ctx.newPage();
  await p.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
  if (account) await p.addInitScript(() => {
    localStorage.setItem('mg_acctChoice', 'google');
    const none = async () => ({}), plugin = new Proxy({}, { get: (_, k) => k === 'then' ? undefined : k === 'addListener' ? async () => ({ remove() {} }) : k === 'signInWithGoogle' ? async () => ({ credential: { idToken: 'test' } }) : none });
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { FirebaseAuthentication: plugin, App: plugin }, registerPlugin: () => plugin };
  });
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
  const { p, srv, kill } = await openPage(browser, false);
  await kill();
  const profileIds = () => p.evaluate(() => Object.keys(window.__fakeDB.read('profiles') || {}));
  const idsBefore = await profileIds();
  await p.evaluate(() => { localStorage.setItem('mg_name', 'Tester'); });
  await p.locator('#toolbar-settings-btn').click(); await p.waitForTimeout(1200); await kill();
  const btn = p.locator('#settings-delete-account-btn');
  await btn.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  (await btn.isVisible()) && (await btn.textContent()).trim() === 'Delete profile' ? ok('Settings has a "Delete profile" link in the Account card') : fail('the delete profile link is not visible');
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/delete-link.png' });
  // cancel
  await btn.click(); await p.waitForTimeout(500);
  const dlg = await p.evaluate(() => ({ title: document.getElementById('exit-confirm-title').textContent, yes: document.getElementById('exit-confirm-yes-btn').textContent, no: document.getElementById('exit-confirm-no-btn').textContent, shown: document.getElementById('exit-confirm-overlay').classList.contains('show') }));
  dlg.shown && dlg.title === 'Delete profile?' && dlg.yes === 'Delete profile' && dlg.no === 'Keep profile' ? ok('it asks "Delete profile?" with Delete profile / Keep profile') : fail('dialog: ' + JSON.stringify(dlg));
  // the typed word: the red button does nothing until DELETE is typed
  const gate = async (text) => { await p.fill('#exit-confirm-type', text); return p.evaluate(() => document.getElementById('exit-confirm-yes-btn').disabled); };
  const startState = await p.evaluate(() => ({ field: getComputedStyle(document.getElementById('exit-confirm-type')).display !== 'none', disabled: document.getElementById('exit-confirm-yes-btn').disabled, typed: document.getElementById('exit-confirm-type').value }));
  startState.field && startState.disabled && startState.typed === '' ? ok('the dialog shows an empty DELETE field and the red button is off') : fail('start state: ' + JSON.stringify(startState));
  (await gate('delet')) && (await gate('DELETE ME')) && (await gate('yes')) ? ok('a wrong or partial word keeps the red button off') : fail('a wrong word turned the button on');
  await p.evaluate(() => document.getElementById('exit-confirm-yes-btn').click());   // a forced click must still be ignored
  await p.waitForTimeout(300);
  (await p.evaluate(() => document.getElementById('exit-confirm-overlay').classList.contains('show') && !window.__mgDeleted)) ? ok('a forced tap without the word does nothing') : fail('a forced tap went through');
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/delete-dialog.png' });
  await p.locator('#exit-confirm-no-btn').click(); await p.waitForTimeout(500);
  JSON.stringify(await profileIds()) === JSON.stringify(idsBefore) && !(await p.evaluate(() => window.__mgDeleted)) ? ok('Keep profile removes nothing') : fail('cancel removed something');
  // offline
  await p.context().setOffline(true); await p.waitForTimeout(300);
  await btn.click(); await p.waitForTimeout(400); await p.fill('#exit-confirm-type', 'delete'); await p.locator('#exit-confirm-yes-btn').click(); await p.waitForTimeout(800);
  const offMsg = await p.textContent('#settings-account-status');
  /internet/i.test(offMsg) && JSON.stringify(await profileIds()) === JSON.stringify(idsBefore) ? ok('offline: it says to connect and removes nothing') : fail('offline: ' + offMsg + ' ' + JSON.stringify(await profileIds()));
  await p.context().setOffline(false); await p.waitForTimeout(400);
  // delete for real
  await btn.click(); await p.waitForTimeout(400); await p.fill('#exit-confirm-type', 'DELETE'); await p.locator('#exit-confirm-yes-btn').click(); await p.waitForTimeout(900);
  const after = await p.evaluate(() => ({ deleted: window.__mgDeleted, profiles: Object.keys(window.__fakeDB.read('profiles') || {}), ls: Object.keys(localStorage).filter((k) => k.startsWith('mg_')), msg: document.getElementById('settings-account-status').textContent }));
  after.deleted && after.profiles.length === 0 ? ok('the profile is removed from the database') : fail('after delete: ' + JSON.stringify(after));
  after.ls.length === 0 ? ok('this phone is cleared (no saved game data left)') : fail('left on the phone: ' + after.ls.join());
  /deleted/i.test(after.msg) ? ok('it tells the player their data was deleted') : fail('message: ' + after.msg);
  await p.waitForTimeout(3500);
  const fresh = await p.evaluate(() => ({ name: localStorage.getItem('mg_name'), deleted: !!window.__mgDeleted }));
  !fresh.deleted && !fresh.name ? ok('the app restarted as a new guest') : fail('after restart: ' + JSON.stringify(fresh));
  await srv.close();

  // A signed-in player in the Android app: every Monthly board they are on (each level, last month, boards from earlier formats) loses their row,
  // the same rows of another player stay.
  {
    const { MONTHLY_FORMAT, monthlyBoardKey } = await import('../anim/monthly-challenge.mjs');
    const me = 'Xy12AbCdEfGhIjKlMnOpQrStUv34', other = 'Zz98AbCdEfGhIjKlMnOpQrStUv76', now = new Date();
    const month = (back) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1)).toISOString().slice(0, 7);
    const boards = [0, 1, 25].flatMap((back) => [1, 2, 3, 4].map((level) => monthlyBoardKey(month(back), level)))
      .concat(`${month(2)}-L2-v${MONTHLY_FORMAT - 1}`, `${month(3)}-full-pack-v3`, month(4));
    const s = await openPage(browser, false, true, { uid: me });
    await s.kill();
    const daily = 'daily/' + now.toISOString().slice(0, 10);
    const seeded = await s.p.evaluate(async ({ boards, me, other, daily }) => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /firebase-database\.js/.test(n)), m = await import(url);
      for (const path of [...boards.map((b) => 'monthly/' + b), daily, 'survival']) for (const id of [me, other]) await m.set(m.ref(null, path + '/' + id), { n: 'Sam', s: 100, a: [90], t: 1 });
      return boards.filter((b) => window.__fakeDB.read('monthly/' + b + '/' + me)).length;
    }, { boards, me, other, daily });
    seeded === boards.length ? ok(`signed in: ${seeded} Monthly boards hold a row of this player`) : fail('seeding: ' + seeded);
    await s.p.evaluate(() => document.getElementById('settings-delete-account-btn').click()); await s.p.waitForTimeout(400);
    await s.p.evaluate(() => { const f = document.getElementById('exit-confirm-type'); f.value = 'DELETE'; f.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('exit-confirm-yes-btn').click(); });
    await s.p.waitForTimeout(900);
    const left = await s.p.evaluate(({ boards, me, other, daily }) => {
      const at = (p) => window.__fakeDB.read(p), paths = [...boards.map((b) => 'monthly/' + b), daily, 'survival'];
      return { result: window.__mgDeleted, userGone: !!window.__userDeleted, mine: paths.filter((p) => at(p + '/' + me)), theirs: paths.filter((p) => at(p + '/' + other)).length, total: paths.length };
    }, { boards, me, other, daily });
    left.result && !left.result.problems.length && left.userGone ? ok('signed in: the delete finishes with nothing left over and the sign-in is removed') : fail('signed in: ' + JSON.stringify(left));
    left.mine.length === 0 ? ok('signed in: every Monthly, Daily and Survival row of this player is gone') : fail('still on: ' + left.mine.join(', '));
    left.theirs === left.total ? ok("signed in: another player's rows on the same boards stay") : fail('other rows left: ' + left.theirs + ' of ' + left.total);
    await s.srv.close();
  }
  await browser.close();
  if (failed) { console.error(failed + ' check(s) failed'); process.exit(1); }
  console.log('Delete account checks passed');
})();
