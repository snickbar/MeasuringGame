// Guard: player cards must keep wearing the player's equipped frame. Run after ANY change to card layout, borders, glows or
// player-card CSS. It checks (1) every card template still renders the frame, and (2) in a real browser the frame picture is
// drawn, visible and not covered or turned off by another rule, on every kind of card.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'); let failed = 0;
const fail = (m) => { failed++; console.error('FAIL', m); }, ok = (m) => console.log('ok  ', m);

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const lines = html.split('\n');
const needs = [
  ['class="hs-pl${', ['hsFrameCls(', 'hsFrameArt(']],
  ['class="tw-qs-half', ['hsFrameCls(', 'hsFrameArt(']],
  ['class="dc-card dc-hot tw-sumrow hl-sumplayer', ['hsFrameCls(', 'hsFrameArt(']],
  ['class="hs-final-row', ['playerFrameArt(', 'frameEdgeHtml(']],
];
for (const [marker, calls] of needs) {
  const hits = lines.filter((l) => l.includes(marker) && l.includes('${'));
  if (!hits.length) { fail(`no template found for ${marker}`); continue; }
  const text = hits.join('\n') + lines.slice(0).join('\n').slice(0, 0);
  // the frame art may be on the next line or two of the same template
  let good = true;
  for (const l of hits) {
    const i = lines.indexOf(l), block = lines.slice(i, i + 4).join('\n');
    if (!calls.every((c) => block.includes(c))) good = false;
  }
  good ? ok(`${marker} template renders the frame`) : fail(`${marker} template no longer calls ${calls.join(' + ')}`);
}
{ const bl = fs.readFileSync(path.join(root, 'anim', 'bluff-ui.mjs'), 'utf8'), n = (bl.match(/customFrameEdge\(/g) || []).length, m = (bl.match(/customFrameClass\(/g) || []).length;
  n >= 3 && m >= 2 ? ok(`Bluff cards still draw the frame (${n} frame art, ${m} frame class)`) : fail(`Bluff card templates lost their frame (${n} frame art calls, ${m} frame class calls)`); }
{ const ht = fs.readFileSync(path.join(root, 'anim', 'hat-trick-ui.mjs'), 'utf8'), n = (ht.match(/\$\{frameArt\(p\)\}/g) || []).length, m = (ht.match(/\$\{frameCls\(/g) || []).length;
  n >= 2 && m >= 3 ? ok(`Hat Trick cards and rows still draw the frame (${n} frame art, ${m} frame class)`) : fail(`Hat Trick templates lost their frame (${n} frame art calls, ${m} frame class calls)`); }
for (const [name, re, min] of [['score cards', /showPlayerFrame\(box,/g, 2], ['lobby cards', /showPlayerFrame\(li,/g, 2]]) {
  const n = (html.match(re) || []).length; n >= min ? ok(`${name} still call showPlayerFrame (${n})`) : fail(`${name}: showPlayerFrame calls dropped to ${n}`);
}
// No stylesheet may switch the frame art off or hide it.
const css = [path.join(root, 'index.html'), ...fs.readdirSync(path.join(root, 'anim')).filter((f) => f.endsWith('.css')).map((f) => path.join(root, 'anim', f))];
for (const f of css) {
  const t = fs.readFileSync(f, 'utf8');
  for (const chunk of t.split('}')) {
    const i = chunk.lastIndexOf('{'); if (i < 0) continue;
    const sel = chunk.slice(Math.max(0, chunk.lastIndexOf('\n', i - 1)), i).trim(), body = chunk.slice(i + 1);
    if (!sel.includes('.player-frame-art') || sel.length > 300) continue;
    if (/display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?![.\d])|border-image\s*:\s*none/.test(body) && !/avatar|picker|\[hidden\]/.test(sel)) fail(`${path.basename(f)}: "${sel}" hides the frame art`);
  }
}

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 392, height: 830 } });
  await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(`http://localhost:${srv.address().port}/index.html`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2000);
  const frameId=Number(process.env.FRAME_TEST_ID||1);
  if(!Number.isInteger(frameId)||frameId<1||!fs.existsSync(path.join(root,'anim/player-frames/equipped-'+frameId+'.webp')))throw Error('Invalid frame test ID');
  const res = await p.evaluate(async (frameId) => {
    const picture=new Image();picture.src=location.origin+'/anim/player-frames/equipped-'+frameId+'.webp';await picture.decode();
    const out = []; const art = '<span class="player-frame-art" style="--player-frame-art:url(' + location.origin + '/anim/player-frames/equipped-' + frameId + '.webp)"></span>';
    document.querySelectorAll('.screen.active').forEach((e) => e.classList.remove('active'));
    const hud = document.getElementById('hud'); hud.classList.add('active'); hud.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff;display:block';
    const qv = document.getElementById('question-view'); qv.classList.add('active', 'tw-mode'); qv.style.display = 'block';
    const lobbyScreen = document.getElementById('lobby-screen'), lobbyList = document.getElementById('player-list');
    lobbyScreen.classList.add('active');   // without .active the lobby card has no size and every check on it would pass on an empty box
    lobbyScreen.style.cssText = 'position:fixed;left:0;top:0;width:392px;z-index:99999;display:block'; lobbyList.style.display = 'block';
    const bluffScreen = document.getElementById('bluff-screen'), bluffContent = document.getElementById('bluff-content'), finalScreen = document.getElementById('final-screen'), finalList = document.getElementById('final-list');
    if (bluffScreen) bluffScreen.style.cssText = 'position:fixed;left:0;top:0;width:392px;z-index:99999;display:block';
    if (finalScreen) { finalScreen.classList.add('bluff-final'); finalScreen.style.cssText = 'position:fixed;left:0;top:0;width:392px;z-index:99999;display:block'; }
    const cases = [
      ['Mayhem Maker card', '<div class="mm-player player-frame-host">X' + art + '</div>', hud],
      ['Mayhem answer / standings card', '<div class="mm-player mm-answer player-frame-host">X' + art + '</div>', hud],
      ['Mayhem winning answer glow', '<div class="mm-result-reveal mm-winning-answer"><div class="mm-player mm-answer closest player-frame-host">X' + art + '</div></div>', hud],
      ['Mayhem answer pyramid mini card', '<div class="mm-pyramid"><div class="mm-pyramid-row"><div class="mm-mini player-frame-host">X' + art + '</div></div></div>', hud],
      ['Mayhem up-next paper', '<div class="mm-paper mm-opening player-frame-host">X' + art + '</div>', hud],
      ['Mayhem winner big card', '<div class="mm-winners"><div class="mm-result-reveal mm-winning-answer"><div class="mm-player mm-answer closest mm-winner-card player-frame-host">X' + art + '</div></div></div>', hud],
      ['Mayhem animated leaderboard card', '<div class="mm-rank-entry"><div class="mm-player mm-answer mm-summary-player player-frame-host">X' + art + '</div><span class="mm-score">5</span></div>', hud],
      ['Hat Trick player card', '<div class="ht"><div class="ht-pl player-frame-host">X' + art + '</div></div>', hud],
      ['Hat Trick player card, right answer', '<div class="ht"><div class="ht-pl me hot hit player-frame-host">X' + art + '</div></div>', hud],
      ['Hat Trick player card, missed', '<div class="ht"><div class="ht-pl miss player-frame-host">X' + art + '</div></div>', hud],
      ['Hat Trick player card, 10 players on a short phone', '<div class="ht" data-tight="5"><div class="ht-board many crowd full"><div class="ht-pl player-frame-host">X' + art + '</div></div></div>', hud],
      ['Hat Trick summary row', '<div class="ht"><div class="ht-rows"><div class="ht-row hit me player-frame-host">X' + art + '</div></div></div>', hud],
      ['High Stakes card', '<div class="hs-pl player-frame-host">X' + art + '</div>', hud],
      ['High Stakes card, your turn', '<div class="hs-pl turn player-frame-host">X' + art + '</div>', hud],
      ['High/Low player card', '<div class="tw-qs-half player-frame-host hl-mine hl-mine-high">X' + art + '</div>', qv],
      ['High/Low summary card', '<div class="tw-sum hl-summary"><div class="dc-card dc-hot tw-sumrow hl-sumplayer player-frame-host">X' + art + '</div></div>', hud],
      ['High/Low reveal card', '<div class="hl-ocean-reveal"><div class="rs-player player-frame-host">X' + art + '</div></div>', hud],
      ['Score card', '<div class="score-card player-frame-host">X' + art + '</div>', hud],
      ['High Stakes final row', '<div class="hs-final-row player-frame-host">X' + art + '</div>', hud],
      ['Lobby card', '<li class="lobby-player-card player-frame-host">X' + art + '</li>', lobbyList],
      ['Bluff player card', '<div class="hs-pl bl-player bl-custom-frame player-frame-host">X' + art + '</div>', bluffContent],
      ['Bluff player card, your turn', '<div class="hs-pl bl-player bl-custom-frame turn player-frame-host">X' + art + '</div>', bluffContent],
      ['Bluff standings row', '<div class="hs-srow bl-standing bl-custom-frame player-frame-host">X' + art + '</div>', bluffContent],
      ['Bluff final card', '<ul style="margin:0;padding:0;list-style:none"><li class="final-row bl-final-card bl-custom-frame player-frame-host">X' + art + '</li></ul>', finalList],
    ];
    for (const [name, markup, parent] of cases) {
      const box = document.createElement('div'); box.style.cssText = 'width:150px;height:110px;margin:6px;position:relative'; box.innerHTML = markup; parent.appendChild(box);
      const host = box.querySelector('.player-frame-host'), a = box.querySelector('.player-frame-art'), cs = getComputedStyle(a), hr = host.getBoundingClientRect(), ar = a.getBoundingClientRect();
      out.push({ name, display: cs.display, visibility: cs.visibility, opacity: cs.opacity, pos: cs.position, img: cs.borderImageSource, edge: cs.borderTopWidth,
        covers: ar.width >= hr.width - 6 && ar.height >= hr.height - 6, dbg: [hr.width, hr.height, ar.width, ar.height].map(Math.round).join('x'), hostPos: getComputedStyle(host).position, z: cs.zIndex });
    }
    return out;
  }, frameId);
  for (const r of res) {
    const bad = [];
    if (r.display === 'none') bad.push('display:none'); if (r.visibility !== 'visible') bad.push('hidden'); if (+r.opacity < 1) bad.push('faded');
    if (r.pos !== 'absolute') bad.push('not positioned over the card'); if (!/url\(/.test(r.img)) bad.push('no frame picture (border-image lost)');
    if (!(parseFloat(r.edge) > 0)) bad.push('zero-width border'); if (!r.covers) bad.push('does not cover the card ' + r.dbg); if (r.hostPos === 'static') bad.push('card is not a positioning parent');
    bad.length ? fail(`${r.name}: ${bad.join(', ')}`) : ok(`${r.name}: frame drawn`);
  }
  // Every border picture may have empty (transparent) margin; on score and lobby cards the art must be pushed out by that margin so no border sits inside its card.
  const margins = await p.evaluate(async () => {
    const out = [], hud = document.getElementById('hud'), list = document.getElementById('player-list');
    const catalog = [...Array(30).keys()];
    for (const id of catalog) {
      const im = new Image(); im.src = location.origin + '/anim/player-frames/equipped-' + id + '.webp';
      try { await im.decode(); } catch { continue; }
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let left = c.width, top = c.height, right = 0, bottom = 0;
      for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) if (d[(yy * c.width + xx) * 4 + 3] > 40) { left = Math.min(left, xx); top = Math.min(top, yy); right = Math.max(right, xx + 1); bottom = Math.max(bottom, yy + 1); }
      const empty = { left, top, right: c.width - right, bottom: c.height - bottom };
      const slice = id === 24 ? 28 : 38;
      for (const [name, markup, parent] of [['Score card', '<div class="score-card player-frame-host">X', hud], ['Lobby card', '<li class="lobby-player-card player-frame-host">X', list]]) {
        const box = document.createElement('div'); box.style.cssText = 'width:150px;height:110px;margin:6px;position:relative';
        box.innerHTML = markup + '<span class="player-frame-art" data-pf="' + id + '|3" style="--player-frame-art:url(' + location.origin + '/anim/player-frames/equipped-' + id + '.webp)"></span>' + (name === 'Score card' ? '</div>' : '</li>'); parent.appendChild(box);
        const host = box.querySelector('.player-frame-host'), a = box.querySelector('.player-frame-art'), edge = parseFloat(getComputedStyle(a).borderTopWidth), hr = host.getBoundingClientRect(), ar = a.getBoundingClientRect();
        const k = hr.width / (host.offsetWidth || 1);   // cards can be scaled by the layout: measure in the card's own pixels
        const shift = { left: (hr.left - ar.left) / k, top: (hr.top - ar.top) / k, right: (ar.right - hr.right) / k, bottom: (ar.bottom - hr.bottom) / k };
        for (const side of ['left', 'top', 'right', 'bottom']) out.push({ id, name, side, need: empty[side] * edge / slice, shift: shift[side] });
        box.remove();
      }
    }
    return out;
  });
  for (const m of margins) if (m.need > 1.2) (Math.abs(m.shift - m.need) <= 0.75 ? ok(`${m.name}: border ${m.id} is flush with the card on the ${m.side} (its empty margin ${m.need.toFixed(1)}px is cancelled)`) : fail(`${m.name}: border ${m.id} sits ${(m.need - m.shift).toFixed(1)}px inside the card on the ${m.side} (its empty margin is not cancelled)`));
  ok(`checked the empty margin of ${new Set(margins.map((m) => m.id)).size} border pictures`);
  await b.close(); srv.close(); console.log(failed ? `\n${failed} frame check(s) FAILED` : '\nAll frame checks passed'); process.exit(failed ? 1 : 0);
});
