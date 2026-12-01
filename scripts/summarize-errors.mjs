// Usage: node scripts/summarize-errors.mjs errors.json
// errors.json is the "errors" node exported from the Firebase console (Realtime Database > Data > errors > three dots > Export JSON),
// either the whole node ({ "2026-11-30": { id: report } }) or a single day. Prints the errors grouped, most common first.
import fs from 'node:fs';
const file = process.argv[2];
if (!file) { console.error('Usage: node scripts/summarize-errors.mjs errors.json'); process.exit(1); }
const data = JSON.parse(fs.readFileSync(file, 'utf8')) || {};
const reports = [];
const isReport = (o) => o && typeof o === 'object' && typeof o.m === 'string';
for (const [k, v] of Object.entries(data)) { if (isReport(v)) reports.push(v); else if (v && typeof v === 'object') for (const r of Object.values(v)) if (isReport(r)) reports.push(r); }
const groups = new Map();
for (const r of reports) {
  const key = r.m + ' | ' + (r.w || '');
  const g = groups.get(key) || { m: r.m, w: r.w || '', n: 0, installs: new Set(), versions: new Set(), platforms: new Set(), screens: new Set(), first: Infinity, last: 0, s: r.s || '' };
  g.n++; if (r.i) g.installs.add(r.i); if (r.v) g.versions.add(r.v); if (r.p) g.platforms.add(r.p); if (r.a) g.screens.add(r.a);
  g.first = Math.min(g.first, r.t || Infinity); g.last = Math.max(g.last, r.t || 0); groups.set(key, g);
}
const list = [...groups.values()].sort((a, b) => b.installs.size - a.installs.size || b.n - a.n);
console.log(`${reports.length} reports, ${list.length} different errors\n`);
for (const g of list) {
  const d = (t) => (t && isFinite(t) ? new Date(t).toISOString().slice(0, 16).replace('T', ' ') : '?');
  console.log(`${g.n}x from ${g.installs.size} phone(s): ${g.m}`);
  console.log(`   where: ${g.w || '?'}   screens: ${[...g.screens].join(', ') || '?'}   on: ${[...g.platforms].join(', ') || '?'}   versions: ${[...g.versions].join(', ') || '?'}`);
  console.log(`   first ${d(g.first)}  last ${d(g.last)}`);
  if (g.s) console.log(`   stack: ${g.s.slice(0, 200)}`);
  console.log('');
}
