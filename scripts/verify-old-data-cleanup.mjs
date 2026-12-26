// Checks the daily clean-up of old day folders (scripts/cleanup-old-data.mjs) against a small stand-in database.
import assert from "node:assert/strict";
import fs from "node:fs";
import { KEEP_DAYS, cleanPath, isOldDay, oldestKept } from "./cleanup-old-data.mjs";
const now = Date.parse("2026-12-24T15:43:00Z"), day = (n) => new Date(now - n * 86400000).toISOString().slice(0, 10), quiet = () => {};
assert.deepEqual(KEEP_DAYS, { survivalDays: 10, rapidfireDays: 10, errors: 90, reports: 90 }, "only these four are ever cleaned");
assert.equal(oldestKept(10, now), "2026-12-15");
for (const key of ["", "abc", "2026-1-1", "0000", "2020-13-45", "zz-2020-01-01"]) assert(!isOldDay(key, 10, now), "not a day folder: " + key);
function fake(data) {
  const removed = [];
  const db = { ref: (path) => {
    const [top, key] = path.split("/"); let before = "~", after = "", limit = 1e9;
    const q = { orderByKey: () => q, endBefore: (k) => { before = k; return q; }, startAfter: (k) => { after = k; return q; }, limitToFirst: (n) => { limit = n; return q; },
      get: async () => { const keys = Object.keys(data[top] || {}).sort().filter((k) => k < before && k > after).slice(0, limit); return { forEach: (f) => keys.forEach((k) => { f({ key: k, numChildren: () => Object.keys(data[top][k]).length }); }) }; },
      remove: async () => { assert(key, "never removes a whole board"); removed.push(path); delete data[top][key]; } };
    return q;
  } };
  return { db, removed };
}
for (const [path, keep] of Object.entries(KEEP_DAYS)) {
  const all = Object.fromEntries(Array.from({ length: keep + 37 }, (_, i) => [day(i), { a: 1, b: 2 }])); all["0-note"] = { x: 1 };
  const dry = fake({ [path]: { ...all } }); const seen = await cleanPath(dry.db, path, now, true, quiet);
  assert.deepEqual([seen.days, dry.removed.length], [37, 0], path + ": a dry run only counts");
  const data = { [path]: { ...all } }, real = fake(data), did = await cleanPath(real.db, path, now, false, quiet);
  assert.deepEqual(did, { days: 37, rows: 74 }, path + ": every old day goes, over several pages");
  assert.deepEqual(Object.keys(data[path]).sort(), ["0-note", ...Array.from({ length: keep }, (_, i) => day(i))].sort(), path + ": recent days and anything that is not a day stay");
}
// What the game reads and what the delete button clears must stay inside what is kept.
const src = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), reach = +src.match(/for \(let i = 0; i < (\d+); i\+\+\) \{[^\n]*gone\["survivalDays\/"/)[1];
assert(KEEP_DAYS.survivalDays >= 7 && reach >= KEEP_DAYS.survivalDays, "Delete my account reaches every kept day");
const flow = fs.readFileSync(new URL("../.github/workflows/cleanup-stale-rooms.yml", import.meta.url), "utf8");
assert(flow.includes("node scripts/cleanup-old-data.mjs"), "the daily job runs it");
console.log("Old data clean-up checks passed");
