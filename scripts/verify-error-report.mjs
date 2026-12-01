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
if (failed) { console.error(failed + ' check(s) failed'); process.exit(1); }
console.log('Error report checks passed');
