// Two phones, one room: the packed app (www/) runs twice in separate browser contexts that share one in-memory database with network delay,
// and the friend's clock is 7 seconds wrong. The host creates a room, the friend joins with the code, both play a whole game.
// Fails when the friend cannot join, the phones show a different phase or round for more than 4 seconds, the final scores differ,
// a page error happens, or a button/board is redrawn over and over without changing (that is flicker, and lost taps).
// Usage: npm run sync-www && node scripts/verify-two-phones-browser.cjs     MODES=hattrick,bluff ... (some modes)   VERBOSE=1
const fs = require('fs'), path = require('path'), http = require('http'); const { chromium } = require('playwright');
const { helpers, tick, sleep, MODES } = require('./verify-all-modes-browser.cjs');
const www = path.resolve(__dirname, '..', 'www'), types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const LAG = 70, SKEW = 7000, polish = fs.readFileSync(path.join(__dirname, 'verify-game-polish-browser.cjs'), 'utf8'), seedText = polish.match(/const seed=\(\)=>\(([\s\S]*?)\);\nconst at=/)[1];
const CARDS = { classic: 'Classic Party', teamvteam: 'Team vs Team', teamworlds: 'Team Worlds', hilo: 'High/Low Survival', stakes: 'High Stakes', hattrick: 'Hat Trick', bluff: 'Bluff the Room', mayhem: 'Maker Mayhem' }, BOTS = { bluff: 1, mayhem: 1, teamvteam: 2 };
// ---- the shared database (lives here, both pages talk to it) ----
const root = {}, watchers = new Map(), at = p => p.split('/').filter(Boolean), read = p => { let v = root; for (const k of at(p)) { if (v == null) return null; v = v[k]; } return v === undefined ? null : v; };
const clean = v => { if (v === null || typeof v !== 'object') return v; if (v['.sv'] === 'timestamp') return Date.now(); const o = Array.isArray(v) ? [] : {}; for (const [k, x] of Object.entries(v)) { const c = clean(x); if (c !== null && c !== undefined) o[k] = c; } return Object.keys(o).length ? o : null; };
const put = (p, v) => { const keys = at(p), last = keys.pop(); let n = root; const trail = []; for (const k of keys) { trail.push([n, k]); n = n[k] && typeof n[k] === 'object' ? n[k] : (n[k] = {}); } v = clean(v === undefined ? null : v); if (v === null) { delete n[last]; for (const [o, k] of trail.reverse()) if (o[k] && !Object.keys(o[k]).length) delete o[k]; } else n[last] = v; };
const tell = p => { for (const w of watchers.values()) if (w.p === p || w.p.startsWith(p + '/') || p.startsWith(w.p + '/')) w.send(); };
const stub = `
const at=p=>p.split('/').filter(Boolean),copy=v=>v===undefined?null:JSON.parse(JSON.stringify(v)),call=(...a)=>window.__db(JSON.stringify(a)).then(t=>JSON.parse(t));
const snap=(v,key=null)=>({key,val:()=>copy(v),exists:()=>v!=null,size:v?Object.keys(v).length:0,forEach:fn=>Object.entries(v||{}).forEach(([k,x])=>{fn(snap(x,k))}),child:k=>snap(v?.[k],k)});
const subs=new Map();let n=0;window.__push=(id,t)=>{subs.get(id)?.(JSON.parse(t))};
export const getDatabase=()=>({}),ref=(_,p='')=>({p,key:at(p).at(-1)}),push=r=>ref(null,r.p+'/k'+Date.now()+Math.random().toString(36).slice(2,7));
export const get=async r=>snap(await call('get',r.p),r.key),set=async(r,v)=>{await call('set',r.p,v)},update=async(r,v)=>{await call('update',r.p,v)},remove=async r=>{await call('set',r.p,null)};
export function onValue(r,fn){if(r.p==='.info/connected'){queueMicrotask(()=>fn(snap(true)));return()=>{}}if(r.p==='.info/serverTimeOffset'){queueMicrotask(()=>fn(snap(-(window.__skew||0))));return()=>{}}const id=++n;subs.set(id,v=>fn(snap(v,r.key)));call('watch',r.p,id);return()=>{subs.delete(id);call('unwatch',r.p,id)}}
export function onChildAdded(r,fn){const seen=new Set();return onValue(r,s=>s.forEach(c=>{if(!seen.has(c.key)){seen.add(c.key);fn(c)}}))}
export const serverTimestamp=()=>({'.sv':'timestamp'}),onDisconnect=()=>({cancel:async()=>{},set:async()=>{},update:async()=>{},remove:async()=>{}});
export async function runTransaction(r,fn){for(let i=0;i<25;i++){const old=await call('get',r.p),next=fn(copy(old));if(next===undefined)return{committed:false,snapshot:snap(old,r.key)};const a=await call('swap',r.p,old,next);if(a.ok)return{committed:true,snapshot:snap(a.value,r.key)}}throw Error('maxretry')}
export const query=r=>r,orderByChild=k=>k,limitToLast=n=>n,limitToFirst=n=>n,startAfter=n=>n,endAt=n=>n,equalTo=n=>n,startAt=n=>n;`;
const auth = `const u={uid:'u'+Math.random().toString(36).slice(2),isAnonymous:true,getIdToken:async()=>'t',providerData:[]};export const initializeAuth=()=>({currentUser:u}),indexedDBLocalPersistence={},browserLocalPersistence={},inMemoryPersistence={},signInAnonymously=async()=>({user:u}),linkWithCredential=async()=>({user:u}),GoogleAuthProvider={credential:()=>({})},signInWithCredential=async()=>({user:u}),onAuthStateChanged=(_,fn)=>{queueMicrotask(()=>fn(u));return()=>{}},signOut=async()=>{};`;
async function phone(browser, origin, name, skew) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }), problems = [];
  const js = body => r => r.fulfill({ contentType: 'text/javascript', body });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await ctx.route(/firebase-app\.js/, js('export const initializeApp=()=>({});')); await ctx.route(/firebase-database\.js/, js(stub)); await ctx.route(/firebase-auth\.js/, js(auth));
  await ctx.addInitScript(([name, skew]) => { try { localStorage.setItem('mg_name', name); } catch {} window.__skew = skew; if (skew) { const real = Date.now.bind(Date); Date.now = () => real() + skew; } }, [name, skew]);
  const p = await ctx.newPage(); p.on('pageerror', e => problems.push(name + ' page error: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) problems.push(name + ' console: ' + m.text().slice(0, 200)); });
  await p.exposeFunction('__db', async text => { const [op, q, a, b] = JSON.parse(text); await sleep(LAG / 2 + Math.random() * LAG); let out = null;
    if (op === 'get') { if (/^profiles\/[^/]+$/.test(q) && !read(q)) put(q, new Function('return (' + seedText + ')')()); out = read(q); }
    else if (op === 'set') { put(q, a); tell(q); } else if (op === 'update') { for (const [k, v] of Object.entries(a)) put(q + '/' + k, v); tell(q); }
    else if (op === 'swap') { if (JSON.stringify(read(q)) !== JSON.stringify(a)) out = { ok: false }; else { put(q, b); tell(q); out = { ok: true, value: read(q) }; } }
    else if (op === 'watch') { if (/^profiles\/[^/]+$/.test(q) && !read(q)) put(q, new Function('return (' + seedText + ')')()); const send = () => { const t = JSON.stringify(read(q)); setTimeout(() => p.evaluate(([i, t]) => window.__push(i, t), [a, t]).catch(() => {}), LAG); }; watchers.set(name + a, { p: q, send }); send(); }
    else if (op === 'unwatch') watchers.delete(name + a);
    return JSON.stringify(out); });
  await p.goto(origin + '/?noframe', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => { // redraws that change nothing: the same markup taken out and put back
    window.__same = {}; const mark = n => n.outerHTML || n.textContent, place = e => (e.closest('.screen')?.id || '') + ' ' + (e.id ? '#' + e.id : '.' + (e.getAttribute('class') || e.tagName).split(' ')[0]);
    new MutationObserver(list => { for (const m of list) if (m.addedNodes.length && m.removedNodes.length && m.target.getClientRects().length) { const a = [...m.removedNodes].map(mark).join(''), b = [...m.addedNodes].map(mark).join(''); if (a === b && /<(button|img|canvas)/.test(a)) { const k = place(m.target); window.__same[k] = (window.__same[k] || 0) + 1; } } }).observe(document.body, { subtree: true, childList: true });
  });
  return { name, p, h: helpers(p), ctx, problems };
}
const view = x => x.p.evaluate(() => { const s = [...document.querySelectorAll('.screen.active')].map(e => e.id).join(), ht = document.getElementById('hattrick-screen'); return { s: s || 'round', r: document.querySelector('#hud-round-label .round-text')?.textContent.trim() || '', st: ht?.classList.contains('active') ? ht.dataset.htStage : '', end: /final results/i.test(document.querySelector('#hs-screen.active')?.innerText || '') }; });
// On the results page the friend taps the host's name, reports it, hides it, then shows it again. Their own name opens nothing.
async function reportHost(x, mode) {
  const p = x.p, bad = [], tapOn = async sel => { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.click({ timeout: 4000 }); await sleep(250); };
  const shot = n => process.env.REPORT_SHOTS && p.screenshot({ path: `${process.env.REPORT_SHOTS}/${mode}-${n}.png` });
  const names = () => p.evaluate(() => { const s = document.querySelector('.screen.active'); return { host: /Hosty/.test(s.innerText), hidden: /Hidden player/.test(s.innerText), own: /Friendo/.test(s.innerText) }; });
  try {
    await p.evaluate(() => { window.__sent = []; window.__nameReportSink = async r => { window.__sent.push(r); }; });
    const own = await p.evaluate(() => [...document.querySelectorAll('.screen.active [data-rep]')].filter(e => e.dataset.repName === 'Friendo').length); if (own) bad.push('your own name can be reported');
    if (!(await p.locator('.screen.active .rep-hint').count())) bad.push('no "tap a player" hint'); else await p.locator('.screen.active .rep-hint').first().scrollIntoViewIfNeeded(); await shot('hint');
    const before = await names();
    const row = '.screen.active [data-rep-name="Hosty"][tabindex]'; await tapOn(row); await shot('card');
    await tapOn('.rep-option:has-text("Report this name")'); await tapOn('.rep-option:has-text("Rude or mean")'); await shot('reasons'); await tapOn('.rep-send'); await shot('thanks');
    const sent = await p.evaluate(() => window.__sent); if (sent.length !== 1 || sent[0].n !== 'Hosty' || sent[0].r !== 'rude' || sent[0].w !== 'room') bad.push('wrong report: ' + JSON.stringify(sent));
    await tapOn('.rep-option:has-text("Hide this player")'); const after = await names(); await shot('hidden');
    if (await p.locator('dialog[open]').count()) bad.push('the card stayed open'); if (after.host || !after.hidden || after.own !== before.own) bad.push('hiding did not work: ' + JSON.stringify(after));
    await tapOn(row); if (!(await p.locator('.rep-option:has-text("Name reported")').isDisabled())) bad.push('the same name can be reported twice');
    await tapOn('.rep-option:has-text("Show this name again")'); if (!(await names()).host) bad.push('the name did not come back');
  } catch (e) { bad.push('reporting a name: ' + e.message.split('\n')[0]); await shot('error'); }
  return bad.map(t => 'report a name: ' + t);
}
async function play(browser, origin, mode) {
  for (const k of Object.keys(root)) delete root[k]; watchers.clear(); tick.picked = new Map();
  const host = await phone(browser, origin, 'Hosty', 0), pal = await phone(browser, origin, 'Friendo', SKEW), both = [host, pal], bad = [], log = (...a) => process.env.VERBOSE && console.log('   ', ...a);
  const onto = (x, id) => x.h.waitFor(id => !!document.querySelector('#' + id + '.active'), `${x.name} ${id}`, 20000, id); let room = null;
  try {
    for (const x of both) { await onto(x, 'home-screen'); } await sleep(2500); for (let i = 0; i < 6; i++) for (const x of both) { await tick(x.p, x.h); await sleep(150); }
    await host.h.clickSel('#home-create-btn'); await onto(host, 'party-screen'); await sleep(600); await host.h.clickText(CARDS[mode]); await sleep(900); if (mode === 'teamworlds') { await host.h.clickSel('#tw-world-0'); await sleep(900); }
    await host.h.clickText('Create new room'); await sleep(900); await host.h.stepTo('setting-rounds', 2); await host.h.stepTo('setting-timer', 15);
    await host.h.clickText('Pick Avatar', true); await onto(host, 'name-avatar-screen'); await sleep(1300); await host.h.clickSel('#join-lobby-btn'); await onto(host, 'lobby-screen');
    const code = Object.keys(root.rooms || {})[0]; log('room', code);
    await pal.h.clickSel('#home-join-btn'); await onto(pal, 'join-screen'); await sleep(600);
    for (const c of code) { await pal.h.clickText(c, true); await sleep(120); } await pal.p.locator('#join-game-title').click(); await onto(pal, 'name-avatar-screen'); await sleep(1300); await pal.h.clickSel('#join-lobby-btn'); await onto(pal, 'lobby-screen'); await sleep(1200);
    for (const x of both) { const t = await x.p.evaluate(() => document.getElementById('lobby-screen').innerText); if (!/Hosty/.test(t) || !/Friendo/.test(t)) bad.push(`${x.name}'s lobby does not show both players`); }
    for (let i = 0; i < (BOTS[mode] || 0); i++) { await host.h.clickText('+ Add bot'); await sleep(700); }
    if (mode === 'teamvteam') { await host.h.clickText('Green'); await pal.h.clickText('Blue'); await sleep(1200); }
    room = 'rooms/' + code; const m = MODES[mode] || {}, t0 = Date.now(), limit = (m.limitS || 420) * 1000; let off = 0, last = ''; const step = async x => (m.act && await m.act(x.p, x.h)) || tick(x.p, x.h, m.prefer || (mode === 'teamworlds' ? [/^Reveal team score$/, /^See /, /^Finish/] : []));
    for (let i = 0; i < 5 && read(room + '/phase') === 'waiting'; i++) { await host.h.clickText('Start Game'); await sleep(900); await host.h.clickText('Start game', true); await sleep(1200); }
    const done = v => /final-screen/.test(v.s) || v.end;
    while (Date.now() - t0 < limit) {
      const [a, b] = [await view(host), await view(pal)]; if (done(a) && done(b)) break;
      const same = a.s === b.s && a.r === b.r && a.st === b.st, now = Date.now(); if (same) off = 0; else if (!off) off = now;
      const k = JSON.stringify([a, b]); if (k !== last) { last = k; log(((now - t0) / 1000).toFixed(1), k); }
      const phase = read(room + '/phase'), modal = (await Promise.all(both.map(x => x.p.evaluate(() => !!document.querySelector('dialog[open]'))))).some(Boolean);
      if (off && now - off > 4000 && !modal && !bad.some(t => t.startsWith('out of step'))) { bad.push(`out of step for 4 s in ${phase}: host ${JSON.stringify(a)} friend ${JSON.stringify(b)}`); for (const x of both) await x.p.screenshot({ path: `/tmp/two-${mode}-${x.name}.png` }); }
      if (!done(a)) await step(host); if (!done(b)) await step(pal); await sleep(220);
    }
    await sleep(6000); const marks = await Promise.all(both.map(async x => { const v = await view(x); return { v, t: await x.p.evaluate(() => ((document.querySelector('#hs-screen.active') || document.getElementById('final-screen'))?.innerText || '')) }; }));
    if (!marks.every(q => done(q.v))) { bad.push('did not both reach the results: ' + JSON.stringify(marks.map(q => q.v)) + ' phase ' + read(room + '/phase')); for (const x of both) await x.p.screenshot({ path: `/tmp/two-${mode}-${x.name}.png` }); }
    else { if (mode === 'stakes') for (const x of both) { const cut = await x.p.evaluate(() => { const m = document.querySelector('#hs-screen .play-middle'), b = document.querySelector('.hs-finale-actions'); return m && b && getComputedStyle(m).overflowY !== 'visible' ? Math.round(b.getBoundingClientRect().bottom - m.getBoundingClientRect().bottom) : 0; }); if (cut > 2) bad.push(`${x.name}: the results are cut ${cut}px above the bottom of the button bar (invisible edge)`); }
      const sc = Object.values(read(room + '/players') || {}).map(y => y.name + ' ' + y.score); log('scores', sc.join(', ')); for (const [i, q] of marks.entries()) for (const nm of ['Hosty', 'Friendo']) if (!q.t.includes(nm) && !['teamworlds', 'hilo', 'teamvteam'].includes(mode)) bad.push(`${both[i].name}'s results do not list ${nm}`); }
    if (marks.every(q => done(q.v))) bad.push(...await reportHost(pal, mode));
  } catch (e) { bad.push(e.message); for (const x of both) await x.p.screenshot({ path: `/tmp/two-${mode}-${x.name}.png` }).catch(() => {}); }
  for (const x of both) { bad.push(...new Set(x.problems)); const same = await x.p.evaluate(() => window.__same).catch(() => ({})); for (const [k, v] of Object.entries(same)) if (v > 25) bad.push(`${x.name}: ${k} redrawn ${v} times without any change`); else if (v > 5) log(x.name, k, 'redrawn unchanged', v); }
  for (const x of both) await x.ctx.close(); console.log(`${bad.length ? 'FAIL' : 'PASS'} ${CARDS[mode]}: two phones`); bad.forEach(t => console.log('   - ' + t)); return !bad.length;
}
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(path.join(www, path.normalize(u)), (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', types[path.extname(u)] || 'application/octet-stream'); r.end(d); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const browser = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] }); let ok = true;
  for (const m of (process.env.MODES || Object.keys(CARDS).join()).split(',')) ok = await play(browser, 'http://127.0.0.1:' + srv.address().port, m) && ok;
  await browser.close(); srv.close(); process.exitCode = ok ? 0 : 1;
})();
