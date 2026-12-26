// Reporting and hiding names: what is stored, what is sent, and that every screen with other people's names is wired (anim/name-report.mjs).
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHiddenPlayers, createReportQueue, REASONS } from "../anim/name-report.mjs";
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const wait = () => new Promise((r) => setTimeout(r, 5));

const s = store(); let h = createHiddenPlayers({ storage: s });
h.hide("board1", "Kim", "board"); h.hide("p_1", " Rude Name ", "room"); h = createHiddenPlayers({ storage: s }); // remembered after a restart
assert(h.has("board1", "Kim", "board") && !h.has("board2", "Kim", "board"), "on a board only that entry is hidden, not everyone called Kim");
assert(h.has("p_9", "kim", "room") && h.has("p_77", "rude name", "room"), "in a later game the seat id is new, so the name counts");
assert(h.has("board3", "Rude Name", "board"), "a player hidden in a game is hidden on the boards too");
h.show("p_77", "rude name", "room"); assert(!h.has("p_1", "Rude Name", "room") && h.has("board1", "Kim", "board"), "shown again");
assert.doesNotThrow(() => createHiddenPlayers({ storage: { getItem: () => "{bad", setItem() { throw Error("full"); } } }).hide("a", "b", "room"));

let up = false, t = 1e12; const got = [], qs = store(), make = () => createReportQueue({ storage: qs, now: () => t, send: async (r) => { if (!up) throw Error("permission_denied"); got.push(r); } });
let q = make();
assert.equal(q.add({ id: "b1", name: "Bad", reason: "rude", where: "board", version: "abc" }), true);
assert.equal(q.add({ id: "b1", name: "Bad", reason: "other", where: "board" }), false, "the same name counts once");
assert(q.already("b1", "Bad") && !q.already("b2", "Bad"));
await wait(); assert.equal(got.length, 0); up = true; q = make(); await q.flush();
assert.deepEqual(got, [{ n: "Bad", r: "rude", w: "board", v: "abc", t: 1e12, b: "b1" }], "a refused report is kept and sent later, once");
await q.flush(); assert.equal(got.length, 1);
q.add({ id: "p_secret", name: "x".repeat(60), reason: "made up", where: "room" }); await wait();
assert.deepEqual([got[1].n.length, got[1].r, "b" in got[1]], [24, "other", false], "no seat id leaves the phone, and odd input is tamed");
for (let i = 0; i < 20; i++) q.add({ id: "p" + i, name: "n" + i, reason: "rude", where: "room" }); await wait();
assert.equal(got.length, 10, "ten a day at most"); t += 86400001; assert.equal(q.add({ id: "p", name: "n", reason: "rude", where: "room" }), true);

const rules = JSON.parse(fs.readFileSync(new URL("../database.rules.json", import.meta.url), "utf8")).rules.reports, id = rules.$day.$id;
assert(rules[".read"] === false && id[".write"].startsWith("!data.exists()") && id.$other[".validate"] === false, "add only, never read or changed");
for (const [r] of REASONS) assert(id.r[".validate"].includes(r), "the rules accept " + r);
for (const k of Object.keys(got[0])) assert(id[k], "the rules know field " + k);

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.equal(html.match(/\$\{boardRep\(r\)\}/g).length, html.match(/class="dc-lb-row\$\{/g).length, "every leaderboard row can be tapped");
assert.equal(html.match(/boardRepHint\(rows\) \+ rows/g).length, 4, "every leaderboard has the hint");
for (const cls of ["team-final-member", "tw-fin-member", "tw-fin-player", "final-row-top\"${roomRep"]) assert(new RegExp(cls.replace(/[$"{]/g, "\\$&") + (cls.includes("roomRep") ? "" : "\"\\$\\{roomRep")).test(html), "wired: " + cls);
assert(/hs-final-row[^\n]*\$\{roomRep\(id\)\}/.test(html) && /pd-row"'\+roomRep/.test(html), "High Stakes and the podium list are wired");
console.log("Name report checks passed");
