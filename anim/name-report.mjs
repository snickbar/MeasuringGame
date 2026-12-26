// Reporting or hiding another player's name. Elements that show somebody's name on a leaderboard or a results page carry data-rep="<id>":
// tapping one opens a small card with "Report this name" and "Hide this player". Hiding only changes what this phone shows and is kept on
// this phone. Reports go to reports/<day> (add only, never read back by the game); one that cannot be sent yet waits here and is retried.
export const HIDDEN_NAME = "Hidden player";
export const REASONS = Object.freeze([
  ["rude", "Rude or mean"], ["private", "Private info, like a phone number"], ["pretend", "Pretending to be someone"], ["other", "Something else"],
]);
const MAX_HIDDEN = 200, MAX_WAITING = 20, PER_DAY = 10, DAY = 86400000;
const fold = (n) => String(n || "").normalize("NFKC").trim().toLowerCase();

// What this phone hides. A leaderboard entry keeps its id for good, but a seat in a room gets a new one every game, so rooms also go by name.
export function createHiddenPlayers({ storage, key = "mg_hidden_players" }) {
  let list = null;
  const load = () => {
    if (list) return list;
    try { list = JSON.parse(storage.getItem(key) || "[]"); } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    return (list = list.filter((x) => x && typeof x.i === "string" && typeof x.n === "string").slice(-MAX_HIDDEN));
  };
  const save = () => { try { storage.setItem(key, JSON.stringify(list)); } catch (e) {} };
  const find = (id, name, where) => load().find((x) => x.i === id || ((where === "room" || x.w === "room") && x.f && x.f === fold(name)));
  return {
    has: (id, name, where) => load().length > 0 && !!find(id, name, where),
    hide(id, name, where) { if (find(id, name, where)) return; load().push({ i: id, n: String(name), f: fold(name), w: where }); list = list.slice(-MAX_HIDDEN); save(); },
    show(id, name, where) { let x; while ((x = find(id, name, where))) list.splice(list.indexOf(x), 1); save(); },
  };
}

// send(record) resolves once the database has it. Anything it refuses (no connection, rules not in place yet) is tried again on a later start.
export function createReportQueue({ storage, send, now = () => Date.now(), key = "mg_name_reports" }) {
  const read = () => { try { const v = JSON.parse(storage.getItem(key) || "{}"); return { wait: Array.isArray(v.wait) ? v.wait : [], sent: Array.isArray(v.sent) ? v.sent : [] }; } catch (e) { return { wait: [], sent: [] }; } };
  const write = (v) => { try { storage.setItem(key, JSON.stringify(v)); } catch (e) {} };
  const recent = (v) => v.sent.filter((s) => s && now() - s.t < DAY);
  let busy = false;
  async function flush() {
    if (busy) return;
    busy = true;
    try {
      for (;;) {
        const rec = read().wait[0];
        if (!rec) return;
        await send(rec);
        const v = read(); v.wait = v.wait.filter((x) => JSON.stringify(x) !== JSON.stringify(rec)); write(v);
      }
    } catch (e) { /* stays in the queue */ } finally { busy = false; }
  }
  return {
    already: (id, name) => recent(read()).some((s) => s.k === id + "|" + fold(name)),
    // Returns false when this name was already reported today or too many were.
    add({ id, name, reason, where, version }) {
      const v = read(), k = id + "|" + fold(name), sent = recent(v);
      if (sent.length >= PER_DAY || sent.some((s) => s.k === k)) return false;
      const rec = { n: String(name).slice(0, 24), r: REASONS.some((x) => x[0] === reason) ? reason : "other", w: where === "board" ? "board" : "room", v: String(version || "").slice(0, 40), t: now() };
      if (where === "board") rec.b = String(id).slice(0, 64); // which leaderboard entry, so it can be taken down
      write({ wait: [...v.wait, rec].slice(-MAX_WAITING), sent: [...sent, { k, t: now() }] });
      flush();
      return true;
    },
    flush,
  };
}

const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3" stroke="#8a4f1c" stroke-width="3" stroke-linecap="round"/><path d="M6 4h13l-3.4 4.5L19 13H6z" fill="#e2574c" stroke="#8a4f1c" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#8a4f1c" stroke-width="2.4" stroke-linecap="round"><path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 21 20 3" stroke="#e2574c"/></svg>';

// info(id, el) -> { name, where: "board" | "room", avatar (html) } or null for something that cannot be reported (yourself).
export function createNameReport({ doc = document, hidden, queue, info, version = () => "", onChange = () => {}, sound = () => {} }) {
  let box = null, who = null;
  const make = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const button = (cls, text, act) => { const b = make("button", cls, text); b.type = "button"; b.addEventListener("click", () => { sound("tap"); act(b); }); return b; };
  const option = (icon, title, sub, act) => { const b = button("rep-option", null, act), t = make("span"); b.innerHTML = icon; t.append(make("b", "", title), make("small", "", sub)); b.append(t); return b; };
  const close = () => { if (box && box.open) box.close(); };
  function card(title, text, ...parts) {
    if (!box) {
      box = make("dialog", "rep-dialog"); box.setAttribute("aria-labelledby", "rep-title");
      box.addEventListener("click", (e) => { if (e.target === box) close(); });
      doc.body.append(box);
    }
    const c = make("section", "rep-card"), h = make("h2", "", title); h.id = "rep-title"; h.tabIndex = -1;
    if (who.avatar) { const a = make("span", "rep-avatar avatar"); a.innerHTML = who.avatar; c.append(a); }
    c.append(h); if (text) c.append(make("p", "", text));
    c.append(...parts); box.replaceChildren(c);
    if (!box.open) box.showModal();
    h.focus({ preventScroll: true });
  }
  const cancel = () => button("rep-cancel", "Cancel", close);
  const isHidden = () => hidden.has(who.id, who.name, who.where);
  function first() {
    const h = isHidden(), done = queue.already(who.id, who.name);
    const report = option(FLAG, done ? "Name reported" : "Report this name", done ? "Thanks, we got your report." : "Tell us if it's rude or shares private info", reasons);
    report.disabled = done;
    card(h ? HIDDEN_NAME : who.name, "What would you like to do?", report,
      h ? option(EYE, "Show this name again", "You hid this player on this phone.", () => { hidden.show(who.id, who.name, who.where); onChange(who, false); close(); })
        : option(EYE, "Hide this player", `You'll see "${HIDDEN_NAME}" instead. They won't know.`, hide), cancel());
  }
  function hide() { hidden.hide(who.id, who.name, who.where); onChange(who, true); close(); }
  function reasons() {
    let picked = null;
    const send = button("rep-send", "Send report", () => {
      if (!picked) return;
      const ok = queue.add({ ...who, reason: picked, version: version() });
      thanks(ok);
    });
    send.disabled = true;
    const list = REASONS.map(([id, label]) => { const b = button("rep-option", label, () => { picked = id; list.forEach((x) => x.setAttribute("aria-pressed", String(x === b))); send.disabled = false; }); b.setAttribute("aria-pressed", "false"); return b; });
    card(isHidden() ? "Report this name" : `Report ${who.name}`, "What's wrong with the name?", ...list, send, cancel());
  }
  function thanks(ok) {
    const parts = [button("rep-send", "Done", close)];
    if (!isHidden()) parts.unshift(option(EYE, "Hide this player too", `You'll see "${HIDDEN_NAME}" instead.`, hide));
    card(ok ? "Thanks for telling us" : "That's enough for today", ok ? "We'll take a look at this name." : "You've sent a lot of reports today. You can still hide the player.", ...parts);
  }
  const target = (e) => { const el = e.target.closest && e.target.closest("[data-rep]"); return el && !e.target.closest("button,a,input") ? el : null; };
  function open(e) {
    const el = target(e), d = el && info(el.dataset.rep, el);
    if (!d) return;
    e.preventDefault(); sound("tap");
    who = { id: el.dataset.rep, ...d };
    first();
  }
  doc.addEventListener("click", open);
  doc.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("[data-rep]")) open(e); });
  return { close };
}

// Swaps a name for another in what is already on screen (whole names only, so hiding "Ann" leaves "Anna" alone).
export function swapNameOnPage(root, from, to) {
  if (!from || from === to) return;
  const rx = new RegExp("(?<![\\p{L}\\p{N}_])" + from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\p{N}_])", "gu");
  const walk = root.ownerDocument.createTreeWalker(root, 4), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  nodes.forEach((n) => { if (n.data.includes(from)) n.data = n.data.replace(rx, () => to); });
  root.querySelectorAll("[title]").forEach((e) => { if (e.title.includes(from)) e.title = e.title.replace(rx, () => to); });
}
