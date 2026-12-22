// Guard: the error reporter ignores noise, never sends a profile id, trims and de-duplicates, and cannot flood the database.
import { createReporter, makeReport, clean, isNoise } from '../anim/error-report.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const tick = () => new Promise((r) => setTimeout(r, 0));
let failed = 0; const check = (ok, m) => { if (ok) console.log('ok  ', m); else { failed++; console.error('FAIL', m); } };
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const id = 'a'.repeat(16) + '0123456789abcdef';
check(!clean(`bad profiles/${id}/coins at https://x.y/z?room=ABCD&k=1`, 200).includes(id) && !/room=ABCD/.test(clean('https://x.y/z?room=ABCD', 50)), 'a profile id and URL query strings are removed from a report');
check(isNoise('Script error.') && isNoise('ResizeObserver loop completed with undelivered notifications.') && isNoise('Failed to fetch') && !isNoise('Cannot read properties of undefined (reading x)'), 'harmless browser noise is ignored, real errors are not');
const rec = makeReport({ message: 'boom', filename: 'https://host/app.mjs', lineno: 12, colno: 3, error: { message: 'boom', stack: 'Error: boom\n at f (https://host/app.mjs:12:3)' } }, { version: 'v1', platform: 'web', screen: 'home-screen', now: 5 });
check(rec.m === 'boom' && rec.w === 'app.mjs:12:3' && rec.k === 'error' && rec.v === 'v1' && rec.p === 'web' && rec.a === 'home-screen' && rec.t === 5, 'a report carries the message, where it happened, the app version, platform and screen');
const long = makeReport({ message: 'x'.repeat(5000), error: { message: 'x'.repeat(5000), stack: 'y'.repeat(5000) } });
check(long.m.length <= 300 && long.s.length <= 700, 'long messages and stacks are cut to a small size');
const pr = makeReport({ reason: new Error('late failure') });
check(pr.k === 'promise' && pr.m === 'late failure', 'an unhandled promise rejection is reported as one');

// room codes and account ids, in the shapes Firebase's own errors use
const uid = 'Xy12AbCdEfGhIjKlMnOpQrStUv34', online = 'O_0123456789abcdef01';
const samples = [
  ['permission_denied at /rooms/ABCD/players/p_ab12cd34: Client does not have permission', 'permission_denied at /rooms/<room>/players/p_ab12cd34: Client does not have permission'],
  ['transaction at /rooms/7KQZ failed: disconnect', 'transaction at /rooms/<room> failed: disconnect'],
  ['set at /roomReactions/ABCD/-Nx1 failed', 'set at /roomReactions/<room>/-Nx1 failed'],
  [`/publicViews/rooms/${online}/players/p_${online}`, '/publicViews/rooms/<room>/players/p_<room>'],
  [`/publicMatchState/games/${online}/members/${uid}/seat`, '/publicMatchState/games/<room>/members/<id>/seat'],
  ['Room code ABCD is gone', 'Room code <room> is gone'],
  [`permission_denied at /profiles/${uid}/coins`, 'permission_denied at /profiles/<id>/coins'],
  [`permission_denied at /owners/${id}: nope`, 'permission_denied at /owners/<id>: nope'],
  [`update at /monthly/2026-12-L1-v5/${uid} failed`, 'update at /monthly/2026-12-L1-v5/<id> failed'],
  [`update at /survival/abcdefghijklmnopqrstuvwxyzAB failed`, 'update at /survival/<id> failed'],
  [`no user record for ${uid}.`, 'no user record for <id>.'],
  // ordinary errors keep every word that helps to find the bug
  ["Cannot read properties of undefined (reading 'players')", "Cannot read properties of undefined (reading 'players')"],
  ['at renderRoom (https://size-em-up.web.app/anim/local-rooms.mjs:151:13)', 'at renderRoom (https://size-em-up.web.app/anim/local-rooms.mjs:151:13)'],
  ['Script failed to load: monthly/art/poster-r3.webp', 'Script failed to load: monthly/art/poster-r3.webp'],
  ['startSummaryScrollChoreographyNow is not a function', 'startSummaryScrollChoreographyNow is not a function'],
  ['The room changed while leaving', 'The room changed while leaving'],
];
for (const [text, want] of samples) check(clean(text, 300) === want, `cleaned: ${want}` + (clean(text, 300) === want ? '' : ` (got ${clean(text, 300)})`));
const known = makeReport({ reason: { message: `lost ABCD for shortTestAccountId`, stack: `Error: ABCD\n at join (app.mjs:9:1) ABCDE` } }, { roomCode: 'ABCD', ids: ['shortTestAccountId', null] });
check(known.m === 'lost <room> for <id>' && known.s === 'Error: <room> at join (app.mjs:9:1) ABCDE' && !/ABCD\b|shortTest/.test(JSON.stringify(known)), 'the current room code and account id are removed even on their own, and are not fields of the report');
check(makeReport({ message: 'x', error: { message: 'x', stack: 'z'.repeat(690) + ' ' + uid } }).s.endsWith('z <id>'), 'an id at the cut-off point is removed before the text is cut, so no half id is left');
const early = fs.readFileSync(path.join(root, 'anim/early-errors.js'), 'utf8').replace(/\r\n/g, '\n');
const earlyClean = new Function(early.slice(early.indexOf('  var PRIVATE'), early.indexOf('  function record(')) + 'return clean;')();
check(samples.every(([text, want]) => earlyClean(text, 300) === want), 'the startup reporter cleans every one of these the same way');

let t = 0, sent = [];
const r = createReporter({ send: (x) => { sent.push(x); }, now: () => t, perMinute: 3, perSession: 5 });
r({ message: 'same', filename: 'a.js', lineno: 1 }); r({ message: 'same', filename: 'a.js', lineno: 1 });
await tick(); check(sent.length === 1, 'the same error is reported once per session');
r({ message: 'e2' }); r({ message: 'e3' }); r({ message: 'e4' });
await tick(); check(sent.length === 3, 'no more than the per-minute limit is sent');
t = 61000; r({ message: 'e5' }); r({ message: 'e6' }); r({ message: 'e7' });
await tick(); check(sent.length === 5, 'after a minute more can go, up to the per-session cap');
const cap = []; const r2 = createReporter({ send: (x) => cap.push(x), perMinute: 999, perSession: 15 }); for (let i = 0; i < 100; i++) r2({ message: 'loop ' + i });
await tick(); check(cap.length === 15, 'a runaway loop sends at most 15 reports in a session');
const r3 = createReporter({ send: () => { throw new Error('db down'); } });
check(r3({ message: 'x1' }) === true, 'a failing send never throws out of the reporter');

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), rules = JSON.parse(fs.readFileSync(path.join(root, 'database.rules.json'), 'utf8')).rules;
check(/addEventListener\("error"/.test(html) && /addEventListener\("unhandledrejection"/.test(html), 'the game listens for errors and unhandled promise rejections');
check(rules.errors && rules.errors['.read'] === false && rules.errors.$day?.$id?.['.write'] === '!data.exists()', 'the database rules let a phone add an error but never read or change one');
check(/roomCode: currentRoomCode, ids: \[deviceId, localDeviceId, accountUser && accountUser\.uid\]/.test(html), 'the game tells the cleaner its room code and ids');
if (failed) { console.error(failed + ' check(s) failed'); process.exit(1); }
console.log('Error report checks passed');
