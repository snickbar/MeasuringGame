// Hat Trick layout check: shows every stage of a round in the packed app (www/) for 2 to 10 players on the supported phone sizes, without playing.
// Fails when anything sits under the top or bottom bar, the page scrolls, cards overlap or text spills out of its card.
// Usage: node scripts/verify-hat-trick-layout-browser.cjs      SIZES=320x650 PLAYERS=10 STAGES=question SHOTS=/tmp/s ... (narrow it / save pictures)
const list = (name, def) => (process.env[name] || def).split(',');
const SIZES = list('SIZES', '320x650,360x640,360x740,390x650,390x780,412x915'), PLAYERS = list('PLAYERS', '2,3,4,5,7,10').map(Number), STAGES = list('STAGES', 'question,picked,reveal,same,choose,settled,encore,catch');
const { boot, helpers, sleep, tick } = require('./verify-all-modes-browser.cjs');
(async () => {
  const { p, problems, close } = await boot(), h = helpers(p), fails = new Map(); let n = 0;
  await h.waitFor(() => !!document.querySelector('#home-screen.active'), 'Home', 30000); await sleep(2500); for (let i = 0; i < 6; i++) { await tick(p, h); await sleep(300); }
  await p.evaluate(async () => {
    const [{ createHatTrickUI }, rules] = await Promise.all([import('/anim/hat-trick-ui.mjs'), import('/anim/hat-trick.mjs')]);
    document.querySelectorAll('.screen.active').forEach(e => e.classList.remove('active')); document.querySelectorAll('dialog[open]').forEach(d => d.close());
    const screen = document.getElementById('hattrick-screen'), bar = document.getElementById('hud-sub-toolbar'); screen.classList.add('active'); bar.classList.add('active'); document.getElementById('bottom-toolbar').classList.add('active'); document.body.style.paddingBottom = '0'; document.getElementById('hud-round-label').classList.add('active');
    document.getElementById('hud-round-label').innerHTML = `<span class="round-text">Round 7 of 10</span><span class="round-tracker long ht-dots" style="--cols:5">${'<span class="round-slot"></span>'.repeat(10)}</span>`;
    const names = ['Me', 'GardenGertrude', 'Al', 'MossyMerlin12', 'HoppyHarold', 'WrapWesley', 'ZombieZeke', 'Jo', 'ProspectPat', 'CrystalKade'];
    let room = null; const shown = { skew: 0 };
    const frame = `<span class="player-frame-art" data-pf="1|0" style="--player-frame-art:url(${location.origin}/anim/player-frames/equipped-1.webp)"></span>`;
    const ui = createHatTrickUI({ screen, element: document.getElementById('hattrick-content'), context: () => ({ room, me: 'p0', host: true, leaving: false }), now: () => shown.now, transact: async () => ({}), act: async () => ({ committed: false }), question: () => null,
      pair: q => q.pics, avatar: a => `<img class="avatar-icon" src="${a}" alt="">`, frameCls: x => x?.framed ? ' player-frame-host' : '', frameArt: x => x?.framed ? frame : '', name: (x, d) => x?.name || d,
      revealAnimation: { duration: async () => 0, mount: () => () => {} }, sound: () => {}, vibrate: () => {}, reduced: () => false, visible: () => true, canHost: () => false, isAway: () => false, onEncounter: null });
    const srcs = ['items/ant.webp', 'items/elephant.webp', 'items/t-rex.webp', 'items/soccer-ball.webp', 'items/hot-air-balloon.webp'];
    window.__ht = (stage, count) => {
      const ids = Array.from({ length: count }, (_, i) => 'p' + i), now = Date.now(); let s = rules.newHatTrick(ids, { secs: 30 }), g = 1;
      const q = { unitId: 'a', targetId: 'b', answer: 288.18, prompt: 'How many Lucy the Elephant buildings tall is the height of the Leaning Tower of Pisa?', pics: [{ image: 'items/elephant.webp', name: 'Lucy the Elephant building' }, { image: 'items/hot-air-balloon.webp', name: 'Leaning Tower of Pisa' }] };
      s.round = 6; ids.forEach((id, i) => { s.p[id] = { score: i % 4 ? 3 + i : 24, air: [3, 0, 6, 1][i % 4], run: [2, 0, 3, 1][i % 4], hits: 3, best: 3, lost: 0 }; }); s.loose = 14;
      if (stage === 'encore' || stage === 'catch') { s.round = 10; ids.forEach(id => { s.p[id].air = 0; s.p[id].run = 0; }); }
      s = rules.htAsk(s, q, now - 9000, () => .5); const picks = Object.fromEntries(ids.map((id, i) => [id, i % 3 === 2 && count < 6 ? (s.real + 1) % 3 : i === 1 ? (s.real + 2) % 3 : s.real]));
      if (!['question', 'encore'].includes(stage)) s.picks = stage === 'picked' ? { p1: 0 } : stage === 'same' ? Object.fromEntries(ids.map(id => [id, 0])) : picks;
      const go = (t, o = {}) => { const next = rules.htAdvance(s, t, { force: true, ...o }); if (next) s = next; };
      if (['reveal', 'same', 'choose', 'settled', 'catch'].includes(stage)) { let t = now - 9000 + 60000; for (let k = 0; k < 6 && s.stage !== (stage === 'catch' ? 'settled' : stage === 'same' ? 'reveal' : stage); k++) { go(t); t = s.endsAt + 50; } }
      const at = stage === 'reveal' ? 4500 : stage === 'choose' ? 2500 : stage === 'settled' || stage === 'catch' ? 5000 : 9000; shown.now = s.startedAt + (['question', 'picked', 'encore'].includes(stage) ? 9000 : 0);
      room = { phase: 'hattrick', gameId: 'fixture' + (window.__g = (window.__g || 0) + 1), hattrick: s, players: Object.fromEntries(ids.map((id, i) => [id, { name: names[i], avatar: srcs[i % 5], framed: i % 3 === 0 }])) };
      ui.refresh(); const base = Date.now(), from = shown.now; clearInterval(window.__t); window.__t = setInterval(() => { shown.now = from + Date.now() - base; }, 50);
      if (stage === 'picked') document.querySelectorAll('.ht-op')[1].click();
      return s.stage;
    };
  });
  for (const size of SIZES) { const [w, ht] = size.split('x').map(Number); await p.setViewportSize({ width: w, height: ht }); await sleep(300);
    for (const count of PLAYERS) for (const stage of STAGES) {
      const real = await p.evaluate(([stage, count]) => window.__ht(stage, count), [stage, count]); await sleep(['reveal', 'same'].includes(stage) ? 2600 : ['choose', 'settled', 'catch'].includes(stage) ? 1500 + count * 90 : 550);
      const r = await p.evaluate(() => {
        const bad = [], q = s => [...document.querySelectorAll('#hattrick-screen ' + s)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'), box = e => e.getBoundingClientRect(), t = document.getElementById('hud-sub-toolbar');
        const top = t.offsetTop + t.offsetHeight, low = box(document.getElementById('bottom-toolbar')).top || innerHeight;
        for (const e of q('.ht-q,.ht-res,.ht-pl,.ht-op,.ht-row,.ht-go,.ht-say,.ht-pig')) { const r = box(e), name = e.className.split(' ')[0]; if (r.top < top - 1) bad.push(`${name} under the top bar by ${Math.round(top - r.top)}`); if (r.bottom > low + 1) bad.push(`${name} under the bottom bar by ${Math.round(r.bottom - low)}`); if (r.left < -2 || r.right > innerWidth + 2) bad.push(`${name} off the side`); }
        if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('page too wide'); if (document.documentElement.scrollHeight > innerHeight + 2) bad.push('page scrolls by ' + (document.documentElement.scrollHeight - innerHeight));
        const over = (a, b, k) => { const x = box(a), y = box(b); return x.left < y.right - k && y.left < x.right - k && x.top < y.bottom - k && y.top < x.bottom - k; };
        const cards = q('.ht-pl'), rows = q('.ht-row'); for (const set of [cards, rows]) set.forEach((a, i) => set.slice(i + 1).forEach(b => { if (over(a, b, 2)) bad.push('cards overlap'); }));
        for (const c of [...cards, ...rows, ...q('.ht-op')]) for (const e of c.querySelectorAll('.avatar img,.ht-s,.ht-hat,.ht-t,.ht-rn small,.ht-op>b')) { const x = box(c), y = box(e); if (y.width && getComputedStyle(e).display !== 'none' && (y.left < x.left - 1 || y.right > x.right + 1 || y.top < x.top - 1 || y.bottom > x.bottom + 1)) bad.push(`${e.className.baseVal || e.className || e.tagName} spills out of ${c.className.split(' ')[0]}`); }
        for (const r of rows) { const a = r.querySelector('.ht-rn b'), s = r.querySelector('.ht-risk'); if (a.clientWidth < 40) bad.push('row name squeezed to ' + a.clientWidth); if (!s.classList.contains('none') && over(r.querySelector('.ht-rn small'), s, 3)) bad.push('row news touches the star'); }
        for (const b of q('.ht-op')) if (b.offsetHeight < 34) bad.push('answer shorter than 34'); for (const b of q('.ht-go')) if (box(b).height < 43.5) bad.push('button shorter than 44');
        const say = q('.ht-say')[0]; for (const e of [...cards, ...q('.ht-floor b')]) if (say && over(e, say, 2)) bad.push(`${e.className || 'loose label'} behind the message`);
        const st = q('.ht-stage')[0], pig = st?.querySelector('.ht-pig'); if (st && st.offsetHeight > 95 && (pig?.offsetHeight || 0) < 40) bad.push(`no pig although there is room (${st.offsetHeight}, pig ${pig?.offsetWidth}x${pig?.offsetHeight})`);
        return { bad: [...new Set(bad)], tight: document.querySelector('#hattrick-screen .ht')?.dataset.tight };
      });
      if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${size}-${String(count).padStart(2, '0')}-${STAGES.indexOf(stage)}${stage}.png` }); n++;
      if (process.env.INSPECT) console.log(await p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => (e.className.baseVal ?? e.className) + ':' + e.offsetHeight + ' pad ' + getComputedStyle(e).padding + ' lh ' + getComputedStyle(e).lineHeight).join('\n'), process.env.INSPECT));
      if (process.env.VERBOSE) console.log(size, count, stage, real, 'tight', r.tight); for (const b of r.bad) { const k = `${size} ${count} players ${stage} (tight ${r.tight})`; fails.set(k, [...(fails.get(k) || []), b]); }
    } }
  await close(); for (const x of problems) fails.set(x, ['page error']);
  for (const [k, v] of fails) console.log('FAIL', k + ':', v.join('; ')); console.log(fails.size ? `${fails.size} of ${n} Hat Trick screens have a layout problem` : `All ${n} Hat Trick screens fit`); process.exitCode = fails.size ? 1 : 0;
})();
