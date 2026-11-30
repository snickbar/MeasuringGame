// Guard: Classic Party with only one player in the lobby shows the "Waiting for another player" card and offers a Quick Game.
// Checks, in a real browser with a fake database: (1) the card shows for a lone host and Start Game stays dimmed, (2) while
// CLASSIC_NEEDS_HUMAN is false (testing) a bot counts as the second player and the card goes away, (3) with it true (launch)
// a bot does NOT count, (4) the button leaves the room and opens the Quick Game setup.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..'); let failed = 0;
const fail = (m) => { failed++; console.error('FAIL', m); }, ok = (m) => console.log('ok  ', m);
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (!/const CLASSIC_NEEDS_HUMAN = (true|false);/.test(src)) { console.error('FAIL CLASSIC_NEEDS_HUMAN switch is missing'); process.exit(1); }
const polish = fs.readFileSync(path.join(__dirname, 'verify-game-polish-browser.cjs'), 'utf8');
const sandbox = {}; vm.runInNewContext(polish.slice(polish.indexOf('const dbStub='), polish.indexOf('let checks=')) + ';globalThis.parts={dbStub,authStub};', sandbox);
const { dbStub, authStub } = sandbox.parts;
const serve = (needsHuman) => new Promise((res) => {
  const s = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.resolve(root, '.' + u);
    try {
      r.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream');
      r.end(u === '/index.html' ? src.replace(/const CLASSIC_NEEDS_HUMAN = (true|false);/, `const CLASSIC_NEEDS_HUMAN = ${needsHuman};`) : fs.readFileSync(f));
    } catch { r.writeHead(404); r.end(); }
  });
  s.listen(0, () => res(s));
});
async function toClassicLobby(browser, needsHuman) {
  const srv = await serve(needsHuman), origin = 'http://127.0.0.1:' + srv.address().port;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'export const initializeApp=()=>({});' }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-database\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: dbStub }));
  await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-auth\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: authStub }));
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)(?!www\.gstatic\.com\/firebasejs)/, (r) => r.abort());
  const p = await ctx.newPage();
  await p.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
  p.on('pageerror', (e) => fail('page error: ' + e.message));
  await p.goto(origin + '/?noframe', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(4000);
  const kill = () => p.evaluate(() => { document.querySelectorAll('dialog[open]').forEach((d) => { const s = d.querySelector('[data-skip]'); if (s) s.click(); else d.close(); }); });
  await kill(); await p.locator('#home-create-btn').click(); await p.waitForTimeout(1200);
  await p.getByText('Classic Party').first().click(); await p.waitForTimeout(1500); await kill();
  await p.locator('#classic-start').click(); await p.waitForTimeout(1500); await kill();
  await p.locator('#create-room-btn').click(); await p.waitForTimeout(1500); await kill();
  await p.locator('#name-edit-btn').click(); await p.waitForTimeout(600); await p.keyboard.type('Tester'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  await p.locator('#join-lobby-btn').click(); await p.waitForTimeout(3000); await kill();
  return { p, ctx, srv };
}
const state = (p) => p.evaluate(() => ({
  card: !document.getElementById('classic-wait-card').hidden, cardVisible: document.getElementById('classic-wait-card').getBoundingClientRect().height > 0,
  startDisabled: document.getElementById('host-start-btn').disabled, lobby: document.getElementById('lobby-screen').classList.contains('active'),
  create: document.getElementById('create-screen').classList.contains('active'), mode: document.getElementById('create-screen').dataset.setupMode,
}));
(async () => {
  const browser = await chromium.launch();
  { // testing build: a bot counts
    const { p, srv } = await toClassicLobby(browser, false);
    let s = await state(p);
    s.card && s.cardVisible && s.startDisabled ? ok('lone host sees the waiting card, Start Game dimmed') : fail('lone host: ' + JSON.stringify(s));
    const text = await p.locator('#classic-wait-card').innerText();
    /Waiting for another player/.test(text) && /Play Quick Game instead/.test(text) && /Just you and 3 bots/.test(text) ? ok('card wording') : fail('card wording: ' + text);
    const box = await p.locator('#classic-wait-quick-btn').boundingBox();
    box && box.height >= 44 && box.x >= 0 && box.x + box.width <= 390 ? ok('button is a full-size tap target on screen') : fail('button box ' + JSON.stringify(box));
    await p.locator('#solo-add-bot-btn').click(); await p.waitForTimeout(1200);
    s = await state(p);
    !s.card && !s.startDisabled ? ok('testing: a bot counts, card gone and Start Game lit') : fail('with bot (testing): ' + JSON.stringify(s));
    await p.evaluate(() => document.querySelector('.bot-x-btn')?.click()); await p.waitForTimeout(800);
    s = await state(p);
    s.card ? ok('card returns when the bot is removed') : fail('after removing bot: ' + JSON.stringify(s));
    await p.locator('#classic-wait-quick-btn').click(); await p.waitForTimeout(1200);
    s = await state(p);
    !s.lobby && s.create && s.mode === 'solo' ? ok('button opens the Quick Game setup and leaves the lobby') : fail('after button: ' + JSON.stringify(s));
    await srv.close();
  }
  { // launch build: a bot does not count
    const { p, srv } = await toClassicLobby(browser, true);
    await p.locator('#solo-add-bot-btn').click(); await p.waitForTimeout(1200);
    const s = await state(p);
    s.card && s.startDisabled ? ok('launch: a bot does not count, card stays and Start Game stays dimmed') : fail('with bot (launch): ' + JSON.stringify(s));
    await srv.close();
  }
  await browser.close();
  if (failed) { console.error(failed + ' check(s) failed'); process.exit(1); }
  console.log('Classic Party waiting card checks passed');
})();
