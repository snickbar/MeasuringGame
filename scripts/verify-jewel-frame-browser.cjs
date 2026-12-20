// The Founders border "Jewel Setting" (frame 24): its recolouring, using the real tintFrame code from index.html in a real browser.
//  - the gold (band, claws, cups) takes the player's colour, so the border is different in every game like all the others
//  - the gems (ruby, sapphire, emerald, amethyst) and the pearls keep their own colours, whatever the player's colour is
//  - ordinary players can never pick or earn it (canUsePlayerFrame), and the picture exists at the game's border size (160 x 192)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'); let failed = 0;
const fail = (m) => { failed++; console.error('FAIL', m); }, ok = (m) => console.log('ok  ', m), check = (c, m) => (c ? ok(m) : fail(m));
const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const between = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error('marker not found: ' + a); return src.slice(i, j); };
const code = between('  const FRAME_TINTS = [', '  installAuras(FRAME_TINTS)') + between('  const tintedFrames = new Map()', '  function frameEdgeHtml(id, fi) {');
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.png': 'image/png' };
const page = `<!doctype html><meta charset="utf8"><script type="module">
import { shadedPalette, shinyFrames, isSupporterFrame, canUsePlayerFrame, playerFrameCatalog } from '/anim/player-frames.mjs';
${code.replace(/^\s*installAuras.*$/m, '')}
const stats = async (fi) => {
  await tintFrame(24, fi);
  const url = tintedFrames.get('24|' + fi), im = new Image(); im.src = url; await im.decode();
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data; const out = { gold: 0, red: 0, green: 0, blue: 0, purple: 0, white: 0, bandBlueish: 0, size: [im.width, im.height] };
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), span = mx - mn;
    if (d[i + 3] < 200 || !mx) continue;
    const s = span / mx; let h = 0; if (span) h = (mx === r ? ((g - b) / span + 6) % 6 : mx === g ? (b - r) / span + 2 : (r - g) / span + 4) * 60;
    if (s > 0.28 && h >= 18 && h <= 62) out.gold++;
    if (s > 0.6 && (h >= 340 || h < 12) && mx > 120) out.red++;
    if (s > 0.6 && h >= 110 && h <= 160 && mx > 100) out.green++;
    if (s > 0.6 && h >= 205 && h <= 235 && mx > 80) out.blue++;
    if (s > 0.5 && h >= 265 && h <= 300 && mx > 80) out.purple++;
    if (s < 0.12 && mn > 200) out.white++;
  }
  return out;
};
window.T = { stats, usable: [canUsePlayerFrame(24, true, {}), canUsePlayerFrame(24, true, { 'frame-team-effort': 1 })], supporter: isSupporterFrame(24), ordinary: isSupporterFrame(23), name: playerFrameCatalog[24].name };
document.title = 'ready';
</script>`;
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/t.html') { r.setHeader('content-type', 'text/html'); return r.end(page); }
    fs.readFile(path.join(root, u), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch(), p = await b.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  // the fixture resolves frame art against document.baseURI, which is the fixture page
  await p.goto(`http://localhost:${srv.address().port}/t.html`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 15000 });
  const base = await p.evaluate(async () => { const im = new Image(); im.src = '/anim/player-frames/24.webp'; await im.decode(); return [im.naturalWidth, im.naturalHeight]; });
  check(base[0] === 160 && base[1] === 192, 'the Jewel Setting picture is 160 x 192 like the other borders');
  const info = await p.evaluate(() => ({ usable: T.usable, supporter: T.supporter, ordinary: T.ordinary, name: T.name }));
  check(info.name === 'Jewel Setting' && info.supporter && !info.ordinary, 'frame 24 is Jewel Setting and the only Founders frame');
  check(info.usable[0] === false && info.usable[1] === false, 'nobody can pick it from the normal border lists, even with every award');
  for (const [fi, label, notGold] of [[2, 'sand', false], [4, 'blue', true], [7, 'pink', true], [9, 'red', true], [10, 'gold', false]]) {   // sand and gold are gold-hued colours themselves, so only the others can prove the band changed
    const s = await p.evaluate((n) => T.stats(n), fi);
    if (notGold) check(s.gold === 0, `colour ${fi} (${label}): no untinted gold is left in the band`);
    check(s.red > 20 && s.green > 20 && s.blue > 20 && s.purple > 20, `colour ${fi} (${label}): all four gems keep their colours (red ${s.red}, green ${s.green}, blue ${s.blue}, purple ${s.purple})`);
    check(s.white > 20, `colour ${fi} (${label}): the pearls stay white (${s.white} pixels)`);
  }
  check(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  if (failed) { console.error(`\n${failed} Jewel Setting check(s) failed`); process.exit(1); }
  console.log('\nAll Jewel Setting checks passed');
})();
