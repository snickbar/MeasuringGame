// Real menu clicks, isolated profile/database; no live game writes.
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm'),
  assert = require('node:assert/strict'),
  { runFixture } = require('./browser-fixture.cjs');
const root = path.resolve(__dirname, '..'),
  old = fs.readFileSync(path.join(__dirname, 'verify-screen-visibility-browser.cjs'), 'utf8'),
  scope = {};
vm.runInNewContext(
  old.slice(old.indexOf('const dbStub='), old.indexOf('let checks=')) +
    ';globalThis.parts={dbStub,authStub,injected};',
  scope,
);
const { dbStub, authStub, injected } = scope.parts;
const extra = String.raw`
window.navTest={
  motion:value=>{localStorage.setItem('mg_motion',value);applyComfortSettings()},
  join:async()=>{await set(ref(db,'rooms/LIME'),{phase:'lobby',players:{},settings:{}});showJoinScreen();setJoinCode('LIME');void continueRoomJoin()},
  edit:()=>setJoinCode('LIM'),
  record:()=>{myProfile.rapidFire={runs:2,best:18,right:45,asked:50};localStorage.setItem('mg_bestSeen_'+deviceId+'_rapidFire','14');statsMode='rapidfire';showCareerTab('stats');renderCareerStats()},
  best:()=>localStorage.getItem('mg_bestSeen_'+deviceId+'_rapidFire'),
  facts:()=>{myProfile.objectFacts={penguin:7};openItemPopup('penguin');document.querySelector('[data-od-tab=facts]').click()},
  solo:()=>openSolo(),party:()=>openPartyHub()
};
`;
let html = fs
  .readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace(/\r\n/g, '\n')
  .replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js', '/__fake/app.mjs')
  .replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js', '/__fake/db.mjs')
  .replaceAll('https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js', '/__fake/auth.mjs');
html = html.replace('\n</script>\n</body>', injected + extra + '\n</script>\n</body>');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
runFixture({
  html,
  widths: [390],
  height: 780,
  out: 'output/navigation-effects',
  modules: {
    '/__fake/app.mjs': 'export const initializeApp=()=>({});',
    '/__fake/db.mjs': dbStub,
    '/__fake/auth.mjs': authStub.replace('currentUser:null', 'currentUser:{uid:"test"}'),
  },
  check: async ({ evaluate }) => {
    async function until(condition) {
      for (let i = 0; i < 100; i++) {
        if (await evaluate('!!(' + condition + ')')) return;
        await wait(60);
      }
      assert.fail(condition);
    }
    await until("window.navTest && document.querySelector('#home-screen.active')");
    await evaluate("navTest.motion('full');navTest.solo();true");
    await until("document.querySelectorAll('#solo-content canvas.nav-fx:not(.menu-spark)').length===2");
    await evaluate('navTest.party();true');
    await until("document.querySelectorAll('#party-content canvas.nav-fx:not(.menu-spark)').length===3");
    assert.equal(await evaluate("document.querySelectorAll('#solo-content canvas.nav-fx').length"), 0);
    await evaluate('navTest.join()');
    await until("document.querySelector('.join-code-slots b')");
    await evaluate('navTest.edit()');
    await wait(950);
    assert(
      await evaluate(
        "!!document.querySelector('#join-screen.active') && !document.querySelector('#join-game-title').disabled && document.querySelector('.join-code-slots').textContent.trim()==='LIM'",
      ),
    );
    await evaluate('navTest.join()');
    await until("document.querySelector('#name-avatar-screen.active')");
    await evaluate("navTest.motion('reduce');navTest.solo();true");
    await wait(350);
    assert.equal(await evaluate("document.querySelectorAll('canvas.nav-fx').length"), 0);
    await evaluate('navTest.record();true');
    await until("navTest.best()==='18'");
    assert.equal(await evaluate("document.querySelectorAll('.record-break').length"), 0);
    await evaluate('navTest.facts();true');
    await until("document.querySelector('.fact-stamp')");
    assert.equal(await evaluate("document.querySelectorAll('.od-facts li:not(.locked)').length"), 3);
    await evaluate("document.querySelector('[data-od-tab=stats]').click();true");
    assert.equal(await evaluate("document.querySelectorAll('.fact-stamp').length"), 0);
    console.log(
      'PASS menu cleanup, changed code during join, confirmed code, reduced motion, personal record and three-fact stamp.',
    );
  },
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
