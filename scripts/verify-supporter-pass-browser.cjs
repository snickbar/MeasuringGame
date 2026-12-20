// The Supporter Pass, in a real browser with the real stylesheets, the real markup and the real pass code from index.html
// (Firebase is replaced by a tiny in-memory profile; the fake purchase is a stub that says yes or no):
//  - without the pass: a gold card with the perks, "Get the pass" opens the details sheet, Monthly/Yearly change the price, Buy grants the right time
//  - with the pass: the card shows ACTIVE and the days left; buying again adds time on top; an expired pass is not a pass
//  - the daily free pull: once a day, exactly one general free pull, then the buttons rest; the next day it works again
//  - double coins: supporters skip the ad (adOrPass), everyone else still sees it
//  - the labels at every double-coins button switch to "Double coins · Free" for supporters
//  - Party Mode always stays on top of Offers, with the pass right under it
//  - the cards fit on small phones
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'); let failed = 0;
const fail = (m) => { failed++; console.error('FAIL', m); }, ok = (m) => console.log('ok  ', m), check = (c, m) => (c ? ok(m) : fail(m));
const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const between = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error('marker not found: ' + a); return src.slice(i, j); };
const inlineCss = src.match(/<style>([\s\S]*?)<\/style>/)[1];
const links = [...src.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);

// Static checks: every double-coins button has a supporter wording, and the reward screen and the claim path use adOrPass
check((src.match(/isSupporter\(\) \?/g) || []).length >= 6, 'the double-coins labels have a supporter wording at every site');
check(/ad: adOrPass,\s*free: isSupporter,/.test(src), 'the game reward screen skips the ad for supporters and shows the free wording');
check(/const earned = await adOrPass\(\);\s*if \(earned !== true\) return "cancel";/.test(src), 'claimAdDouble skips the ad for supporters');
check(/supporterUntil: Math\.max\(0, \+data\.supporterUntil \|\| 0\)/.test(src) && /passPullDate: null,/.test(src), 'the pass fields are kept when a profile loads and exist in a new profile');

check((src.match(/gameNameColor = null/g) || []).length >= 3, 'the game-only name colour is declared and cleared both when a new game starts and when you are back on Home');
check(!/class="sup-medal"/.test(src) && !/sup-medal/.test(fs.readFileSync(path.join(root, 'anim/game-polish.css'), 'utf8')), 'no medal markup or style is left beside player names');

check(!/isBot: true, botDifficulty[^}]*(supporter|nameColor)/.test(src), 'a new bot entry is created without the supporter flag or a name colour');

const passBox = '<div id="supporter-pass-box" class="supporter-pass-box"></div>';
const hostBox = '<div id="host-unlock-shop-box" class="host-unlock-shop-box"><h3>Party Mode</h3></div>';
const pullCard = between('<div id="free-pulls-row"', '<div class="gacha-scene-wrap"');
const purchaseCode = between('  function showFakePurchase(', '  // ---- Supporter Pass ($4.99').replace(/^[\s\S]*?(?=  function showFakePurchase)/, '');
const code = [between('  const SUPPORTER_DAY_MS', '  // ---- "Watch an ad to double your coins"'), between('  // ---- Supporter Pass UI', '  coinPackBtns.forEach((btn) => {'),
  between('  function todayDateStr()', '  // TEMP stand-in for a real rewarded ad')].join('\n');
const js = `
let store = { coins: 40, freePulls: 0, hostUnlocked: false }; let myProfile = { ...store }; const deviceId = 'me'; const db = {}; const ref = (d, p) => p;
let offset = 0; const nowMs = () => Date.now() + offset;
const defaultProfile = () => ({ coins: 0, freePulls: 0, supporterUntil: 0, supporterPlan: null, passPullDate: null });
import { isSupporterAura, SUPPORTER_AURAS, installAuras } from '/anim/avatar-auras.mjs';
import { isSupporterFrame, supporterFrames, playerFrameCatalog } from '/anim/player-frames.mjs';
import { NAME_COLOURS, isNameColour, nameHtml } from '/anim/name-look.mjs';
const frameEdgeHtml = (id, fi) => '<span class="player-frame-art" aria-hidden="true" data-pf="' + id + '|' + fi + '" style="--player-frame-art:url(' + location.origin + '/anim/player-frames/equipped-' + id + '.webp)"></span>';
const showPlayerFrame = (target, id, fi) => { target.classList.toggle('player-frame-host', Boolean(id)); target.querySelector(':scope > .player-frame-art')?.remove(); if (id) target.insertAdjacentHTML('beforeend', frameEdgeHtml(id, fi)); };
installAuras(['#e04e4e', '#4e8ce0', '#4ec06e', '#e0b84e', '#a14ee0', '#e07a4e', '#4ee0d2', '#e04ea6', '#8a8a8a', '#4e4ee0']);
const AURA_LEVEL = 6, FRAME_LEVEL = 3;
const escapeHtml = (t) => String(t).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'); let currentName = 'Maya'; const defaultAvatarId = () => 'av01';
const avatarHtml = (id, cls, pos, ov) => '<img src="avatars/' + id + '.webp" alt="" data-aura="' + ((ov && ov.aura) || '') + '">';
const update = async (_r, patch) => { store = { ...store, ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v == null ? '' : v])) }; myProfile = { ...store }; };
let currentRoomCode = null, currentPlayerId = null, roomState = null; const renderSettingsAvatarGrid = () => {};
const toasts = []; const showAchToast = (t) => toasts.push(t); let galleryRenders = 0; const renderGachaScreen = () => { galleryRenders++; };
let ads = 0; const showFakeAd = () => { ads++; return Promise.resolve(true); };
let buyAnswer = true, buyDelay = 0; const bought = []; const purchase = async (d) => { bought.push(d); if (buyDelay) await new Promise((r) => setTimeout(r, buyDelay)); return buyAnswer; };
${purchaseCode}
const runTransaction = async (_r, fn) => { const out = fn(store ? JSON.parse(JSON.stringify(store)) : null); if (out === undefined) return { committed: false }; store = out; myProfile = { ...store }; return { committed: true }; };
${code}
window.T = { store: () => store, set: (o) => { store = { ...store, ...o }; myProfile = { ...store }; }, toasts: () => toasts, bought: () => bought, ads: () => ads, galleries: () => galleryRenders, render: renderSupporterUi,
  isSupporter: () => isSupporter(), days: () => supporterDaysLeft(), adOrPass: () => adOrPass(), setBuy: (v) => { buyAnswer = v; }, setOffset: (ms) => { offset = ms; }, claim: () => claimPassPull(), setDelay: (v) => { buyDelay = v; }, realPurchase: (d) => showFakePurchase(d), nameHtml: (p, f) => nameHtml(p, f), setExtras: (x) => setSupporterExtras(x), roomLook: () => supporterRoomLook(), gameName: (id) => setGameNameColor(id), equipped: () => equippedNameColor(), resetGame: () => { gameNameColor = null; }, colours: NAME_COLOURS.length, auras: SUPPORTER_AURAS.length };
renderSupporterUi();`;
const page = `<!doctype html><html><head><meta charset="utf8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="/">${links.map((l) => `<link rel="stylesheet" href="${l}">`).join('')}<style>${inlineCss}</style></head><body>
<div id="shop-tab-hosting" class="shop-tab-panel active" style="display:block;padding:0 12px"><div class="shop-subpanel" id="sub">${passBox}${hostBox}</div></div>
<div id="shop-tab-capsules" class="shop-tab-panel active" style="display:block;padding:0 12px">${pullCard}</div><script type="module">${js}</script></body></html>`;
const types = { '.webp': 'image/webp', '.css': 'text/css', '.png': 'image/png', '.mjs': 'text/javascript', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { if (q.url.startsWith('/__t')) { r.setHeader('Content-Type', 'text/html'); return r.end(page); } const f = path.resolve(root, '.' + decodeURIComponent(q.url.split('?')[0])); try { r.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); } catch { r.writeHead(404); r.end(); } });
srv.listen(0, async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[360, 640], [412, 915], [320, 568]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }), tag = `${w}x${h}`, errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(`http://127.0.0.1:${srv.address().port}/__t`);
    try { await p.waitForFunction(() => window.T, null, { timeout: 5000 }); } catch (e) { fail(`${tag}: page did not start: ${errors[0]}`); continue; }
    const T = (fn, ...a) => p.evaluate(([f, args]) => window.T[f](...args), [fn, a]);
    const click = async (sel) => { await p.locator(sel).scrollIntoViewIfNeeded(); const r = await p.locator(sel).boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(150); };
    const fits = (sel) => p.evaluate((s) => { const e = document.querySelector(s).getBoundingClientRect(); return e.left >= 0 && e.right <= innerWidth + 0.5; }, sel);
    // 1) no pass yet
    check(!(await T('isSupporter')), `${tag}: a new player is not a supporter`);
    check((await p.locator('#supporter-pass-box .sp-ribbon').count()) === 1 && /Get the pass/.test(await p.locator('#supporter-pass-box [data-sp-open]').textContent()) && /\$4\.99 a month/.test(await p.textContent('#supporter-pass-box')) && /\$34\.99 a year/.test(await p.textContent('#supporter-pass-box')), `${tag}: the card offers the pass with both prices`);
    check((await p.locator('#supporter-pass-box .sp-perks li').count()) === 3, `${tag}: the card lists the three perks`);
    check((await p.$eval('#sub', (e) => e.firstElementChild.id)) === 'host-unlock-shop-box', `${tag}: Party Mode is on top until it is owned`);
    check(await fits('#supporter-pass-box'), `${tag}: the card fits the screen width`);
    check((await p.$eval('#pass-pull-btn', (e) => e.disabled && e.classList.contains('locked'))), `${tag}: the daily-pull chip is greyed out and can't be pressed without the pass`);
    if (process.env.SHOT && w === 360) await p.screenshot({ path: process.env.SHOT + '/pass-a.png', fullPage: true });
    // 2) the sheet
    await click('#supporter-pass-box [data-sp-open]');
    check((await p.locator('#supporter-sheet').count()) === 1 && /\$4\.99/.test(await p.textContent('#ss-price')) && (await p.getAttribute('[data-plan="month"]', 'aria-pressed')) === 'true', `${tag}: the sheet opens on Monthly at $4.99`);
    await click('[data-plan="year"]');
    check(/\$34\.99/.test(await p.textContent('#ss-price')) && /year/.test(await p.textContent('#ss-price')) && (await p.getAttribute('[data-plan="year"]', 'aria-pressed')) === 'true', `${tag}: Yearly shows $34.99 / year`);
    const buyBox = await p.locator('#ss-buy').boundingBox();
    check(buyBox.y + buyBox.height <= h + 0.5 && buyBox.height >= 40, `${tag}: the Start button is fully on screen and a comfortable target`);
    // 3) cancel the purchase: nothing changes
    await T('setBuy', false); await click('#ss-buy');
    check(!(await T('isSupporter')) && (await p.locator('#supporter-sheet').count()) === 1, `${tag}: cancelling the purchase grants nothing and keeps the sheet`);
    // 3b) tapping Start again and again while the purchase is open buys once
    await T('setBuy', true); await T('setDelay', 400);
    const n0 = (await T('bought')).length;
    for (let i = 0; i < 6; i++) { await p.locator('#ss-buy').click({ force: true, noWaitAfter: true }).catch(() => {}); await p.waitForTimeout(40); }
    await p.waitForTimeout(700);
    check((await T('bought')).length === n0 + 1, `${tag}: six quick taps on Start Supporter Pass open one purchase, not six`);
    await T('setDelay', 0);
    check((await T('isSupporter')) && (await T('days')) >= 364 && (await T('days')) <= 366, `${tag}: the pass was granted once (about 365 days, not stacked)`);
    check((await p.locator('#supporter-sheet').count()) === 0, `${tag}: the sheet closed after the purchase`);
    await T('set', { supporterUntil: 0, supporterPlan: null }); await T('render');
    await click('#supporter-pass-box [data-sp-open]'); await click('[data-plan="year"]');
    // 4) buy yearly
    if (process.env.SHOT && w === 360) await p.screenshot({ path: process.env.SHOT + '/pass-sheet.png' });
    await T('setBuy', true); await click('#ss-buy');
    const bought = await T('bought');
    check(/Yearly/.test(bought[bought.length - 1].title) && /34\.99/.test(bought[bought.length - 1].price), `${tag}: the purchase asks for the yearly price`);
    check((await T('isSupporter')) && (await T('days')) >= 364 && (await T('days')) <= 366 && (await T('store')).supporterPlan === 'year', `${tag}: the yearly pass lasts about 365 days`);
    check((await p.locator('#supporter-sheet').count()) === 0 && /ACTIVE/.test(await p.textContent('#supporter-pass-box')) && /36[4-6] days left/.test(await p.textContent('#supporter-pass-box')), `${tag}: the sheet closes and the card shows ACTIVE with the days left`);
    check((await p.$eval('#sub', (e) => e.firstElementChild.id)) === 'host-unlock-shop-box', `${tag}: the pass still sits under an unowned Party Mode`);
    await T('set', { hostUnlocked: true }); await T('render');
    check((await p.$eval('#sub', (e) => e.firstElementChild.id)) === 'host-unlock-shop-box', `${tag}: Party Mode stays on top even once it is owned`);
    if (process.env.SHOT && w === 360) await p.screenshot({ path: process.env.SHOT + '/pass-b.png', fullPage: true });
    // 5) the daily pull
    check(!(await p.$eval('#pass-pull-btn', (e) => e.disabled || e.classList.contains('locked'))), `${tag}: supporters see the daily-pull chip ready to press`);
    check(await fits('#pass-pull-btn') && await fits('#sp-claim-btn'), `${tag}: the pull card and claim button fit the screen width`);
    await click('#pass-pull-btn');
    let s = await T('store');
    check(s.freePulls === 1 && s.passPullDate && (await p.$eval('#pass-pull-btn', (e) => e.disabled)) && (await p.$eval('#sp-claim-btn', (e) => e.disabled)), `${tag}: claiming adds exactly one free pull and both buttons rest`);
    check((await T('toasts')).length >= 1 && (await T('galleries')) >= 1, `${tag}: a toast tells the player and the machine updates`);
    check((await T('claim')) === '' && (await T('store')).freePulls === 1, `${tag}: a second claim the same day (even a direct call) adds nothing`);
    await T('set', { passPullDate: '2000-01-01' }); await T('render');
    await click('#sp-claim-btn'); check((await T('store')).freePulls === 2, `${tag}: the next day it can be claimed again`);
    // 5b) supporter extras page: name colour on top, borders and auras in an "Also available" box
    check(/View your extras/.test(await p.textContent('#supporter-pass-box')), `${tag}: the active card has a View your extras button`);
    await click('#supporter-pass-box [data-sp-extras]');
    check((await p.locator('#supporter-extras.se-full').count()) === 1, `${tag}: the extras open as a full page`);
    if (process.env.SHOT && w === 360) { await p.waitForTimeout(1500); await p.screenshot({ path: process.env.SHOT + '/pass-extras-top.png' }); }
    const full = await p.evaluate(() => { const r = document.querySelector('#supporter-extras .ss-card').getBoundingClientRect(); return r.left <= 0.5 && r.right >= innerWidth - 0.5 && r.top <= 0.5 && r.bottom >= innerHeight - 0.5; });
    check(full, `${tag}: the page covers the whole screen`);
    const txt = await p.textContent('#supporter-extras');
    check(/Bonus just for supporters/.test(txt) && /Choose your name color/.test(txt) && /Also available for supporters/.test(txt), `${tag}: the page has the bonus heading, the name colour prompt and the Also available box`);
    check((await p.locator('#se-grid .se-tile').count()) === 7 && (await p.locator('#se-frames .se-tile').count()) === 1 && /Jewel Setting/.test(await p.textContent('#se-frames')) && (await p.locator('#se-auras .se-tile').count()) === 1 && /Eclipse/.test(await p.textContent('#se-auras')), `${tag}: name colours (None + six) on top; the box lists the Jewel Setting border and the Eclipse aura`);
    check((await p.locator('#se-name .sup-medal, #se-name img').count()) === 0 && !(await p.getAttribute('#se-av img', 'data-aura')) && (await p.locator('#se-av .player-frame-art').count()) === 0, `${tag}: the avatar starts plain beside the name, with no medal`);
    const noScroll = await p.evaluate(() => { const c = document.querySelector('#supporter-extras .ss-card'); return c.scrollHeight <= c.clientHeight + 1; });
    if (w === 320) console.log(noScroll ? 'ok   320x568 (unsupported size) also fits' : 'note 320x568 (unsupported size) scrolls a little'); else check(noScroll, `${tag}: the extras page fits one screen with no scrolling`);
    const where = await p.textContent('#supporter-extras .se-where');
    check(/Aura slot/.test(where) && /Level 6/.test(where) && /Level 3/.test(where) && !/Avatar Level/.test(where), `${tag}: a note says where to pick the border (Level 3) and aura (Level 6)`);
    const fit = await p.evaluate(() => [...document.querySelectorAll('#supporter-extras .se-grid')].every((g) => { const r = g.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 0.5; }));
    check(fit, `${tag}: the tiles fit the width`);
    await click('#se-auras [data-pick="aura:eclipse"]');
    check((await p.getAttribute('#se-av img', 'data-aura')) === 'eclipse' && !(await T('store')).supporterAura, `${tag}: tapping the aura previews it on the avatar and saves nothing`);
    await click('#se-frames [data-pick^="frame:"]');
    check((await p.locator('#se-av .player-frame-art[data-pf^="24|"]').count()) === 1 && !(await T('store')).supporterFrame, `${tag}: tapping the border previews Jewel Setting on the avatar and saves nothing`);
    if (process.env.SHOT && w === 360) await p.screenshot({ path: process.env.SHOT + '/pass-extras.png', fullPage: false });
    if (process.env.SHOT && w === 360) { await p.evaluate(() => { const c = document.querySelector('#supporter-extras .ss-card'); c.scrollTop = c.scrollHeight; }); await p.screenshot({ path: process.env.SHOT + '/pass-extras-bottom.png' }); await p.evaluate(() => { document.querySelector('#supporter-extras .ss-card').scrollTop = 0; }); }
    await click('#se-auras [data-pick="aura:eclipse"]');
    check(!(await p.getAttribute('#se-av img', 'data-aura')), `${tag}: tapping the aura again takes the preview off`);
    check((await p.locator('#se-equip').count()) === 0 && (await p.locator('#se-name .nc').count()) === 0, `${tag}: there is no Equip button and the name starts plain`);
    await click('#se-grid [data-pick="names:golden"]');
    if (process.env.SHOT && w === 360) await p.screenshot({ path: process.env.SHOT + '/pass-extras-names.png' });
    check((await T('store')).supporterNameColor === 'golden' && (await p.locator('#se-name .nc-golden').count()) === 1, `${tag}: tapping the golden name colour equips it at once and the preview glows`);
    const nameFit = await p.evaluate(() => { const r = document.querySelector('#se-name').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 0.5; });
    check(nameFit, `${tag}: the preview name fits the screen`);
    check((await T('setExtras', { supporterFrame: 24, supporterAura: 'eclipse' })) === true && !(await T('store')).supporterFrame && !(await T('store')).supporterAura, `${tag}: the page can no longer store a Founders border or aura`);
    // the look that goes into the room
    const look = await T('roomLook');
    check(look.supporter === true && look.nameColor === 'golden' && !('avatarAura' in look), `${tag}: the room entry carries the supporter flag and name colour (the aura goes in with the avatar's normal look)`);
    // nameHtml for everyone else
    const html = await p.evaluate(() => ({ plain: window.T.nameHtml({ name: '<b>Bo</b>' }), medal: window.T.nameHtml({ name: 'Al', supporter: true }), full: window.T.nameHtml({ name: 'Al', supporter: true, nameColor: 'golden' }), spoof: window.T.nameHtml({ name: 'Al', supporter: true, nameColor: '"><script>' }), colourOnly: window.T.nameHtml({ name: 'Al', nameColor: 'golden' }), bot: window.T.nameHtml({ name: 'Rex', supporter: true, nameColor: 'golden', isBot: true }), human: window.T.nameHtml({ name: 'Rex', supporter: true, nameColor: 'golden', isBot: false }), none: window.T.nameHtml(undefined, 'Gone') }));
    check(html.plain === '&lt;b&gt;Bo&lt;/b&gt;', `${tag}: a plain name is escaped and unchanged`);
    check(html.medal === 'Al' && html.full === '<span class="nmw"><span class="nt nc nc-golden">Al</span></span>' && !/<img|medal/.test(html.full), `${tag}: there is no medal; a colour wraps the name, and a supporter with no colour looks like everyone else`);
    check(!/script/.test(html.spoof) && html.spoof === 'Al', `${tag}: a made-up colour id is ignored`);
    check(html.colourOnly === 'Al' && html.none === 'Gone', `${tag}: a colour without the pass flag shows nothing, and a missing player shows the fallback`);
    // the name colour picked on a game's Edit card is for that game only: the saved colour is never touched, and a new game starts from it again
    await T('setExtras', { supporterNameColor: 'sky' });
    check((await T('equipped')) === 'sky', `${tag}: with nothing picked for this game the saved colour (Sky) is worn`);
    check((await T('gameName', 'rose')) === true && (await T('equipped')) === 'rose' && (await T('roomLook')).nameColor === 'rose' && (await T('store')).supporterNameColor === 'sky', `${tag}: a game-only pick (Rose) goes into the room entry and leaves the saved colour alone`);
    check((await T('gameName', '')) === true && (await T('equipped')) === '' && (await T('roomLook')).nameColor === null && (await T('roomLook')).supporter === true, `${tag}: None for this game takes the colour off but keeps the supporter flag`);
    check((await T('gameName', '"><x')) === false && (await T('equipped')) === '', `${tag}: a made-up game colour is refused`);
    await T('resetGame');
    check((await T('equipped')) === 'sky', `${tag}: a new game goes back to the saved colour`);
    await T('setExtras', { supporterNameColor: 'golden' });
    check(html.bot === 'Rex' && html.human.includes('nc-golden'), `${tag}: a bot never shows a name colour (even with the flags on its entry); a human seat still does`);
    await click('#supporter-extras .ss-x');
    check((await p.locator('#supporter-extras').count()) === 0, `${tag}: the sheet closes`);
    // 5c) the real purchase pop-up: a second tap while it is open does not stack another, and Buy Now only counts once
    const rp = await p.evaluate(async () => {
      const first = window.T.realPurchase({ title: 'X', price: '$1' });
      const second = await window.T.realPurchase({ title: 'X', price: '$1' });
      const open = document.querySelectorAll('#fake-purchase-overlay').length;
      const buy = document.querySelector('.fake-purchase-buy-btn');
      for (let i = 0; i < 5; i++) buy.click();
      const result = await first;
      return { second, open, result, left: document.querySelectorAll('#fake-purchase-overlay').length };
    });
    check(rp.second === false && rp.open === 1 && rp.result === true && rp.left === 0, `${tag}: a second purchase pop-up never stacks, and five taps on Buy Now complete it once`);
    // 6) buy again adds time on top
    const before = await T('days'); await click('#supporter-pass-box [data-sp-open]'); await click('#ss-buy');
    const after = await T('days'); check(after >= before + 360, `${tag}: buying again adds time on top (${before} -> ${after} days)`);
    // 7) double coins: no ad for supporters
    const ads0 = await T('ads'); check((await T('adOrPass')) === true && (await T('ads')) === ads0, `${tag}: a supporter's double coins plays no ad`);
    // 8) expired pass
    await T('setOffset', 800 * 86400000); await T('render');
    check((await T('roomLook')).supporter === null && (await T('roomLook')).nameColor === null && (await T('setExtras', { supporterNameColor: 'golden' })) === false, `${tag}: after the pass runs out the extras are refused and the room entry is empty`);
    check(!(await T('isSupporter')) && (await T('adOrPass')) === true && (await T('ads')) === ads0 + 1, `${tag}: after the pass runs out the ad comes back`);
    check((await p.$eval('#pass-pull-btn', (e) => e.disabled && e.classList.contains('locked'))) && (await T('claim')) === '' && /Get the pass/.test(await p.textContent('#supporter-pass-box')), `${tag}: an expired pass gets no pull and the card offers the pass again`);
    check(!errors.length, `${tag}: no page errors${errors.length ? ' - ' + errors[0] : ''}`);
    await p.close();
  }
  await b.close(); srv.close();
  console.log(failed ? `\n${failed} supporter pass check(s) failed` : '\nAll supporter pass checks passed');
  process.exitCode = failed ? 1 : 0;
});
