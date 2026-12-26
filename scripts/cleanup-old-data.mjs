// Deletes old day folders that the game no longer reads, once a day (see .github/workflows/cleanup-stale-rooms.yml):
//   survivalDays, rapidfireDays  each day's scores. The boards show the last 7 days and "Delete my account" clears the last 10, so 10 are kept.
//   errors                       error reports from phones, kept 90 days (the same as Crashlytics; privacy.html says so).
//   reports                      reports about players' names, kept 90 days (privacy.html says so).
// Never touched: Daily and Monthly Challenge boards, all-time bests, profiles. Anything not named like a date is left alone.
// Env: FIREBASE_SERVICE_ACCOUNT; DRY_RUN=1 only lists what would be deleted.
import { pathToFileURL } from "node:url";
const DATABASE_URL = "https://measuring-game-default-rtdb.firebaseio.com";
export const KEEP_DAYS = Object.freeze({ survivalDays: 10, rapidfireDays: 10, errors: 90, reports: 90 });
const PAGE = 10, MAX_DAYS = 400;

// The oldest day that stays, counting today (UTC, like the game's own day folders) as the first.
export const oldestKept = (keepDays, now) => new Date(now - (keepDays - 1) * 86400000).toISOString().slice(0, 10);
export const isOldDay = (key, keepDays, now) => /^\d{4}-\d{2}-\d{2}$/.test(key) && !Number.isNaN(Date.parse(key)) && key < oldestKept(keepDays, now);

export async function cleanPath(db, path, now, dryRun, log = console.log) {
  const keepDays = KEEP_DAYS[path];
  if (!(keepDays >= 7)) throw new Error("no keep time set for " + path);
  const cutoff = oldestKept(keepDays, now);
  let days = 0, rows = 0, after = null;
  while (days < MAX_DAYS) { // only the old days are ever downloaded
    let q = db.ref(path).orderByKey().endBefore(cutoff);
    if (after) q = q.startAfter(after);
    const snap = await q.limitToFirst(PAGE).get(), found = [];
    snap.forEach((day) => { found.push([day.key, day.numChildren()]); });
    if (!found.length) break;
    for (const [day, count] of found) {
      after = day;
      if (!isOldDay(day, keepDays, now)) { log(`keep ${path}/${day}: not an old day folder`); continue; }
      if (!dryRun) await db.ref(`${path}/${day}`).remove();
      days++; rows += count;
      log(`${dryRun ? "would delete" : "deleted"} ${path}/${day} (${count})`);
    }
  }
  log(`${path}: ${dryRun ? "would delete" : "deleted"} ${days} day(s), ${rows} row(s); everything from ${cutoff} on is kept`);
  return { days, rows };
}

async function main() {
  const { default: admin } = await import("firebase-admin");
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set");
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)), databaseURL: DATABASE_URL });
  const dryRun = /^(1|true|yes)$/i.test(process.env.DRY_RUN || "");
  for (const path of Object.keys(KEEP_DAYS)) await cleanPath(admin.database(), path, Date.now(), dryRun);
  await admin.app().delete();
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((err) => { console.error(err); process.exit(1); });
