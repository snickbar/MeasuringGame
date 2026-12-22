// Crash and error reporting: what is worth sending, how it is trimmed and cleaned, and how often it may be sent.
// The game wires window "error" and "unhandledrejection" to createReporter(); everything here is pure so it can be tested.

const HEX_ID = /[a-f0-9]{32}/gi;   // a profile id is the key to a profile, so it must never travel in a report
const QUERY = /\?[^\s)"']*/g;      // URL query strings can carry codes
// Database errors name the path that failed ("permission_denied at /rooms/ABCD/players/..."), so room codes and account ids are taken out of
// paths, and an account id (28 letters and digits) anywhere else too. anim/early-errors.js has the same list; verify-error-report.mjs compares them.
const PRIVATE = [
  [/\b(rooms|roomReactions|publicMatchState\/games)(\/|%2F)[A-Za-z0-9_-]+/gi, "$1$2<room>"],
  [/\b([Rr]oom(?: code)?[\s:="'#]+)[A-Z0-9]{4}\b/g, "$1<room>"],
  [/O_[a-f0-9]{8,}/g, "<room>"],                                          // an online game's code
  [/\b(profiles|owners|members)(\/|%2F)[A-Za-z0-9_-]+/gi, "$1$2<id>"],
  [/\b((?:daily|monthly|survivalDays|rapidfireDays)\/\d[\w-]*\/|(?:survival|rapidfire)\/)[A-Za-z0-9]{20,}/g, "$1<id>"],
  [/\b(?=[A-Za-z]*\d)(?=[A-Z0-9]*[a-z])(?=[a-z0-9]*[A-Z])[A-Za-z0-9]{28}\b/g, "<id>"],
];
const NOISE = [
  /^script error\.?$/i,                              // an error from another origin: nothing useful in it
  /ResizeObserver loop/i,                            // harmless browser notice
  /Non-Error promise rejection captured/i,
  /AbortError|The user aborted a request|The operation was aborted/i,
  /Failed to fetch|NetworkError|Load failed|network error|offline/i,   // a flaky connection is not a bug in the game
  /^Extension context invalidated/i,
  /chrome-extension:|moz-extension:|safari-extension:/i,
  /^undefined$|^null$|^$/,
];

// known: { roomCode, ids } of this phone right now, removed wherever they appear (a code on its own cannot be told from a word).
export function clean(text, max, known = {}) {
  let out = String(text == null ? "" : text).replace(HEX_ID, "<id>").replace(QUERY, "");
  for (const id of known.ids || []) if (typeof id === "string" && id.length >= 16) out = out.split(id).join("<id>");
  for (const [rx, to] of PRIVATE) out = out.replace(rx, to);
  if (/^\w{4,}$/.test(known.roomCode || "")) out = out.replace(new RegExp("\\b" + known.roomCode + "\\b", "g"), "<room>");
  return out.replace(/\s+/g, " ").trim().slice(0, max);
}

export function isNoise(message, source = "") {
  const m = String(message || "").trim();
  if (NOISE.some((rx) => rx.test(m))) return true;
  return /^(chrome|moz|safari)-extension:/i.test(String(source || ""));
}

// Turns whatever the browser gave us into one small, safe record. Field names are short on purpose (they are database keys).
export function makeReport(raw, ctx = {}) {
  const err = raw && raw.reason !== undefined ? raw.reason : raw && raw.error !== undefined ? raw.error : null;
  const message = clean((err && err.message) || (raw && raw.message) || (typeof err === "string" ? err : ""), 300, ctx);
  const stack = clean((err && err.stack) || "", 700, ctx);
  const where = clean(raw && raw.filename ? `${String(raw.filename).split("?")[0].split("/").pop()}:${raw.lineno || 0}:${raw.colno || 0}` : stack.split(" at ")[1] || "", 200, ctx);
  return {
    m: message, s: stack, w: where,
    k: raw && raw.reason !== undefined ? "promise" : "error",
    v: clean(ctx.version || "", 40), p: clean(ctx.platform || "", 12), a: clean(ctx.screen || "", 40),
    d: clean(ctx.detail || "", 60), u: clean(ctx.ua || "", 120), i: clean(ctx.install || "", 12), t: ctx.now || 0,
  };
}

// send(record) is fire and forget. The same error is reported once per session, and a runaway loop cannot flood the database.
export function createReporter({ send, now = () => Date.now(), context = () => ({}), perMinute = 4, perSession = 15 } = {}) {
  const seen = new Set(); const times = []; let total = 0;
  return function report(raw) {
    try {
      const message = (raw && (raw.message || (raw.reason && (raw.reason.message || String(raw.reason))))) || "";
      if (isNoise(message, raw && raw.filename)) return false;
      const rec = makeReport(raw, { ...context(), now: now() });
      if (!rec.m || isNoise(rec.m)) return false;
      const key = rec.m + "|" + rec.w;
      if (seen.has(key)) return false;
      const t = now();
      while (times.length && t - times[0] > 60000) times.shift();
      if (times.length >= perMinute || total >= perSession) return false;
      seen.add(key); times.push(t); total++;
      Promise.resolve().then(() => send(rec)).catch(() => {});
      return true;
    } catch (e) { return false; }
  };
}
