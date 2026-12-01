// The room sign-in switch, against the local database emulator (npm run test:room-auth-rules):
//  - with config/requireAuth missing or false, rooms work exactly as before (signed in or not), so deploying the rules can never lock testers out;
//  - with config/requireAuth = true, a request with no sign-in cannot read, create, change or delete a room, while a signed-in (anonymous or Google) player still can;
//  - nobody from the app can flip the switch themselves (config is not writable by clients), and bad room codes stay refused.
// Requests carry an unsigned test token the emulator accepts as "signed in as <uid>"; the switch is set with the emulator's admin bearer, like the console does.
import assert from 'node:assert/strict';
const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
assert(host && /^(127\.0\.0\.1|localhost):/.test(host), 'This test only runs against the local emulator');
const NS = 'demo-room-auth-rules-default-rtdb';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ uid, user_id: uid, sub: uid, iat: 1, exp: 4102444800, firebase: { sign_in_provider: 'anonymous', identities: {} } })}.`;
async function req(method, path, body, uid, admin) {
  const q = `ns=${NS}` + (uid ? `&auth=${encodeURIComponent(token(uid))}` : '');
  const r = await fetch(`http://${host}/${path}.json?${q}`, { method, headers: admin ? { Authorization: 'Bearer owner' } : {}, body: body === undefined ? undefined : JSON.stringify(body) });
  return { ok: r.ok, status: r.status, body: await r.json().catch(() => null) };
}
const allowed = async (label, ...a) => { const r = await req(...a); assert(r.ok, label + ' should be allowed, got ' + r.status + ' ' + JSON.stringify(r.body)); };
const denied = async (label, ...a) => { const r = await req(...a); assert(!r.ok, label + ' should be refused'); };
const ANON = 'anonUid1234567890abcdef';
const room = { phase: 'waiting', round: 0, settings: { mode: 'classic' } };
const setSwitch = (v) => allowed('the console setting the switch', 'PUT', 'config/requireAuth', v, undefined, true);

// switch missing: as before
await allowed('creating a room with no switch (not signed in)', 'PUT', 'rooms/ABCD', room);
await allowed('reading it back (not signed in)', 'GET', 'rooms/ABCD');
// switch off
await setSwitch(false);
await allowed('joining with the switch off (not signed in)', 'PATCH', 'rooms/ABCD/players/p_guest567', { name: 'Quinn', avatar: 'av3' });
await allowed('joining with the switch off (signed in)', 'PATCH', 'rooms/ABCD/players/p_guest568', { name: 'Sam', avatar: 'av4' }, ANON);
// switch on
await setSwitch(true);
await denied('reading a room when signed out', 'GET', 'rooms/ABCD');
await denied('creating a room when signed out', 'PUT', 'rooms/WXYZ', room);
await denied('joining when signed out', 'PATCH', 'rooms/ABCD/players/p_guest569', { name: 'Eve', avatar: 'av5' });
await denied('deleting a room when signed out', 'DELETE', 'rooms/ABCD');
await allowed('reading a room when signed in', 'GET', 'rooms/ABCD', undefined, ANON);
await allowed('creating a room when signed in', 'PUT', 'rooms/WXYZ', room, ANON);
await allowed('a guess when signed in', 'PUT', 'rooms/WXYZ/guesses/p_guest568', 12.5, ANON);
await allowed('a host update when signed in', 'PATCH', 'rooms/WXYZ', { phase: 'question', round: 1 }, ANON);
await denied('a bad room code even when signed in', 'PUT', 'rooms/abcd', room, ANON);
await denied('a player flipping the switch off', 'PUT', 'config/requireAuth', false, ANON);
await denied('a signed-out user flipping the switch', 'PUT', 'config/requireAuth', false);
// back off: open again at once
await setSwitch(false);
await allowed('reading a room after switching off (signed out)', 'GET', 'rooms/ABCD');
await allowed('cleanup', 'DELETE', 'rooms/ABCD');
await allowed('cleanup', 'DELETE', 'rooms/WXYZ');
console.log('PASS: the room sign-in switch (off = unchanged, on = signed-in players only, clients cannot flip it)');
