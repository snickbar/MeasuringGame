// Rules for "Delete my account and data", against the local database emulator (npm run test:delete-rules):
//  - a signed-in player can delete their OWN leaderboard rows (Daily, Monthly, Survival), nobody else's, and a guest's rows cannot be deleted by a stranger;
//  - a guest's owner claim can be removed only by the anonymous user that made it;
//  - profiles can still be removed by their owner id (a guest by its 32-hex id, an account by its uid).
// Requests carry an unsigned test token the emulator accepts as "signed in as <uid>".
import assert from 'node:assert/strict';
import { monthlyBoardKeysEver } from '../anim/monthly-challenge.mjs';
const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
assert(host && /^(127\.0\.0\.1|localhost):/.test(host), 'This test only runs against the local emulator');
const NS = 'demo-delete-rules-default-rtdb';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ uid, user_id: uid, sub: uid, iat: 1, exp: 4102444800, firebase: { sign_in_provider: 'custom', identities: {} } })}.`;
async function req(method, path, body, uid) {
  const q = `ns=${NS}` + (uid ? `&auth=${encodeURIComponent(token(uid))}` : '');
  const r = await fetch(`http://${host}/${path}.json?${q}`, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  return { ok: r.ok, status: r.status, body: await r.json().catch(() => null) };
}
const allowed = async (label, ...a) => { const r = await req(...a); assert(r.ok, label + ' should be allowed, got ' + r.status + ' ' + JSON.stringify(r.body)); };
const denied = async (label, ...a) => { const r = await req(...a); assert(!r.ok, label + ' should be refused'); };
const ME = 'googleUid1234567890abcdef', YOU = 'googleUid0987654321fedcba';
const GUEST = '0123456789abcdef0123456789abcdef', BOARD = 'fedcba9876543210fedcba9876543210';
const day = '2026-11-25', month = '2026-11-L1-v5';   // the boards are per level (monthlyBoardKey in anim/monthly-challenge.mjs)
const everyMonthly = monthlyBoardKeysEver('2026-11');
const row = { n: 'Sam', s: 100, a: [30, 30, 40], t: Date.now() };

// accounts: their own rows
await allowed('an account posts a Daily score', 'PUT', `daily/${day}/${ME}`, row, ME);
await allowed('an account posts a Monthly score', 'PUT', `monthly/${month}/${ME}`, { n: 'Sam', s: 100, a: [30, 30, 40], t: Date.now() }, ME);
await allowed('an account posts a Survival score', 'PUT', `survival/${ME}`, { n: 'Sam', s: 12, t: Date.now() }, ME);
await denied('someone else deleting an account Daily row', 'DELETE', `daily/${day}/${ME}`, undefined, YOU);
await denied('a signed-out user deleting an account Monthly row', 'DELETE', `monthly/${month}/${ME}`);
await denied('someone else deleting an account Survival row', 'DELETE', `survival/${ME}`, undefined, YOU);
// each row on its own first, so a failure names the board that refuses (an existing Survival row used to block the owner: its "must beat the old score" check compared a deleted value)
await allowed('the account deleting its own Daily row', 'DELETE', `daily/${day}/${ME}`, undefined, ME);
await allowed('the account deleting its own Monthly row', 'DELETE', `monthly/${month}/${ME}`, undefined, ME);
await allowed('the account deleting its own Survival row', 'DELETE', `survival/${ME}`, undefined, ME);
await allowed('an account re-posts a Daily score', 'PUT', `daily/${day}/${ME}`, row, ME);
await allowed('an account re-posts a Monthly score', 'PUT', `monthly/${month}/${ME}`, { n: 'Sam', s: 100, a: [30, 30, 40], t: Date.now() }, ME);
await allowed('an account re-posts a Survival score', 'PUT', `survival/${ME}`, { n: 'Sam', s: 12, t: Date.now() }, ME);
await allowed('a better Survival score still replaces the old one', 'PUT', `survival/${ME}`, { n: 'Sam', s: 20, t: Date.now() }, ME);
await denied('a worse Survival score cannot replace the old one', 'PUT', `survival/${ME}`, { n: 'Sam', s: 5, t: Date.now() }, ME);
await allowed('an account posts a Survival day score', 'PUT', `survivalDays/${day}/${ME}`, { n: 'Sam', s: 12, t: Date.now() }, ME);
await allowed('an account posts a Rapid Fire day score', 'PUT', `rapidfireDays/${day}/${ME}`, { n: 'Sam', s: 14, t: Date.now() }, ME);
await denied('someone else deleting an account day score', 'DELETE', `survivalDays/${day}/${ME}`, undefined, YOU);
await allowed('the account deleting its own rows in one multi-path update', 'PATCH', '', { [`daily/${day}/${ME}`]: null, ...Object.fromEntries(everyMonthly.map((b) => [`monthly/${b}/${ME}`, null])), [`survival/${ME}`]: null, [`survivalDays/${day}/${ME}`]: null, [`rapidfireDays/${day}/${ME}`]: null, [`rapidfire/${ME}`]: null }, ME);
assert((await req('GET', `monthly/${month}/${ME}`)).body === null, 'the Monthly row is gone');
assert((await req('GET', `survival/${ME}`)).body === null, 'the Survival row is gone');
assert((await req('GET', `survivalDays/${day}/${ME}`)).body === null, 'the Survival day row is gone');
assert((await req('GET', `rapidfireDays/${day}/${ME}`)).body === null, 'the Rapid Fire day row is gone');
// guests: their rows (a one-way board id) cannot be deleted by a stranger
await allowed('a guest posts a Daily score', 'PUT', `daily/${day}/${BOARD}`, { ...row, h: 1 });
await denied('a stranger deleting a guest Daily row', 'DELETE', `daily/${day}/${BOARD}`, undefined, YOU);
await denied('a stranger with no sign-in deleting a guest Daily row', 'DELETE', `daily/${day}/${BOARD}`);
// owner claim
await allowed('a guest claims its profile', 'PUT', `owners/${GUEST}`, 'anonUidAAAA', 'anonUidAAAA');
await denied('another user removing the claim', 'DELETE', `owners/${GUEST}`, undefined, 'anonUidBBBB');
await denied('no sign-in removing the claim', 'DELETE', `owners/${GUEST}`);
await denied('another user overwriting the claim', 'PUT', `owners/${GUEST}`, 'anonUidBBBB', 'anonUidBBBB');
await allowed('the owner removing its claim', 'DELETE', `owners/${GUEST}`, undefined, 'anonUidAAAA');
await allowed('the claim can be made again afterwards', 'PUT', `owners/${GUEST}`, 'anonUidCCCC', 'anonUidCCCC');
// profiles
await allowed('a guest profile created by its id', 'PUT', `profiles/${GUEST}`, { coins: 5 });
await allowed('a guest profile removed by its id', 'DELETE', `profiles/${GUEST}`);
await allowed('an account profile created by its owner', 'PUT', `profiles/${ME}`, { coins: 5 }, ME);
await denied('an account profile removed by someone else', 'DELETE', `profiles/${ME}`, undefined, YOU);
await allowed('an account profile removed by its owner', 'DELETE', `profiles/${ME}`, undefined, ME);
console.log('Delete rules checks passed');
