// With thousands of objects the measuring camera climbs tens of thousands of pixels a second. Clouds and scenery tied straight to it were
// somewhere else in every frame (a strobe). This checks the scenery stays slow enough to follow, that ordinary scenes still move exactly
// with the camera, and that the scenery starts and ends where the camera does. No Firebase.
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const objects = fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/const OBJECTS = (\[[\s\S]*?\n\s*\]);/)[1];
const LIMIT = 6500;   // pixels per second; an ordinary 1,000-object climb reaches about 4,600
const page = `<div id="stage" style="width:390px"></div><script type="module">
import { createStackAnimation } from '/anim/stack-anim.js';
const objects = ${objects}, stage = document.getElementById('stage');
window.measure = async (id, R) => {
  const target = objects.find((o) => o.id === id), unit = { ...objects.find((o) => o.id === 'tennis-ball'), mm: target.mm / R };
  stage.textContent = '';
  const ctl = createStackAnimation(stage, { imageUrl: (o) => '/' + o.image });
  const scene = await ctl.prepare(unit, target, { hMax: 300, minStageH: 520 });
  const at = (t) => { const f = scene.getFraming(t); return { cam: f.floorY, sky: f.skyY }; };
  const start = at(0).cam;
  let fastest = 0, camFastest = 0, apart = 0, backwards = 0, last = null;
  for (let t = 0; t <= scene.duration; t += 1 / 60) {
    const now = at(t), cam = now.cam - start;
    apart = Math.max(apart, Math.abs(cam - now.sky));
    if (last) {
      fastest = Math.max(fastest, Math.abs(now.sky - last.sky) * 60);
      camFastest = Math.max(camFastest, Math.abs(cam - last.cam) * 60);
      if ((now.sky - last.sky) * (cam - last.cam) < 0) backwards++;
    }
    last = { cam, sky: now.sky };
    if (Math.round(t * 60) % 60 === 0) scene.render(t, 1 / 60);
  }
  const end = at(scene.duration);
  ctl.destroy();
  return { fastest, camFastest, apart, backwards, endGap: Math.abs(end.cam - start - end.sky) };
};
window.ready = true;
</script>`;
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
(async () => {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url === '/') { res.setHeader('content-type', 'text/html'); return res.end(page); }
    const file = path.join(root, url);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise((yes) => server.once('listening', yes));
  const browser = await chromium.launch(), problems = [];
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 800 } });
    p.on('pageerror', (e) => problems.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/`);
    await p.waitForFunction(() => window.ready, null, { timeout: 30000 });
    for (const id of ['great-pyramid', 'grand-piano']) for (const R of [20, 300, 1500, 10000, 100000]) {
      const m = await p.evaluate(([i, r]) => window.measure(i, r), [id, R]);
      console.log(`${id} ×${R}: scenery ${Math.round(m.fastest)} px/s (camera ${Math.round(m.camFastest)})`);
      if (m.fastest > LIMIT) problems.push(`${id} ×${R}: the scenery flies by at ${Math.round(m.fastest)} px/s`);
      if (R <= 300 && m.apart > 0.5) problems.push(`${id} ×${R}: an ordinary scene no longer moves with the camera`);
      if (m.backwards) problems.push(`${id} ×${R}: the scenery moves against the camera`);
      if (m.endGap > 0.5) problems.push(`${id} ×${R}: the scenery does not settle on the ground at the end`);
    }
  } finally { await browser.close(); server.close(); }
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log('sky speed ok');
})();
