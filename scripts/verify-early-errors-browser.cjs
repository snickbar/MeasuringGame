// Guard for anim/early-errors.js: errors before the game's reporter exists are kept and handed over (take()),
// a script file that fails to load is caught, and a start that never finishes is sent straight to errors/<day>
// (cleaned: no 32-character ids, no URL queries), only when the page stayed visible.
const assert = require('node:assert/strict');
const { runFixture } = require('./browser-fixture.cjs');
const page = ({ start }) => `<!doctype html><script>
history.replaceState(null,'','/fixture?errlog');window.__earlyErrorsWaitMs=600;window.__sent=[];
window.fetch=(url,opt)=>{if(opt&&opt.method==='POST')window.__sent.push({url:String(url),body:JSON.parse(opt.body)});return Promise.resolve({json:()=>({version:'9.9.9'})});};
</script><script src="/anim/early-errors.js"></script>
<script src="/anim/__missing-file.js"></script>
<script>{const error=new Error('boom 0123456789abcdef0123456789abcdef in early code');window.dispatchEvent(new ErrorEvent('error',{message:error.message,error,filename:'http://x/app.mjs?code=ABCD',lineno:7,colno:3}));}</script>
<script>${start ? "setTimeout(()=>{window.__taken=window.__earlyErrors.take().map(e=>e.message||(e.error&&e.error.message));},100);" : ''}</script>`;
(async () => {
  await runFixture({ html: page({ start: true }), widths: [390], out: 'output/early-errors', async check({ evaluate }) {
    await new Promise((r) => setTimeout(r, 1200));
    const r = await evaluate('({taken:window.__taken,sent:window.__sent})');
    assert(r.taken.some((m) => /boom/.test(m)), 'the thrown error is handed to the game reporter: ' + JSON.stringify(r.taken));
    assert(r.taken.some((m) => /Script failed to load: __missing-file\.js/.test(m)), 'a script that fails to load is caught');
    assert.equal(r.sent.length, 0, 'nothing is sent directly once the game has started');
    console.log('ok   errors before the reporter starts are handed to it, nothing sent twice');
  } });
  await runFixture({ html: page({ start: false }), widths: [390], out: 'output/early-errors', async check({ evaluate }) {
    await new Promise((r) => setTimeout(r, 1500));
    const sent = await evaluate('window.__sent');
    const ms = sent.map((s) => s.body.m);
    assert(sent.every((s) => /^https:\/\/measuring-game-default-rtdb\.firebaseio\.com\/errors\/\d{4}-\d{2}-\d{2}\.json$/.test(s.url)), 'sent to errors/<day>');
    assert(ms.some((m) => /did not finish starting/.test(m)), 'a failed start is reported: ' + JSON.stringify(ms));
    assert(ms.some((m) => /boom <id> in early code/.test(m)), 'the early error is sent with the id removed');
    assert(sent.some((s) => s.body.w === 'app.mjs:7:3'), 'the place is kept without the URL query');
    assert(sent.every((s) => s.body.v === '9.9.9' && s.body.d === 'startup' && typeof s.body.t === 'number' && s.body.m.length <= 300), 'fields fit the database rules');
    assert(sent.length <= 5, 'at most 5 reports');
    console.log('ok   a start that never finishes is reported directly (' + sent.length + ' reports)');
  } });
  console.log('Early error checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
