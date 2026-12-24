// Checks the stale-room decision used by the daily cleanup (scripts/cleanup-stale-rooms.mjs).
import { judgeRoom, deleteIfStale } from "./cleanup-stale-rooms.mjs";
const H = 3600000, now = 1e12, ok = (c, m) => { if (!c) { console.log("FAIL", m); process.exitCode = 1; } else console.log("ok  ", m); };
ok(!judgeRoom({ players: { a: { connected: true, joinedAt: now - 99 * H } } }, now).stale, "connected player keeps an old room");
ok(judgeRoom({ players: { a: { connected: false, disconnectedAt: now - 25 * H, joinedAt: now - 30 * H } } }, now).stale, "all gone 25h = stale");
ok(!judgeRoom({ players: { a: { connected: false, disconnectedAt: now - 23 * H } } }, now).stale, "gone 23h = kept");
ok(!judgeRoom({ lastActive: now - 2 * H, players: { a: { connected: false, disconnectedAt: now - 30 * H } } }, now).stale, "recent lastActive beats old disconnect");
ok(judgeRoom({ lastActive: now - 26 * H }, now).stale, "no players, old lastActive = stale");
ok(judgeRoom({ players: { a: { connected: false } } }, now).stale, "no timestamps at all = junk");
ok(judgeRoom(null, now).stale, "null room = stale");

// Like the real database: the first guess is null (nothing cached), then the server's real value is tried.
const fakeRef = (server) => ({ transaction: async (fn) => {
  let guess = null;
  for (;;) {
    const next = fn(guess);
    if (next === undefined) return { committed: false, value: server };
    if (guess === server) return { committed: true, value: next };
    guess = server;
  }
} });
const old = { players: { a: { connected: false, disconnectedAt: now - 25 * H } } }, live = { players: { a: { connected: true, joinedAt: now - 99 * H } } };
const gone = await deleteIfStale(fakeRef(old), () => now), stays = await deleteIfStale(fakeRef(live), () => now);
ok(gone.committed && gone.value === null, "an old room is really deleted, even though the first guess is null");
ok(!stays.committed && stays.value === live, "a room somebody came back to is not deleted");
